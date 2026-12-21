import React, { useState, useEffect, useRef } from 'react';
import {
  Mail,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  ArrowRight,
  LogOut,
  Edit2,
  Check,
  X,
  Server,
  Lock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DelPOSLogo } from '../components/brand/DelPOSLogo';
import { BrandLottieLoader } from '../components/brand/BrandLottieLoader';
import { checkEmailServiceStatus, EmailServiceStatus } from '../utils/emailService';

export const VerifyEmailView: React.FC = () => {
  const {
    currentUser,
    confirmEmailVerification,
    resendVerificationCode,
    updateUserEmail,
    pendingEmailVerification,
    logoutUser,
    showToast,
  } = useApp();

  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(60);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const [newEmailInput, setNewEmailInput] = useState('');
  const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);

  const [smtpStatus, setSmtpStatus] = useState<EmailServiceStatus | null>(null);
  const [isLoadingSmtpStatus, setIsLoadingSmtpStatus] = useState(true);

  const otpInputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const activeEmail = currentUser?.email || pendingEmailVerification?.email || '';

  useEffect(() => {
    let isMounted = true;
    checkEmailServiceStatus()
      .then((status) => {
        if (isMounted) {
          setSmtpStatus(status);
          setIsLoadingSmtpStatus(false);
        }
      })
      .catch(() => {
        if (isMounted) setIsLoadingSmtpStatus(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const interval = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendCooldown]);

  useEffect(() => {
    otpInputsRef.current[0]?.focus();
  }, []);

  const handleDigitChange = (index: number, val: string) => {
    const char = val.slice(-1);
    if (char && !/^[0-9]$/.test(char)) return;

    const updated = [...otpDigits];
    updated[index] = char;
    setOtpDigits(updated);
    setErrorMessage('');

    if (char && index < 5) {
      otpInputsRef.current[index + 1]?.focus();
    }

    if (char && index === 5 && updated.every((d) => d !== '')) {
      handleVerify(updated.join(''));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (!otpDigits[index] && index > 0) {
        const updated = [...otpDigits];
        updated[index - 1] = '';
        setOtpDigits(updated);
        otpInputsRef.current[index - 1]?.focus();
      } else {
        const updated = [...otpDigits];
        updated[index] = '';
        setOtpDigits(updated);
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      otpInputsRef.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').trim();
    const cleaned = pasted.replace(/[^0-9]/g, '').slice(0, 6);
    if (!cleaned) return;

    const updated = ['', '', '', '', '', ''];
    for (let i = 0; i < cleaned.length; i++) {
      updated[i] = cleaned[i];
    }
    setOtpDigits(updated);

    const focusIdx = Math.min(cleaned.length, 5);
    otpInputsRef.current[focusIdx]?.focus();

    if (cleaned.length === 6) {
      handleVerify(cleaned);
    }
  };

  const handleVerify = async (codeToSubmit?: string) => {
    const code = (codeToSubmit || otpDigits.join('')).trim();
    if (code.length !== 6) {
      setErrorMessage('Masukkan 6 angka kode verifikasi secara lengkap.');
      return;
    }

    setIsVerifying(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const res = await confirmEmailVerification(code, activeEmail);
      if (res.success) {
        setSuccessMessage('Email sudah terverifikasi. Membuka aplikasi...');
      } else {
        setErrorMessage(res.message || 'Kode tidak cocok atau sudah kedaluwarsa.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Verifikasi belum berhasil.';
      setErrorMessage(msg);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || isResending) return;
    if (!activeEmail) {
      setErrorMessage('Alamat email belum tersedia untuk mengirim ulang kode.');
      return;
    }

    setIsResending(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const res = await resendVerificationCode(activeEmail);
      setResendCooldown(60);
      setOtpDigits(['', '', '', '', '', '']);
      otpInputsRef.current[0]?.focus();

      if (res.emailSent) {
        setSuccessMessage(`Kode baru sudah dikirim ke ${activeEmail}.`);
      } else if (!res.configured) {
        showToast('Pengaturan SMTP belum aktif. Kode baru diperbarui di layar.', 'info');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mengirim ulang kode.';
      setErrorMessage(msg);
    } finally {
      setIsResending(false);
    }
  };

  const handleSaveNewEmail = async () => {
    if (!newEmailInput.trim()) {
      setErrorMessage('Masukkan alamat email yang valid.');
      return;
    }

    setIsUpdatingEmail(true);
    setErrorMessage('');

    try {
      const res = await updateUserEmail(newEmailInput.trim());
      if (res.success) {
        setIsEditingEmail(false);
        setOtpDigits(['', '', '', '', '', '']);
        setResendCooldown(60);
        otpInputsRef.current[0]?.focus();
      } else {
        setErrorMessage(res.message);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mengganti email.';
      setErrorMessage(msg);
    } finally {
      setIsUpdatingEmail(false);
    }
  };

  const devTestCode = pendingEmailVerification?.devCode;

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex flex-col justify-between p-4 sm:p-6 md:p-8">
      <header className="max-w-4xl w-full mx-auto flex items-center justify-between py-2 mb-4">
        <DelPOSLogo size="md" />
        <button
          id="btn-verify-logout"
          type="button"
          onClick={logoutUser}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Keluar</span>
        </button>
      </header>

      <main className="max-w-lg w-full mx-auto my-auto">
        <div className="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-1.5">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-orange-50 text-orange-700 mb-2">
              <Mail className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Verifikasi email Anda
            </h1>
            <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
              Masukkan kode 6 angka yang dikirim ke email Anda sebelum mulai memakai aplikasi.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Dikirim ke</span>
              {!isEditingEmail && (
                <button
                  id="btn-edit-email"
                  type="button"
                  onClick={() => {
                    setNewEmailInput(activeEmail);
                    setIsEditingEmail(true);
                  }}
                  className="text-xs text-orange-700 hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <Edit2 className="h-3 w-3" />
                  <span>Ganti email</span>
                </button>
              )}
            </div>

            {isEditingEmail ? (
              <div className="mt-1 space-y-2">
                <input
                  type="email"
                  value={newEmailInput}
                  onChange={(e) => setNewEmailInput(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full rounded-lg border border-orange-600 bg-white py-2 px-3 text-xs text-slate-900 focus:outline-none"
                  autoFocus
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isUpdatingEmail}
                    onClick={handleSaveNewEmail}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-orange-700 rounded-lg hover:bg-orange-800 disabled:opacity-50 cursor-pointer"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{isUpdatingEmail ? 'Menyimpan...' : 'Simpan'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={isUpdatingEmail}
                    onClick={() => setIsEditingEmail(false)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Batal</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900 break-all">
                  {activeEmail || 'Email pengguna'}
                </span>
                <span className="text-[11px] font-medium text-amber-700 shrink-0">
                  Belum aktif
                </span>
              </div>
            )}
          </div>

          <div className="text-xs text-slate-500 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                <Server className="h-3.5 w-3.5 text-slate-400" />
                Pengiriman email
              </span>
              {isLoadingSmtpStatus ? (
                <span>Memeriksa...</span>
              ) : smtpStatus?.configured ? (
                <span className="text-emerald-700 font-medium">
                  Aktif ({smtpStatus.smtpHost}:{smtpStatus.smtpPort || 587})
                </span>
              ) : (
                <span>Host: {smtpStatus?.smtpHost || 'smtp.gmail.com'}</span>
              )}
            </div>
            <p className="text-[11px] leading-relaxed">
              Kalau belum masuk ke kotak utama, cek juga folder Spam atau Promosi.
            </p>

            {devTestCode && (
              <div className="mt-2 pt-2.5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-orange-50/70 p-3 rounded-lg">
                <div className="text-[11px] text-orange-900">
                  Kode verifikasi saat ini:{' '}
                  <span className="font-mono font-bold text-sm text-orange-700 tabular-nums">
                    {devTestCode}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const digits = devTestCode.split('');
                    setOtpDigits(digits);
                    handleVerify(devTestCode);
                  }}
                  className="px-2.5 py-1 text-[11px] font-semibold text-white bg-orange-700 hover:bg-orange-800 rounded-md shrink-0 cursor-pointer"
                >
                  Isi otomatis
                </button>
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleVerify();
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-center text-xs font-medium text-slate-700 mb-3">
                Kode 6 angka
              </label>
              <div className="flex justify-center gap-2" onPaste={handlePaste}>
                {otpDigits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpInputsRef.current[idx] = el;
                    }}
                    id={`otp-input-${idx}`}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(idx, e)}
                    className={`w-11 h-12 sm:w-12 sm:h-13 text-center text-lg sm:text-xl font-bold font-mono tabular-nums rounded-lg border transition-colors ${
                      digit
                        ? 'border-orange-600 bg-orange-50/30 text-orange-700'
                        : 'border-slate-300 bg-white text-slate-900 focus:border-orange-600'
                    } focus:outline-none focus:ring-1 focus:ring-orange-600`}
                  />
                ))}
              </div>
            </div>

            {errorMessage && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            <button
              id="btn-confirm-email"
              type="submit"
              disabled={isVerifying || otpDigits.some((d) => d === '')}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-orange-700 hover:bg-orange-800 text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isVerifying ? (
                <>
                  <BrandLottieLoader size="xs" variant="white" />
                  <span>Memeriksa kode...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  <span>Konfirmasi Email</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <div className="text-center pt-1">
              <button
                id="btn-resend-verification"
                type="button"
                disabled={resendCooldown > 0 || isResending}
                onClick={handleResend}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-orange-700 hover:underline disabled:text-slate-400 disabled:no-underline disabled:cursor-not-allowed cursor-pointer tabular-nums"
              >
                {isResending ? (
                  <BrandLottieLoader size="xs" variant="indigo" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                <span>
                  {resendCooldown > 0
                    ? `Kirim ulang dalam ${resendCooldown} detik`
                    : 'Kirim ulang kode'}
                </span>
              </button>
            </div>
          </form>

          <div className="pt-4 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
            <div className="flex items-center gap-1.5 font-semibold text-slate-700">
              <Lock className="h-3.5 w-3.5 text-slate-500" />
              <span>Kenapa perlu verifikasi?</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              Email yang aktif membantu mengamankan akun toko, menerima laporan harian, dan memulihkan kata sandi jika lupa.
            </p>
          </div>
        </div>
      </main>

      <footer className="text-center text-[11px] text-slate-400 py-4">
        &copy; {new Date().getFullYear()} DelPOS
      </footer>
    </div>
  );
};
