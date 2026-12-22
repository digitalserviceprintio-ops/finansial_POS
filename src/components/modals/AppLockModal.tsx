import React, { useState, useEffect, useRef } from 'react';
import {
  Lock,
  Unlock,
  Eye,
  EyeOff,
  ShieldCheck,
  AlertCircle,
  LogOut,
  KeyRound,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { soundManager } from '../../utils/soundAlert';

export const AppLockModal: React.FC = () => {
  const {
    isAppLocked,
    currentUser,
    storeProfile,
    unlockApp,
    logoutUser,
    lockDurationMinutes,
    showToast,
  } = useApp();

  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [useKeypad, setUseKeypad] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isAppLocked) {
      setPasswordInput('');
      setErrorMsg('');
      setIsSuccess(false);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 200);
    }
  }, [isAppLocked]);

  if (!isAppLocked || !currentUser) {
    return null;
  }

  const handleUnlock = async (pwdToTest?: string) => {
    const password = pwdToTest !== undefined ? pwdToTest : passwordInput;
    if (!password.trim()) {
      setErrorMsg('Masukkan kata sandi akun Anda.');
      return;
    }

    const result = await unlockApp(password);
    if (result.success) {
      setIsSuccess(true);
      soundManager.playSuccessChime();
      showToast(result.message || 'Layar berhasil dibuka.', 'success');
      setTimeout(() => {
        setPasswordInput('');
        setErrorMsg('');
        setIsSuccess(false);
      }, 350);
    } else {
      setErrorMsg(result.message || 'Kata sandi salah. Silakan coba lagi.');
      inputRef.current?.focus();
    }
  };

  const handleKeypadPress = (val: string) => {
    if (val === 'CLEAR') {
      setPasswordInput('');
      setErrorMsg('');
    } else if (val === 'BACK') {
      setPasswordInput((prev) => prev.slice(0, -1));
      setErrorMsg('');
    } else if (passwordInput.length < 32) {
      setPasswordInput(passwordInput + val);
      setErrorMsg('');
    }
  };

  return (
    <div
      id="app-lock-screen-modal"
      className="fixed inset-0 z-9999 flex items-center justify-center p-4 bg-slate-900/80"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white overflow-hidden">
        {/* Header */}
        <div className="border-b border-slate-200 bg-slate-50 p-5 text-center space-y-2">
          <div className="flex items-center justify-center gap-2 text-[11px] font-medium text-slate-600 tabular-nums">
            <Clock className="h-3.5 w-3.5 text-slate-500" />
            <span>Terkunci otomatis setelah {lockDurationMinutes} menit</span>
          </div>

          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-orange-700">
            {isSuccess ? (
              <Unlock className="h-5 w-5 text-emerald-600" />
            ) : (
              <Lock className="h-5 w-5" />
            )}
          </div>

          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Layar terkunci
            </h2>
            <p className="text-xs text-slate-600 mt-1 max-w-xs mx-auto leading-relaxed">
              Masukkan kata sandi akun Anda untuk melanjutkan penggunaan kasir.
            </p>
          </div>
        </div>

        {/* User Info */}
        <div className="px-5 pt-4">
          <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <img
              src={
                currentUser.avatarUrl ||
                'https://lh3.googleusercontent.com/aida-public/AB6AXuBJ_UeVtMqix0sJCZHs2TtKM5-d72Pea84EAktZj50a8963OhMvLReqs1NHQ5_GHU31yQIOvnrJgSfVJ_GeiKlPatJEFijCOybVvFFiMGK5NOxgk9QrAVW_iXOt0iW_JoPaZYQPCnyP7yXiRGmSsKfKm7wGSICkKlm5wlq8E4GuzgUAsgAUa1swPQ-m8CDYgnJ9jjXFUt_9CTSEQH_yEVGaOFNO6eA39ylX7lz2CTC7oAh5YPsc0Mc'
              }
              alt={currentUser.fullName}
              className="h-10 w-10 rounded-full border border-slate-200 object-cover shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold text-slate-900 truncate">
                  {currentUser.fullName}
                </p>
                <span className="text-slate-300">·</span>
                <span className="text-[11px] font-medium text-orange-700 shrink-0">
                  {currentUser.role === 'owner' ? 'Pemilik' : 'Kasir'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {storeProfile.name || 'Toko'} · {currentUser.email || currentUser.phone}
              </p>
            </div>
          </div>
        </div>

        {/* Form */}
        <div className="p-5 space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleUnlock();
            }}
            className="space-y-3"
          >
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                  <KeyRound className="h-3.5 w-3.5 text-slate-500" />
                  <span>Kata sandi</span>
                </label>
                <button
                  type="button"
                  onClick={() => setUseKeypad(!useKeypad)}
                  className="text-[11px] font-semibold text-orange-700 hover:underline cursor-pointer"
                >
                  {useKeypad ? 'Pakai keyboard' : 'Pakai numpad'}
                </button>
              </div>

              <div className="relative">
                <input
                  ref={inputRef}
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="Masukkan kata sandi akun"
                  className={`w-full rounded-lg border py-2.5 pl-3 pr-10 text-sm text-slate-900 focus:outline-none ${
                    errorMsg
                      ? 'border-red-400 bg-red-50'
                      : 'border-slate-300 bg-white focus:border-orange-700'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {errorMsg && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-700">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{errorMsg}</span>
                </p>
              )}
            </div>

            {useKeypad && (
              <div className="grid grid-cols-3 gap-2 pt-1">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'Hapus'].map((btn) => (
                  <button
                    key={btn}
                    type="button"
                    onClick={() => {
                      if (btn === 'C') handleKeypadPress('CLEAR');
                      else if (btn === 'Hapus') handleKeypadPress('BACK');
                      else handleKeypadPress(btn);
                    }}
                    className={`h-10 rounded-lg border text-xs font-semibold tabular-nums cursor-pointer ${
                      btn === 'C'
                        ? 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                        : btn === 'Hapus'
                        ? 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'
                        : 'border-slate-200 bg-white text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    {btn}
                  </button>
                ))}
              </div>
            )}

            <button
              type="submit"
              disabled={isSuccess}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-orange-700 py-2.5 px-4 text-xs font-semibold text-white hover:bg-orange-800 disabled:opacity-70 cursor-pointer"
            >
              {isSuccess ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Membuka...</span>
                </>
              ) : (
                <>
                  <Unlock className="h-4 w-4" />
                  <span>Buka kunci</span>
                </>
              )}
            </button>
          </form>

          <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-3">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Verifikasi akun</span>
            </div>

            <button
              type="button"
              onClick={() => logoutUser()}
              className="flex items-center gap-1 text-xs font-semibold text-red-700 hover:underline cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Ganti akun</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
