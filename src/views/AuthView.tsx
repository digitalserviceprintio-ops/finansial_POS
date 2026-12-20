import React, { useState, useRef, useEffect } from 'react';
import {
  Mail,
  Lock,
  User,
  Phone,
  Building,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  Eye,
  EyeOff,
  AlertCircle,
  AlertTriangle,
  Clock,
  LogOut,
  Smartphone,
  MessageCircle,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  formatDisplayPhone,
  validateIndonesianPhoneNumber,
} from '../utils/whatsappService';
import { DelPOSLogo } from '../components/brand/DelPOSLogo';
import { AuthHeroIllustration } from '../components/auth/AuthHeroIllustration';
import { PasswordRequirementGuide } from '../components/auth/PasswordRequirementGuide';
import { validatePassword, validateEmailAddress } from '../utils/security';

export const AuthView: React.FC = () => {
  const {
    registerDirectly,
    resendWhatsAppOtp,
    verifyOtpCode,
    loginWithCredentials,
    sendPasswordResetLink,
    resetUserPassword,
    showToast,
  } = useApp();

  const [mode, setMode] = useState<'register' | 'verify' | 'login' | 'forgot_password' | 'reset_password'>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [errorKey, setErrorKey] = useState(0);

  const [forgotEmail, setForgotEmail] = useState('');
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [resetSuccessMsg, setResetSuccessMsg] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newResetPassword, setNewResetPassword] = useState('');
  const [confirmResetPassword, setConfirmResetPassword] = useState('');
  const [isSubmittingResetPass, setIsSubmittingResetPass] = useState(false);

  const [regFullName, setRegFullName] = useState('');
  const [regBusinessName, setRegBusinessName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPhoneTouched, setRegPhoneTouched] = useState(false);
  const [regPassword, setRegPassword] = useState('');
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [isSubmittingRegister, setIsSubmittingRegister] = useState(false);

  const regPhoneValidation = regPhone ? validateIndonesianPhoneNumber(regPhone) : null;

  const [verifPhone, setVerifPhone] = useState('');
  const [verifEmail, setVerifEmail] = useState('');
  const [waLink, setWaLink] = useState('');
  const [waDispatchedViaApi, setWaDispatchedViaApi] = useState(false);
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resendTimer, setResendTimer] = useState(60);
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [currentOtpCode, setCurrentOtpCode] = useState<string>('');

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [isSubmittingLogin, setIsSubmittingLogin] = useState(false);
  const [isCheckingConflict, setIsCheckingConflict] = useState(false);
  const [deviceConflict, setDeviceConflict] = useState<{
    userEmail: string;
    deviceName: string;
    loggedInAt: string;
  } | null>(null);

  const otpInputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardGlowRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const triggerError = (msg: string) => {
    setErrorMessage(msg);
    setErrorKey((prev) => prev + 1);
  };

  const handleStageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    const glow = cardGlowRef.current;
    if (card && glow) {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      glow.style.background = `radial-gradient(420px circle at ${x}px ${y}px, rgba(99, 102, 241, 0.14), rgba(56, 189, 248, 0.08) 38%, transparent 70%)`;
      glow.style.opacity = '1';
    }
  };

  const handleStageMouseLeave = () => {
    if (cardGlowRef.current) {
      cardGlowRef.current.style.opacity = '0';
    }
  };

  const handlePasswordKeyEvent = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.getModifierState) {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  useEffect(() => {
    const handleOpenReset = (e: any) => {
      if (e.detail?.email && e.detail?.token) {
        setForgotEmail(e.detail.email);
        setResetToken(e.detail.token);
        setMode('reset_password');
        setErrorMessage('');
      }
    };
    window.addEventListener('delpos_open_reset_password', handleOpenReset);

    try {
      const params = new URLSearchParams(window.location.search);
      const action = params.get('action');
      const emailParam = params.get('email');
      const tokenParam = params.get('token');
      if (action === 'reset_password' && emailParam && tokenParam) {
        setForgotEmail(emailParam);
        setResetToken(tokenParam);
        setMode('reset_password');
      }
    } catch {}

    return () => window.removeEventListener('delpos_open_reset_password', handleOpenReset);
  }, []);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (mode === 'verify' && resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [mode, resendTimer]);

  useEffect(() => {
    if (mode === 'verify') {
      setTimeout(() => {
        otpInputsRef.current[0]?.focus();
      }, 150);
    }
  }, [mode]);

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newDigits = [...otpDigits];
    newDigits[index] = value.slice(-1);
    setOtpDigits(newDigits);
    setErrorMessage('');

    if (value && index < 5) {
      otpInputsRef.current[index + 1]?.focus();
    }

    const completeCode = newDigits.join('');
    if (completeCode.length === 6) {
      handleVerifyOtp(completeCode);
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputsRef.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').trim();
    if (/^\d{6}$/.test(pastedData)) {
      const digits = pastedData.split('');
      setOtpDigits(digits);
      otpInputsRef.current[5]?.focus();
      handleVerifyOtp(pastedData);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!regFullName.trim() || !regBusinessName.trim() || !regPhone.trim()) {
      triggerError('Lengkapi nama lengkap, nama usaha, dan nomor WhatsApp dulu.');
      return;
    }

    const phoneCheck = validateIndonesianPhoneNumber(regPhone);
    if (!phoneCheck.isValid) {
      setRegPhoneTouched(true);
      triggerError(
        phoneCheck.message || 'Nomor WhatsApp harus diawali 08 atau 62 (contoh: 081234567890).'
      );
      return;
    }

    if (!regEmail.trim()) {
      triggerError('Email wajib diisi untuk verifikasi akun toko.');
      return;
    }
    const emailCheck = validateEmailAddress(regEmail);
    if (!emailCheck.isValid) {
      triggerError(emailCheck.message || 'Format email belum sesuai.');
      return;
    }

    if (!agreeTerms) {
      triggerError('Centang persetujuan ketentuan layanan sebelum melanjutkan.');
      return;
    }

    const passCheck = validatePassword(regPassword, 8);
    if (!passCheck.isValid) {
      triggerError(
        passCheck.message || 'Kata sandi perlu huruf besar, huruf kecil, angka, dan simbol.'
      );
      return;
    }

    setIsSubmittingRegister(true);
    try {
      const res = await registerDirectly({
        fullName: regFullName.trim(),
        businessName: regBusinessName.trim(),
        phone: regPhone.trim(),
        email: regEmail.trim(),
        password: regPassword,
      });

      if (res.success) {
        setErrorMessage('');
      } else {
        triggerError(res.message || 'Pendaftaran belum berhasil.');
      }
    } catch (err: any) {
      triggerError(err.message || 'Pendaftaran belum berhasil. Silakan coba lagi.');
    } finally {
      setIsSubmittingRegister(false);
    }
  };

  const handleVerifyOtp = (codeToVerify?: string) => {
    const code = codeToVerify || otpDigits.join('');
    if (code.length !== 6) {
      triggerError('Masukkan 6 angka kode OTP secara lengkap.');
      return;
    }

    setIsVerifying(true);
    setErrorMessage('');

    setTimeout(() => {
      const res = verifyOtpCode(verifPhone || verifEmail, code);
      setIsVerifying(false);

      if (res.success) {
        showToast('Nomor WhatsApp dan akun sudah terverifikasi. Selamat datang.', 'success');
      } else {
        triggerError(res.message || 'Kode tidak cocok atau sudah kedaluwarsa.');
      }
    }, 500);
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0) return;
    try {
      const res = await resendWhatsAppOtp(verifPhone, verifEmail);
      setCurrentOtpCode(res.code);
      setWaLink(res.waLink);
      setWaDispatchedViaApi(res.dispatchedViaApi);
      setResendTimer(60);
      setOtpDigits(['', '', '', '', '', '']);
      setErrorMessage('');
    } catch (err: any) {
      triggerError(err.message || 'Gagal mengirim ulang kode OTP.');
    }
  };

  const handleLoginSubmit = async (e?: React.FormEvent, forceOverride: boolean = false) => {
    if (e) e.preventDefault();
    setErrorMessage('');
    setDeviceConflict(null);

    if (!loginEmail.trim()) {
      triggerError('Masukkan email atau nomor WhatsApp Anda.');
      return;
    }

    setIsSubmittingLogin(true);
    try {
      const res = await loginWithCredentials(loginEmail.trim(), loginPassword, forceOverride);
      if (res.success) {
        showToast(res.message, 'success');
        setDeviceConflict(null);
      } else if (res.isDeviceConflict && res.conflictSession) {
        setDeviceConflict({
          userEmail: loginEmail.trim(),
          deviceName: res.conflictSession.deviceName || 'Perangkat lain',
          loggedInAt: res.conflictSession.loggedInAt,
        });
      } else {
        triggerError(res.message);
      }
    } catch (err: any) {
      triggerError(err.message || 'Belum berhasil masuk. Silakan coba lagi.');
    } finally {
      setIsSubmittingLogin(false);
    }
  };

  const handleRecheckSession = async () => {
    setIsCheckingConflict(true);
    setErrorMessage('');
    try {
      const res = await loginWithCredentials(loginEmail.trim(), loginPassword, false);
      if (res.success) {
        showToast('Perangkat sebelumnya sudah keluar. Masuk berhasil.', 'success');
        setDeviceConflict(null);
      } else if (res.isDeviceConflict) {
        showToast('Perangkat lama masih aktif. Keluar dulu dari perangkat tersebut.', 'warning');
      } else {
        triggerError(res.message);
      }
    } finally {
      setIsCheckingConflict(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setResetSuccessMsg('');

    if (!forgotEmail.trim()) {
      triggerError('Masukkan email yang terdaftar.');
      return;
    }

    setIsSendingReset(true);
    try {
      const res = await sendPasswordResetLink(forgotEmail.trim());
      if (res.success) {
        setResetSuccessMsg(res.message);
      } else {
        triggerError(res.message);
      }
    } catch (err: any) {
      triggerError(err.message || 'Gagal mengirim tautan reset kata sandi.');
    } finally {
      setIsSendingReset(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const passCheck = validatePassword(newResetPassword, 8);
    if (!passCheck.isValid) {
      triggerError(
        passCheck.message || 'Kata sandi baru perlu huruf besar, huruf kecil, angka, dan simbol.'
      );
      return;
    }

    if (newResetPassword !== confirmResetPassword) {
      triggerError('Konfirmasi kata sandi baru belum sama.');
      return;
    }

    setIsSubmittingResetPass(true);
    try {
      const res = await resetUserPassword(forgotEmail.trim(), resetToken, newResetPassword);
      if (res.success) {
        setLoginEmail(forgotEmail.trim());
        setLoginPassword(newResetPassword);
        setMode('login');
        setResetSuccessMsg('');
        setNewResetPassword('');
        setConfirmResetPassword('');
      } else {
        triggerError(res.message);
      }
    } catch (err: any) {
      triggerError(err.message || 'Gagal mengganti kata sandi.');
    } finally {
      setIsSubmittingResetPass(false);
    }
  };

  const handleForceOverride = async () => {
    await handleLoginSubmit(undefined, true);
  };

  const isLoginTabActive =
    mode === 'login' || mode === 'forgot_password' || mode === 'reset_password';

  return (
    <div
      id="auth-gateway"
      ref={stageRef}
      onMouseMove={handleStageMouseMove}
      onMouseLeave={handleStageMouseLeave}
      className="relative min-h-screen liquid-canvas overflow-hidden flex items-center justify-center p-4 sm:p-6 lg:p-8"
    >
      {/* Ambient Drifting Liquid Refraction Orbs */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="animate-liquid-orb-a absolute -top-24 -left-20 h-[420px] w-[420px] rounded-full blur-3xl opacity-70"
          style={{
            background:
              'radial-gradient(circle, rgba(99, 102, 241, 0.34) 0%, rgba(165, 180, 252, 0.18) 52%, transparent 74%)',
          }}
        />
        <div
          className="animate-liquid-orb-b absolute top-1/4 -right-24 h-[460px] w-[460px] rounded-full blur-3xl opacity-75"
          style={{
            background:
              'radial-gradient(circle, rgba(56, 189, 248, 0.32) 0%, rgba(186, 230, 253, 0.18) 50%, transparent 74%)',
          }}
        />
        <div
          className="animate-liquid-orb-c absolute -bottom-28 left-1/3 h-[380px] w-[380px] rounded-full blur-3xl opacity-65"
          style={{
            background:
              'radial-gradient(circle, rgba(129, 140, 248, 0.28) 0%, rgba(196, 219, 255, 0.2) 55%, transparent 76%)',
          }}
        />
        {/* Subtle Glass Grid Texture */}
        <div
          className="absolute inset-0 opacity-[0.28]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(148, 163, 184, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.14) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            maskImage: 'radial-gradient(circle at 50% 45%, black 18%, transparent 76%)',
            WebkitMaskImage: 'radial-gradient(circle at 50% 45%, black 18%, transparent 76%)',
          }}
        />
      </div>

      <div className="relative z-10 w-full max-w-5xl mx-auto py-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Column: Interactive Liquid Glass Hero */}
          <div className="hidden lg:flex lg:col-span-5 items-center justify-center">
            <AuthHeroIllustration />
          </div>

          {/* Right Column: Main Liquid Glass Auth Card */}
          <div className="lg:col-span-7 space-y-4 max-w-xl mx-auto lg:max-w-none w-full">
            <div
              ref={cardRef}
              className="relative rounded-2xl liquid-glass-surface overflow-hidden animate-glass-panel-in"
            >
              {/* Pointer-tracking Specular Refraction Layer */}
              <div
                ref={cardGlowRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300"
              />

              {/* Top Specular Edge Highlight */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent"
              />

              {/* Header */}
              <div className="relative px-6 pt-6 pb-5 border-b border-slate-900/[0.06] space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <DelPOSLogo variant="compact" size="md" showPoweredBy={true} />
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    v1.2
                  </span>
                </div>

                {mode !== 'verify' && (
                  <div className="relative grid grid-cols-2 p-1 rounded-xl bg-slate-900/[0.045] border border-white/80 shadow-[inset_0_1px_2px_rgba(15,23,42,0.06)]">
                    <div
                      aria-hidden="true"
                      className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-lg bg-white/95 border border-white shadow-[0_6px_16px_-6px_rgba(15,23,42,0.18)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                      style={{
                        transform: isLoginTabActive ? 'translateX(100%)' : 'translateX(0%)',
                      }}
                    />
                    <button
                      id="tab-register-btn"
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setErrorMessage('');
                        setResetSuccessMsg('');
                      }}
                      className={`relative z-10 py-2 text-center text-xs font-semibold rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                        mode === 'register'
                          ? 'text-slate-900'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Daftar
                    </button>
                    <button
                      id="tab-login-btn"
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setErrorMessage('');
                        setResetSuccessMsg('');
                      }}
                      className={`relative z-10 py-2 text-center text-xs font-semibold rounded-lg transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                        isLoginTabActive
                          ? 'text-slate-900'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Masuk
                    </button>
                  </div>
                )}
              </div>

              {/* Form Area */}
              <div className="relative p-6 sm:p-7 space-y-5">
                {deviceConflict && (
                  <div className="rounded-xl border border-amber-300/80 bg-amber-50/85 backdrop-blur-md p-4 space-y-3 animate-glass-panel-in">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0 space-y-2">
                        <div>
                          <h4 className="text-sm font-semibold text-amber-950">
                            Akun sedang dipakai di perangkat lain
                          </h4>
                          <p className="text-xs text-amber-900 mt-0.5 leading-relaxed">
                            Akun <strong>{deviceConflict.userEmail}</strong> saat ini masih aktif
                            di perangkat berikut:
                          </p>
                        </div>

                        <div className="rounded-lg border border-amber-200/80 bg-white/90 p-3 text-xs space-y-1">
                          <div className="flex items-center gap-2 text-slate-900 font-medium">
                            <Smartphone className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                            <span className="truncate">{deviceConflict.deviceName}</span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 tabular-nums">
                            <Clock className="h-3 w-3 shrink-0" />
                            <span>
                              Masuk pukul{' '}
                              {new Date(deviceConflict.loggedInAt).toLocaleString('id-ID', {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })}
                            </span>
                          </div>
                        </div>

                        <p className="text-[11px] text-amber-900 leading-relaxed">
                          Satu akun hanya aktif di satu perangkat agar catatan transaksi tidak bentrok.
                          Keluar dari perangkat sebelumnya, atau pindahkan sesi ke sini jika perangkat
                          lama sudah tidak bisa diakses.
                        </p>

                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                          <button
                            type="button"
                            onClick={handleRecheckSession}
                            disabled={isCheckingConflict}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            <RefreshCw
                              className={`h-3.5 w-3.5 ${isCheckingConflict ? 'animate-spin' : ''}`}
                            />
                            <span>{isCheckingConflict ? 'Memeriksa...' : 'Cek ulang'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleForceOverride}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-white/90 hover:bg-amber-100 text-amber-950 px-3 py-2 text-xs font-medium transition-colors cursor-pointer"
                          >
                            <LogOut className="h-3.5 w-3.5" />
                            <span>Pindahkan ke sini</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {errorMessage && !deviceConflict && (
                  <div
                    key={errorKey}
                    className="flex items-start gap-2 rounded-xl bg-rose-50/85 backdrop-blur-md border border-rose-200/90 p-3 text-xs text-rose-700 animate-glass-shake"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* REGISTER */}
                {mode === 'register' && (
                  <form
                    key="register"
                    onSubmit={handleRegisterSubmit}
                    className="space-y-4 animate-glass-panel-in"
                  >
                    <div>
                      <h2 className="text-base font-bold text-slate-900">Buat akun toko baru</h2>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Setelah mendaftar, kode 6 angka dikirim ke email Anda untuk mengaktifkan akun.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="group">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Nama lengkap <span className="text-rose-600">*</span>
                        </label>
                        <div className="relative">
                          <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 transition-colors duration-200 group-focus-within:text-indigo-700" />
                          <input
                            type="text"
                            required
                            placeholder="Budi Santoso"
                            value={regFullName}
                            onChange={(e) => setRegFullName(e.target.value)}
                            className="w-full rounded-xl py-2.5 pl-9 pr-3 text-xs text-slate-900 liquid-glass-input focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="group">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Nama usaha <span className="text-rose-600">*</span>
                        </label>
                        <div className="relative">
                          <Building className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 transition-colors duration-200 group-focus-within:text-indigo-700" />
                          <input
                            type="text"
                            required
                            placeholder="Kedai Kopi Kita"
                            value={regBusinessName}
                            onChange={(e) => setRegBusinessName(e.target.value)}
                            className="w-full rounded-xl py-2.5 pl-9 pr-3 text-xs text-slate-900 liquid-glass-input focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="group">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Nomor WhatsApp <span className="text-rose-600">*</span>
                        </label>
                        <div className="relative">
                          <Phone
                            className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 transition-colors duration-200 ${
                              regPhone && regPhoneValidation?.isValid
                                ? 'text-emerald-600'
                                : regPhone &&
                                  (regPhoneTouched || regPhone.length >= 4) &&
                                  !regPhoneValidation?.isValid
                                ? 'text-rose-500'
                                : 'text-slate-400 group-focus-within:text-indigo-700'
                            }`}
                          />
                          <input
                            type="tel"
                            required
                            placeholder="081234567890"
                            value={regPhone}
                            onChange={(e) => setRegPhone(e.target.value)}
                            onBlur={() => setRegPhoneTouched(true)}
                            className={`w-full rounded-xl py-2.5 pl-9 pr-9 text-xs tabular-nums liquid-glass-input focus:outline-none ${
                              regPhone && regPhoneValidation?.isValid
                                ? '!border-emerald-500/80 text-slate-900'
                                : regPhone &&
                                  (regPhoneTouched || regPhone.length >= 4) &&
                                  !regPhoneValidation?.isValid
                                ? '!border-rose-400 text-slate-900'
                                : 'text-slate-900'
                            }`}
                          />
                          {regPhone && regPhoneValidation?.isValid ? (
                            <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600 animate-otp-pop" />
                          ) : regPhone &&
                            (regPhoneTouched || regPhone.length >= 4) &&
                            !regPhoneValidation?.isValid ? (
                            <AlertCircle className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-rose-500 animate-otp-pop" />
                          ) : null}
                        </div>
                        {regPhone &&
                        (regPhoneTouched || regPhone.length >= 4) &&
                        !regPhoneValidation?.isValid ? (
                          <p className="text-[11px] text-rose-600 mt-1">
                            {regPhoneValidation?.message}
                          </p>
                        ) : regPhone && regPhoneValidation?.isValid ? (
                          <p className="text-[11px] text-emerald-700 mt-1 tabular-nums">
                            Valid (+{regPhoneValidation?.cleanedPhone})
                          </p>
                        ) : (
                          <p className="text-[11px] text-slate-500 mt-1">Awali dengan 08 atau 62.</p>
                        )}
                      </div>

                      <div className="group">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Email pemilik <span className="text-rose-600">*</span>
                        </label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 transition-colors duration-200 group-focus-within:text-indigo-700" />
                          <input
                            type="email"
                            required
                            placeholder="pemilik@tokokita.id"
                            value={regEmail}
                            onChange={(e) => setRegEmail(e.target.value)}
                            className="w-full rounded-xl py-2.5 pl-9 pr-3 text-xs text-slate-900 liquid-glass-input focus:outline-none"
                          />
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">Untuk kirim kode aktivasi.</p>
                      </div>

                      <div className="sm:col-span-2 group">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Kata sandi
                        </label>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 transition-colors duration-200 group-focus-within:text-indigo-700" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            placeholder="Buat kata sandi yang kuat"
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            onKeyUp={handlePasswordKeyEvent}
                            onKeyDown={handlePasswordKeyEvent}
                            className="w-full rounded-xl py-2.5 pl-9 pr-10 text-xs text-slate-900 liquid-glass-input focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-900/5 transition-all duration-150 cursor-pointer"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                        {capsLockOn && (
                          <p className="text-[11px] text-amber-700 mt-1 font-medium">
                            Caps Lock sedang aktif.
                          </p>
                        )}
                        <PasswordRequirementGuide password={regPassword} />
                      </div>
                    </div>

                    <label className="flex items-start gap-2 pt-1 cursor-pointer">
                      <input
                        type="checkbox"
                        id="terms-check"
                        checked={agreeTerms}
                        onChange={(e) => setAgreeTerms(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded accent-indigo-700 cursor-pointer"
                      />
                      <span className="text-[11px] text-slate-600">
                        Saya setuju dengan ketentuan layanan dan kebijakan data DelPOS.
                      </span>
                    </label>

                    <button
                      id="submit-register-btn"
                      type="submit"
                      disabled={isSubmittingRegister}
                      className="flex w-full items-center justify-center gap-2 rounded-xl liquid-glass-btn py-2.5 text-xs sm:text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
                    >
                      {isSubmittingRegister ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          <span>Mengirim kode verifikasi...</span>
                        </>
                      ) : (
                        <>
                          <span>Daftar &amp; Kirim Kode</span>
                          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                        </>
                      )}
                    </button>

                    <div className="pt-3 border-t border-slate-900/[0.06] flex items-center justify-between text-xs">
                      <span className="text-slate-600">Sudah punya akun?</span>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('login');
                          setErrorMessage('');
                        }}
                        className="font-semibold text-indigo-700 hover:text-indigo-900 hover:underline cursor-pointer"
                      >
                        Masuk
                      </button>
                    </div>
                  </form>
                )}

                {/* VERIFY OTP */}
                {mode === 'verify' && (
                  <div key="verify" className="space-y-5 animate-glass-panel-in">
                    <div className="text-center space-y-1.5">
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-700">
                        <MessageCircle className="h-6 w-6" />
                      </div>
                      <h2 className="text-base font-bold text-slate-900">Verifikasi WhatsApp</h2>
                      <p className="text-xs text-slate-600 max-w-sm mx-auto">
                        Masukkan 6 angka OTP yang dikirim ke{' '}
                        <strong className="text-slate-900 font-mono tabular-nums">
                          {formatDisplayPhone(verifPhone || regPhone)}
                        </strong>
                      </p>
                    </div>

                    <div className="rounded-xl liquid-glass-subtle p-4 space-y-3 text-xs">
                      <p className="text-slate-700">
                        {waDispatchedViaApi
                          ? `Kode OTP sudah dikirim ke ${formatDisplayPhone(verifPhone || regPhone)}.`
                          : 'Buka WhatsApp lewat tombol di bawah untuk melihat kode verifikasi Anda.'}
                      </p>

                      {waLink && (
                        <a
                          href={waLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-2.5 px-4 transition-all duration-150 active:scale-[0.99]"
                        >
                          <MessageCircle className="h-4 w-4" />
                          <span>Buka WhatsApp</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}

                      {currentOtpCode && (
                        <div className="bg-white/85 rounded-lg p-3 border border-white flex items-center justify-between gap-3">
                          <div>
                            <span className="text-[11px] text-slate-500 block">Kode OTP</span>
                            <div className="text-xl font-bold font-mono tracking-widest text-slate-900 tabular-nums">
                              {currentOtpCode}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const digits = currentOtpCode.split('').slice(0, 6);
                              setOtpDigits(digits);
                              handleVerifyOtp(currentOtpCode);
                            }}
                            className="rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs px-3 py-1.5 transition-colors cursor-pointer"
                          >
                            Isi otomatis
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-center gap-2">
                        {otpDigits.map((digit, index) => (
                          <input
                            key={index}
                            ref={(el) => {
                              otpInputsRef.current[index] = el;
                            }}
                            type="text"
                            inputMode="numeric"
                            maxLength={1}
                            value={digit}
                            onChange={(e) => handleOtpChange(index, e.target.value)}
                            onKeyDown={(e) => handleOtpKeyDown(index, e)}
                            onPaste={handleOtpPaste}
                            className={`h-12 w-11 rounded-xl text-center font-mono text-lg font-bold text-slate-900 tabular-nums liquid-glass-input focus:outline-none ${
                              digit ? 'animate-otp-pop !border-indigo-500/70' : ''
                            }`}
                          />
                        ))}
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-600 px-1 tabular-nums">
                        <span>Berlaku 10 menit</span>
                        {resendTimer > 0 ? (
                          <span>Kirim ulang dalam {resendTimer}s</span>
                        ) : (
                          <button
                            type="button"
                            onClick={handleResendOtp}
                            className="font-semibold text-indigo-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                          >
                            <RefreshCw className="h-3 w-3" />
                            <span>Kirim ulang</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <button
                        id="btn-verify-otp"
                        type="button"
                        onClick={() => handleVerifyOtp()}
                        disabled={isVerifying}
                        className="flex w-full items-center justify-center gap-2 rounded-xl liquid-glass-btn py-2.5 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
                      >
                        {isVerifying ? (
                          <>
                            <RefreshCw className="h-4 w-4 animate-spin" />
                            <span>Memeriksa kode...</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Verifikasi</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setMode('register')}
                        className="w-full py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 text-center transition-colors cursor-pointer"
                      >
                        Kembali ubah data pendaftaran
                      </button>
                    </div>
                  </div>
                )}

                {/* LOGIN */}
                {mode === 'login' && (
                  <form
                    key="login"
                    onSubmit={handleLoginSubmit}
                    className="space-y-4 animate-glass-panel-in"
                  >
                    <div>
                      <h2 className="text-base font-bold text-slate-900">Masuk ke akun toko</h2>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Gunakan email atau nomor WhatsApp yang sudah terdaftar.
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="group">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Email atau nomor WhatsApp
                        </label>
                        <div className="relative">
                          <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 transition-colors duration-200 group-focus-within:text-indigo-700" />
                          <input
                            type="text"
                            required
                            placeholder="nama@email.com atau 0812xxxxxxxx"
                            value={loginEmail}
                            onChange={(e) => setLoginEmail(e.target.value)}
                            className="w-full rounded-xl py-2.5 pl-9 pr-3 text-xs text-slate-900 liquid-glass-input focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="group">
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-xs font-medium text-slate-700">
                            Kata sandi
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setForgotEmail(loginEmail || '');
                              setMode('forgot_password');
                              setErrorMessage('');
                              setResetSuccessMsg('');
                            }}
                            className="text-xs font-medium text-indigo-700 hover:text-indigo-900 hover:underline transition-colors cursor-pointer"
                          >
                            Lupa kata sandi?
                          </button>
                        </div>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 transition-colors duration-200 group-focus-within:text-indigo-700" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            placeholder="Masukkan kata sandi"
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            onKeyUp={handlePasswordKeyEvent}
                            onKeyDown={handlePasswordKeyEvent}
                            className="w-full rounded-xl py-2.5 pl-9 pr-10 text-xs text-slate-900 liquid-glass-input focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-900/5 transition-all duration-150 cursor-pointer"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                        {capsLockOn && (
                          <p className="text-[11px] text-amber-700 mt-1 font-medium">
                            Caps Lock sedang aktif.
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      id="submit-login-btn"
                      type="submit"
                      disabled={isSubmittingLogin}
                      className="group flex w-full items-center justify-center gap-2 rounded-xl liquid-glass-btn py-2.5 text-xs sm:text-sm font-semibold text-white disabled:opacity-60 cursor-pointer"
                    >
                      {isSubmittingLogin ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          <span>Memeriksa akun...</span>
                        </>
                      ) : (
                        <>
                          <span>Masuk</span>
                          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                        </>
                      )}
                    </button>

                    <div className="pt-3 border-t border-slate-900/[0.06] flex items-center justify-between text-xs">
                      <span className="text-slate-600">Belum punya akun toko?</span>
                      <button
                        type="button"
                        onClick={() => {
                          setMode('register');
                          setErrorMessage('');
                        }}
                        className="font-semibold text-indigo-700 hover:text-indigo-900 hover:underline cursor-pointer"
                      >
                        Daftar sekarang
                      </button>
                    </div>
                  </form>
                )}

                {/* FORGOT PASSWORD */}
                {mode === 'forgot_password' && (
                  <form
                    key="forgot_password"
                    onSubmit={handleForgotPasswordSubmit}
                    className="space-y-4 animate-glass-panel-in"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setMode('login');
                            setErrorMessage('');
                            setResetSuccessMsg('');
                          }}
                          className="p-1.5 rounded-lg hover:bg-slate-900/5 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                          title="Kembali"
                          aria-label="Kembali ke halaman masuk"
                        >
                          <ArrowLeft className="h-4 w-4" />
                        </button>
                        <h2 className="text-base font-bold text-slate-900">Lupa kata sandi</h2>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        Masukkan email yang terdaftar. Kami akan kirim tautan untuk membuat kata sandi baru.
                      </p>
                    </div>

                    {resetSuccessMsg ? (
                      <div className="rounded-xl border border-emerald-200/90 bg-emerald-50/85 backdrop-blur-md p-4 space-y-3 animate-glass-panel-in">
                        <div className="flex items-start gap-2.5 text-emerald-800 text-xs">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                          <div className="space-y-0.5">
                            <span className="font-semibold text-emerald-950 block">
                              Tautan sudah dikirim
                            </span>
                            <p className="leading-relaxed">{resetSuccessMsg}</p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setMode('login');
                            setResetSuccessMsg('');
                          }}
                          className="w-full rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs py-2.5 transition-colors cursor-pointer"
                        >
                          Kembali ke halaman masuk
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="group">
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Email terdaftar
                          </label>
                          <div className="relative">
                            <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 transition-colors duration-200 group-focus-within:text-indigo-700" />
                            <input
                              type="email"
                              required
                              placeholder="nama@email.com"
                              value={forgotEmail}
                              onChange={(e) => setForgotEmail(e.target.value)}
                              className="w-full rounded-xl py-2.5 pl-9 pr-3 text-xs text-slate-900 liquid-glass-input focus:outline-none"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={isSendingReset}
                          className="group flex w-full items-center justify-center gap-2 rounded-xl liquid-glass-btn py-2.5 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
                        >
                          {isSendingReset ? (
                            <>
                              <RefreshCw className="h-4 w-4 animate-spin" />
                              <span>Mengirim tautan...</span>
                            </>
                          ) : (
                            <>
                              <span>Kirim tautan reset</span>
                              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setMode('login');
                            setErrorMessage('');
                          }}
                          className="w-full text-center text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                        >
                          Kembali ke halaman masuk
                        </button>
                      </>
                    )}
                  </form>
                )}

                {/* RESET PASSWORD */}
                {mode === 'reset_password' && (
                  <form
                    key="reset_password"
                    onSubmit={handleResetPasswordSubmit}
                    className="space-y-4 animate-glass-panel-in"
                  >
                    <div>
                      <h2 className="text-base font-bold text-slate-900">Buat kata sandi baru</h2>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Untuk akun <strong className="text-slate-900">{forgotEmail}</strong>.
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="group">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Kata sandi baru
                        </label>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 transition-colors duration-200 group-focus-within:text-indigo-700" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            placeholder="Buat kata sandi baru"
                            value={newResetPassword}
                            onChange={(e) => setNewResetPassword(e.target.value)}
                            onKeyUp={handlePasswordKeyEvent}
                            onKeyDown={handlePasswordKeyEvent}
                            className="w-full rounded-xl py-2.5 pl-9 pr-10 text-xs text-slate-900 liquid-glass-input focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-900/5 transition-all duration-150 cursor-pointer"
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                        <PasswordRequirementGuide password={newResetPassword} showAlways={true} />
                      </div>

                      <div className="group">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Ulangi kata sandi baru
                        </label>
                        <div className="relative">
                          <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 transition-colors duration-200 group-focus-within:text-indigo-700" />
                          <input
                            type={showPassword ? 'text' : 'password'}
                            required
                            minLength={4}
                            placeholder="Ketik ulang kata sandi baru"
                            value={confirmResetPassword}
                            onChange={(e) => setConfirmResetPassword(e.target.value)}
                            className="w-full rounded-xl py-2.5 pl-9 pr-3 text-xs text-slate-900 liquid-glass-input focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingResetPass}
                      className="group flex w-full items-center justify-center gap-2 rounded-xl liquid-glass-btn py-2.5 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
                    >
                      {isSubmittingResetPass ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          <span>Menyimpan...</span>
                        </>
                      ) : (
                        <>
                          <span>Simpan &amp; Masuk</span>
                          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setErrorMessage('');
                      }}
                      className="w-full text-center text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                    >
                      Kembali ke halaman masuk
                    </button>
                  </form>
                )}
              </div>
            </div>

            <p className="text-center text-[11px] text-slate-500">
              DelPOS v1.2 · &copy; {new Date().getFullYear()} DelPOS
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
