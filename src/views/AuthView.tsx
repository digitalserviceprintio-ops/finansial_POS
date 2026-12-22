import React, { useState, useRef, useEffect, useCallback } from 'react';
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
  RotateCcw,
  Eye,
  EyeOff,
  AlertCircle,
  AlertTriangle,
  Clock,
  LogOut,
  Smartphone,
  MessageCircle,
  ExternalLink,
  Sun,
  Moon,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../context/AppContext';
import {
  formatDisplayPhone,
  validateIndonesianPhoneNumber,
} from '../utils/whatsappService';
import { DelPOSLogo } from '../components/brand/DelPOSLogo';
import { BrandLottieLoader } from '../components/brand/BrandLottieLoader';
import { MagneticButton } from '../components/ui/MagneticButton';
import { PasswordRequirementGuide } from '../components/auth/PasswordRequirementGuide';
import {
  ThreeLoginCharacter,
  type CardTransformState,
  type CharacterPhase,
} from '../components/auth/ThreeLoginCharacter';
import { validatePassword, validateEmailAddress } from '../utils/security';

export const AuthView: React.FC = () => {
  const {
    registerDirectly,
    resendWhatsAppOtp,
    verifyOtpCode,
    loginWithCredentials,
    loginWithGoogle,
    sendPasswordResetLink,
    resetUserPassword,
    showToast,
  } = useApp();
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const [mode, setMode] = useState<'register' | 'verify' | 'login' | 'forgot_password' | 'reset_password'>('login');
  const [displayedMode, setDisplayedMode] = useState<'register' | 'verify' | 'login' | 'forgot_password' | 'reset_password'>('login');
  const [flipState, setFlipState] = useState<{ key: number; dir: 1 | -1 }>({ key: 0, dir: 1 });
  const flipSwapTimerRef = useRef<number | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [errorKey, setErrorKey] = useState(0);

  const setViewModeImmediate = useCallback(
    (next: 'register' | 'verify' | 'login' | 'forgot_password' | 'reset_password') => {
      if (flipSwapTimerRef.current !== null) {
        window.clearTimeout(flipSwapTimerRef.current);
        flipSwapTimerRef.current = null;
      }
      setMode(next);
      setDisplayedMode(next);
    },
    []
  );

  const handleSwitchAuthTab = useCallback(
    (target: 'login' | 'register') => {
      setErrorMessage('');
      setResetSuccessMsg('');

      const isAlreadyTarget =
        (target === 'login' &&
          (mode === 'login' || mode === 'forgot_password' || mode === 'reset_password')) ||
        (target === 'register' && mode === 'register');

      if (isAlreadyTarget && displayedMode === target) return;

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      if (prefersReduced) {
        setViewModeImmediate(target);
        return;
      }

      if (flipSwapTimerRef.current !== null) {
        window.clearTimeout(flipSwapTimerRef.current);
        flipSwapTimerRef.current = null;
      }

      setMode(target);
      setFlipState((prev) => ({
        key: prev.key + 1,
        dir: target === 'register' ? 1 : -1,
      }));

      // Swap inner form face cleanly right at the edge-on midpoint of the 360° turn
      flipSwapTimerRef.current = window.setTimeout(() => {
        setDisplayedMode(target);
        flipSwapTimerRef.current = null;
      }, 245);
    },
    [displayedMode, mode, setViewModeImmediate]
  );

  useEffect(() => {
    return () => {
      if (flipSwapTimerRef.current !== null) {
        window.clearTimeout(flipSwapTimerRef.current);
      }
    };
  }, []);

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
  const cardMotionRef = useRef<HTMLDivElement | null>(null);
  const cardGlowRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const [replayKey, setReplayKey] = useState(0);
  const [characterPhase, setCharacterPhase] = useState<CharacterPhase>('walk_in');

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const saved = localStorage.getItem('delpos_theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return document.documentElement.classList.contains('dark');
  });

  const applyTheme = (dark: boolean) => {
    setIsDark(dark);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', dark);
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', dark ? '#0B0C0F' : '#0066FF');
      }
    }
    try {
      localStorage.setItem('delpos_theme', dark ? 'dark' : 'light');
    } catch {}
  };

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', isDark);
    }
  }, [isDark]);

  const handleCardTransform = useCallback((t: CardTransformState) => {
    const el = cardMotionRef.current;
    if (!el) return;
    el.style.transform = `translate3d(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px, 0) scale(${t.scale.toFixed(4)}) rotate(${t.rotateZ.toFixed(2)}deg)`;
    el.style.opacity = t.opacity.toFixed(3);
    if (cardRef.current) {
      const lift = t.shadowBoost;
      if (lift > 0.02) {
        cardRef.current.style.boxShadow = document.documentElement.classList.contains('dark')
          ? `0 ${Math.round(28 + lift * 22)}px ${Math.round(64 + lift * 36)}px -18px rgba(0, 0, 0, ${(0.72 + lift * 0.16).toFixed(2)}), 0 0 0 1px rgba(255,255,255,0.09)`
          : `0 ${Math.round(26 + lift * 22)}px ${Math.round(58 + lift * 32)}px -20px rgba(15, 23, 42, ${(0.14 + lift * 0.12).toFixed(2)}), 0 0 0 1px rgba(255,255,255,0.75)`;
      } else {
        cardRef.current.style.boxShadow = '';
      }
    }
  }, []);

  // Safety net: never leave login card invisible if WebGL is blocked or throttled
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const el = cardMotionRef.current;
      if (el && (el.style.opacity === '' || parseFloat(el.style.opacity) < 0.05)) {
        el.style.opacity = '1';
        el.style.transform = 'translate3d(0px, 0px, 0) scale(1) rotate(0deg)';
        setCharacterPhase('idle');
      }
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [replayKey]);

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
      card.style.setProperty('--spot-x', `${x.toFixed(1)}px`);
      card.style.setProperty('--spot-y', `${y.toFixed(1)}px`);
      card.style.setProperty('--spot-opacity', '1');
      glow.style.background = isDark
        ? `radial-gradient(380px circle at ${x}px ${y}px, rgba(251, 146, 60, 0.14), rgba(234, 88, 12, 0.08) 38%, transparent 72%)`
        : `radial-gradient(380px circle at ${x}px ${y}px, rgba(234, 88, 12, 0.085), rgba(249, 115, 22, 0.045) 38%, transparent 72%)`;
      glow.style.opacity = '1';
    }
  };

  const handleStageMouseLeave = () => {
    if (cardRef.current) {
      cardRef.current.style.setProperty('--spot-opacity', '0');
    }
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
        setViewModeImmediate('reset_password');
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
        setViewModeImmediate('reset_password');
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
        setViewModeImmediate('login');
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
      className="relative min-h-[100dvh] liquid-canvas overflow-x-clip flex flex-col items-center justify-center px-3.5 py-6 sm:p-6 transition-colors duration-300"
    >
      {/* Ambient Drifting Studio Orbs + Subtle Horizon Floor Glow */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="animate-liquid-orb-a absolute -top-28 -left-24 h-[440px] w-[440px] rounded-full blur-3xl opacity-65 dark:opacity-55"
          style={{
            background: isDark
              ? 'radial-gradient(circle, rgba(234, 88, 12, 0.24) 0%, rgba(194, 65, 12, 0.11) 50%, transparent 74%)'
              : 'radial-gradient(circle, rgba(251, 146, 60, 0.22) 0%, rgba(254, 215, 170, 0.14) 52%, transparent 74%)',
          }}
        />
        <div
          className="animate-liquid-orb-b absolute top-1/3 -right-24 h-[460px] w-[460px] rounded-full blur-3xl opacity-70 dark:opacity-50"
          style={{
            background: isDark
              ? 'radial-gradient(circle, rgba(249, 115, 22, 0.2) 0%, rgba(154, 52, 18, 0.1) 52%, transparent 74%)'
              : 'radial-gradient(circle, rgba(253, 186, 116, 0.24) 0%, rgba(255, 237, 213, 0.14) 50%, transparent 74%)',
          }}
        />
        <div
          className="animate-liquid-orb-c absolute -bottom-28 left-1/3 h-[380px] w-[380px] rounded-full blur-3xl opacity-55 dark:opacity-45"
          style={{
            background: isDark
              ? 'radial-gradient(circle, rgba(194, 65, 12, 0.2) 0%, rgba(24, 24, 27, 0.14) 55%, transparent 76%)'
              : 'radial-gradient(circle, rgba(234, 226, 216, 0.42) 0%, rgba(254, 215, 170, 0.14) 55%, transparent 76%)',
          }}
        />
        {/* Studio stage horizon glow */}
        <div
          className="absolute inset-x-0 bottom-0 h-[44vh]"
          style={{
            background: isDark
              ? 'radial-gradient(ellipse 68% 58% at 50% 100%, rgba(249, 115, 22, 0.085), rgba(24, 20, 18, 0.28) 46%, transparent 78%)'
              : 'radial-gradient(ellipse 68% 58% at 50% 100%, rgba(255, 255, 255, 0.9), rgba(235, 228, 218, 0.42) 46%, transparent 78%)',
          }}
        />
        {/* Subtle fine architectural studio grid */}
        <div
          className="absolute inset-0 opacity-[0.032] dark:opacity-[0.04]"
          style={{
            backgroundImage: isDark
              ? 'linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)'
              : 'linear-gradient(rgba(15,23,42,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,0.5) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            maskImage: 'radial-gradient(ellipse 75% 75% at 50% 50%, #000 18%, transparent 78%)',
            WebkitMaskImage: 'radial-gradient(ellipse 75% 75% at 50% 50%, #000 18%, transparent 78%)',
          }}
        />
      </div>

      {/* Unified Full-Viewport 3D Character Stage (same side-pull experience on mobile, tablet & desktop) */}
      <div className="fixed inset-0 h-full w-full pointer-events-none z-[5]">
        <ThreeLoginCharacter
          isDark={isDark}
          replayKey={replayKey}
          cardWidthPx={displayedMode === 'register' ? 540 : 440}
          onCardTransform={handleCardTransform}
          onPhaseChange={setCharacterPhase}
        />
      </div>

      {/* Single Clean Centered Login Flow */}
      <div
        className={`relative z-10 w-full mx-auto pt-12 pb-3 sm:py-4 space-y-4 transition-[max-width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          displayedMode === 'register' ? 'max-w-[540px]' : 'max-w-[440px]'
        }`}
      >
        {/* Outer wrapper driven directly at 60fps by ThreeLoginCharacter side-pull */}
        <div
          ref={cardMotionRef}
          className="will-change-transform origin-center"
          style={{ opacity: 0 }}
        >
          {/* Perspective container decoupled from 60fps drag transform */}
          <div style={{ perspective: '1600px' }}>
            <motion.div
              key={flipState.key}
              initial={
                flipState.key === 0
                  ? false
                  : { rotateY: 0, scale: 1 }
              }
              animate={
                flipState.key === 0
                  ? { rotateY: 0, scale: 1 }
                  : {
                      rotateY: flipState.dir * 360,
                      scale: [1, 0.92, 1],
                    }
              }
              transition={{
                duration: 0.78,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{ transformStyle: 'preserve-3d' }}
              className="will-change-transform"
            >
              <div
                ref={cardRef}
                className="relative rounded-[26px] liquid-glass-surface overflow-hidden"
                style={
                  {
                    '--spot-x': '50%',
                    '--spot-y': '50%',
                    '--spot-opacity': '0',
                    backdropFilter: 'none',
                    WebkitBackdropFilter: 'none',
                    backgroundColor: isDark
                      ? 'rgba(13, 16, 23, 0.96)'
                      : 'rgba(255, 255, 255, 0.97)',
                    borderColor: isDark
                      ? 'rgba(255, 255, 255, 0.11)'
                      : 'rgba(15, 23, 42, 0.08)',
                    boxShadow: isDark
                      ? 'inset 0 1px 0 rgba(255,255,255,0.12), inset 0 -1px 0 rgba(0,0,0,0.45), 0 42px 88px -28px rgba(0,0,0,0.88), 0 18px 36px -22px rgba(249,115,22,0.18)'
                      : 'inset 0 1px 0 rgba(255,255,255,1), inset 0 -1px 0 rgba(20,18,16,0.04), 0 38px 80px -30px rgba(20,18,16,0.18), 0 14px 32px -18px rgba(194,65,12,0.1)',
                  } as React.CSSProperties
                }
              >
                {/* Specular light sweep during 360° flip */}
                {flipState.key > 0 && (
                  <motion.div
                    key={`sheen-${flipState.key}`}
                    aria-hidden="true"
                    initial={{ x: flipState.dir > 0 ? '-120%' : '120%', opacity: 0 }}
                    animate={{
                      x: flipState.dir > 0 ? '140%' : '-140%',
                      opacity: [0, 0.65, 0],
                    }}
                    transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
                    className="pointer-events-none absolute inset-0 z-30"
                    style={{
                      background: isDark
                        ? 'linear-gradient(112deg, transparent 22%, rgba(255,255,255,0.18) 50%, transparent 78%)'
                        : 'linear-gradient(112deg, transparent 22%, rgba(255,255,255,0.82) 50%, transparent 78%)',
                    }}
                  />
                )}

                {/* Pointer-tracking soft glow layer */}
                <div
                  ref={cardGlowRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 z-0"
                />

                {/* Cursor-reactive subtle perimeter border highlight */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[26px] z-20 transition-opacity duration-200"
                  style={{
                    padding: '1.25px',
                    background: isDark
                      ? 'radial-gradient(280px circle at var(--spot-x) var(--spot-y), rgba(251, 146, 60, 0.85), rgba(234, 88, 12, 0.58) 40%, transparent 72%)'
                      : 'radial-gradient(280px circle at var(--spot-x) var(--spot-y), rgba(234, 88, 12, 0.62), rgba(251, 146, 60, 0.38) 42%, transparent 72%)',
                    WebkitMask:
                      'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
                    WebkitMaskComposite: 'xor',
                    mask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
                    maskComposite: 'exclude',
                    opacity: 'var(--spot-opacity)',
                  }}
                />

                {/* Soft Top Hairline Specular */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/95 dark:via-white/30 to-transparent z-10"
                />

                {/* Header: Brand Logo + Theme Switch + Clean Mode Tabs */}
                <div className="relative z-10 px-6 sm:px-8 pt-6 sm:pt-7 pb-5 border-b border-slate-200/70 dark:border-white/[0.08] space-y-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="group/logo inline-flex items-center">
                      <DelPOSLogo variant="compact" size="md" showPoweredBy={true} />
                    </div>

                    <button
                      id="auth-theme-toggle-btn"
                      type="button"
                      onClick={() => applyTheme(!isDark)}
                      aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
                      title={isDark ? 'Mode Terang' : 'Mode Gelap'}
                      className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 dark:border-white/[0.12] bg-slate-50/90 dark:bg-white/[0.06] text-slate-600 dark:text-zinc-200 hover:bg-white dark:hover:bg-white/[0.12] hover:border-slate-300 dark:hover:border-white/[0.22] shadow-[0_2px_10px_-4px_rgba(15,23,42,0.12)] transition-all duration-200 cursor-pointer"
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={isDark ? 'moon' : 'sun'}
                          initial={{ rotate: -65, scale: 0.65, opacity: 0 }}
                          animate={{ rotate: 0, scale: 1, opacity: 1 }}
                          exit={{ rotate: 65, scale: 0.65, opacity: 0 }}
                          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                          className="inline-flex"
                        >
                          {isDark ? (
                            <Sun className="h-4 w-4 text-amber-300" />
                          ) : (
                            <Moon className="h-4 w-4 text-slate-700" />
                          )}
                        </motion.span>
                      </AnimatePresence>
                    </button>
                  </div>

                  {displayedMode !== 'verify' &&
                    displayedMode !== 'forgot_password' &&
                    displayedMode !== 'reset_password' && (
                      <div className="relative grid grid-cols-2 p-1 rounded-[14px] bg-slate-100/95 dark:bg-white/[0.05] border border-slate-200/75 dark:border-white/[0.08] shadow-[inset_0_1px_2px_rgba(15,23,42,0.04)]">
                        <button
                          id="tab-login-btn"
                          type="button"
                          onClick={() => handleSwitchAuthTab('login')}
                          className={`relative z-10 py-2.5 text-center text-xs font-semibold tracking-[0.01em] rounded-[10px] transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                            isLoginTabActive
                              ? 'text-slate-900 dark:text-white'
                              : 'text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                          }`}
                        >
                          {isLoginTabActive && (
                            <motion.span
                              layoutId="auth-mode-pill"
                              transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                              className="absolute inset-0 rounded-[10px] bg-white dark:bg-[#1E2330] border border-slate-200/80 dark:border-white/[0.12] shadow-[0_6px_16px_-8px_rgba(15,23,42,0.2)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_8px_18px_-8px_rgba(0,0,0,0.72)] -z-10"
                            />
                          )}
                          Masuk
                        </button>
                        <button
                          id="tab-register-btn"
                          type="button"
                          onClick={() => handleSwitchAuthTab('register')}
                          className={`relative z-10 py-2.5 text-center text-xs font-semibold tracking-[0.01em] rounded-[10px] transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                            mode === 'register'
                              ? 'text-slate-900 dark:text-white'
                              : 'text-slate-500 hover:text-slate-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                          }`}
                        >
                          {mode === 'register' && (
                            <motion.span
                              layoutId="auth-mode-pill"
                              transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                              className="absolute inset-0 rounded-[10px] bg-white dark:bg-[#1E2330] border border-slate-200/80 dark:border-white/[0.12] shadow-[0_6px_16px_-8px_rgba(15,23,42,0.2)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_8px_18px_-8px_rgba(0,0,0,0.72)] -z-10"
                            />
                          )}
                          Daftar
                        </button>
                      </div>
                    )}
                </div>

                {/* Form Area */}
                <div className="relative z-10 px-6 sm:px-8 py-6 sm:py-7 space-y-5">
            {deviceConflict && (
              <div className="rounded-2xl border border-amber-300/80 dark:border-amber-500/35 bg-amber-50/90 dark:bg-amber-950/35 backdrop-blur-md p-4 space-y-3 animate-glass-panel-in">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0 space-y-2">
                    <div>
                      <h4 className="text-sm font-semibold text-amber-950 dark:text-amber-100">
                        Akun sedang dipakai di perangkat lain
                      </h4>
                      <p className="text-xs text-amber-900 dark:text-amber-200/90 mt-0.5 leading-relaxed">
                        Akun <strong>{deviceConflict.userEmail}</strong> saat ini masih aktif
                        di perangkat berikut:
                      </p>
                    </div>

                    <div className="rounded-xl border border-amber-200/80 dark:border-amber-500/25 bg-white/90 dark:bg-black/25 p-3 text-xs space-y-1">
                      <div className="flex items-center gap-2 text-slate-900 dark:text-white font-medium">
                        <Smartphone className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400 shrink-0" />
                        <span className="truncate">{deviceConflict.deviceName}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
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

                    <p className="text-[11px] text-amber-900 dark:text-amber-200/85 leading-relaxed">
                      Satu akun hanya aktif di satu perangkat agar catatan transaksi tidak bentrok.
                      Keluar dari perangkat sebelumnya, atau pindahkan sesi ke sini jika perangkat
                      lama sudah tidak bisa diakses.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                      <MagneticButton
                        type="button"
                        strength={0.2}
                        maxOffset={5}
                        onClick={handleRecheckSession}
                        disabled={isCheckingConflict}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 text-white px-3 py-2 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {isCheckingConflict ? (
                          <BrandLottieLoader size="xs" variant="white" />
                        ) : (
                          <RefreshCw className="h-3.5 w-3.5" />
                        )}
                        <span>{isCheckingConflict ? 'Memeriksa...' : 'Cek ulang'}</span>
                      </MagneticButton>

                      <button
                        type="button"
                        onClick={handleForceOverride}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 dark:border-amber-500/40 bg-white/90 dark:bg-white/[0.06] hover:bg-amber-100 dark:hover:bg-white/[0.12] text-amber-950 dark:text-amber-100 px-3 py-2 text-xs font-medium transition-colors cursor-pointer"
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
                className="flex items-start gap-2 rounded-xl bg-rose-50/90 dark:bg-rose-950/40 backdrop-blur-md border border-rose-200/90 dark:border-rose-500/35 p-3 text-xs text-rose-700 dark:text-rose-200 animate-glass-shake"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            <AnimatePresence mode="wait" initial={false}>
              {/* LOGIN */}
              {displayedMode === 'login' && (
                <motion.form
                  key="login"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  onSubmit={handleLoginSubmit}
                  className="space-y-4"
                >
                  <div>
                    <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                      Masuk ke akun toko
                    </h1>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                      Gunakan email atau nomor WhatsApp yang sudah terdaftar.
                    </p>
                  </div>

                  <div className="space-y-3.5">
                    <div className="group">
                      <label className="block text-xs font-medium text-slate-700 dark:text-zinc-200 mb-1.5">
                        Email atau nomor WhatsApp
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-zinc-500 transition-colors duration-200 group-focus-within:text-orange-600 dark:group-focus-within:text-orange-400" />
                        <input
                          type="text"
                          required
                          autoComplete="username"
                          placeholder="nama@email.com atau 0812xxxxxxxx"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          className="w-full rounded-xl py-2.5 pl-10 pr-3.5 text-xs sm:text-[13px] text-slate-900 dark:text-white liquid-glass-input focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="group">
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-medium text-slate-700 dark:text-zinc-200">
                          Kata sandi
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setForgotEmail(loginEmail || '');
                            setViewModeImmediate('forgot_password');
                            setErrorMessage('');
                            setResetSuccessMsg('');
                          }}
                          className="text-xs font-medium text-orange-700 dark:text-orange-400 hover:text-orange-900 dark:hover:text-orange-300 hover:underline transition-colors cursor-pointer"
                        >
                          Lupa kata sandi?
                        </button>
                      </div>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-zinc-500 transition-colors duration-200 group-focus-within:text-orange-600 dark:group-focus-within:text-orange-400" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder="Masukkan kata sandi"
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          onKeyUp={handlePasswordKeyEvent}
                          onKeyDown={handlePasswordKeyEvent}
                          className="w-full rounded-xl py-2.5 pl-10 pr-10 text-xs sm:text-[13px] text-slate-900 dark:text-white liquid-glass-input focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/10 transition-all duration-150 cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {capsLockOn && (
                        <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-1.5 font-medium">
                          Caps Lock sedang aktif.
                        </p>
                      )}
                    </div>
                  </div>

                  <MagneticButton
                    id="submit-login-btn"
                    type="submit"
                    strength={0.2}
                    maxOffset={6}
                    disabled={isSubmittingLogin}
                    className="group flex w-full items-center justify-center gap-2 rounded-xl liquid-glass-btn py-3 text-xs sm:text-sm font-semibold text-white disabled:opacity-60 cursor-pointer"
                  >
                    {isSubmittingLogin ? (
                      <>
                        <BrandLottieLoader size="xs" variant="white" />
                        <span>Memeriksa akun...</span>
                      </>
                    ) : (
                      <>
                        <span>Masuk</span>
                        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </>
                    )}
                  </MagneticButton>

                  <div className="relative py-1">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-200/80 dark:border-white/10" />
                    </div>
                    <div className="relative flex justify-center text-[11px]">
                      <span className="bg-white/80 dark:bg-zinc-900/80 px-2.5 text-slate-400 dark:text-zinc-500">
                        atau sinkronisasi cloud
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isGoogleLoading || isSubmittingLogin}
                    onClick={async () => {
                      setErrorMessage('');
                      setIsGoogleLoading(true);
                      const res = await loginWithGoogle();
                      setIsGoogleLoading(false);
                      if (res.success) {
                        showToast(res.message, 'success');
                      } else if (res.message) {
                        setErrorMessage(res.message);
                      }
                    }}
                    className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white/90 dark:bg-white/5 py-2.5 px-4 text-xs sm:text-[13px] font-semibold text-slate-700 dark:text-zinc-100 hover:bg-orange-50/60 dark:hover:bg-white/10 hover:border-orange-300 dark:hover:border-orange-500/40 transition-all cursor-pointer disabled:opacity-60"
                  >
                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.25-.95 2.31-2.02 3.02l3.27 2.54c1.9-1.76 3-4.35 3-7.43 0-.72-.06-1.41-.19-2.03H12z" />
                      <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.44l-3.27-2.54c-.9.6-2.06.96-3.35.96-2.58 0-4.76-1.74-5.54-4.08H3.08v2.62A10 10 0 0 0 12 22z" />
                      <path fill="#FBBC05" d="M6.46 13.9a5.98 5.98 0 0 1 0-3.8V7.48H3.08a10 10 0 0 0 0 9.04l3.38-2.62z" />
                      <path fill="#4285F4" d="M12 6.02c1.47 0 2.79.5 3.83 1.5l2.87-2.87C16.95 3 14.7 2 12 2A10 10 0 0 0 3.08 7.48l3.38 2.62C7.24 7.76 9.42 6.02 12 6.02z" />
                    </svg>
                    <span>{isGoogleLoading ? 'Menghubungkan Google...' : 'Masuk dengan Google'}</span>
                  </button>
                </motion.form>
              )}

              {/* REGISTER */}
              {displayedMode === 'register' && (
                <motion.form
                  key="register"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  onSubmit={handleRegisterSubmit}
                  className="space-y-4"
                >
                  <div>
                    <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                      Buat akun toko baru
                    </h1>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                      Setelah mendaftar, kode 6 angka dikirim ke email Anda untuk mengaktifkan akun.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="group">
                      <label className="block text-xs font-medium text-slate-700 dark:text-zinc-200 mb-1.5">
                        Nama lengkap <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-zinc-500 transition-colors duration-200 group-focus-within:text-orange-600 dark:group-focus-within:text-orange-400" />
                        <input
                          type="text"
                          required
                          placeholder="Budi Santoso"
                          value={regFullName}
                          onChange={(e) => setRegFullName(e.target.value)}
                          className="w-full rounded-xl py-2.5 pl-9 pr-3 text-xs text-slate-900 dark:text-white liquid-glass-input focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="group">
                      <label className="block text-xs font-medium text-slate-700 dark:text-zinc-200 mb-1.5">
                        Nama usaha <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <Building className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-zinc-500 transition-colors duration-200 group-focus-within:text-orange-600 dark:group-focus-within:text-orange-400" />
                        <input
                          type="text"
                          required
                          placeholder="Kedai Kopi Kita"
                          value={regBusinessName}
                          onChange={(e) => setRegBusinessName(e.target.value)}
                          className="w-full rounded-xl py-2.5 pl-9 pr-3 text-xs text-slate-900 dark:text-white liquid-glass-input focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="group">
                      <label className="block text-xs font-medium text-slate-700 dark:text-zinc-200 mb-1.5">
                        Nomor WhatsApp <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <Phone
                          className={`pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 transition-colors duration-200 ${
                            regPhone && regPhoneValidation?.isValid
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : regPhone &&
                                (regPhoneTouched || regPhone.length >= 4) &&
                                !regPhoneValidation?.isValid
                              ? 'text-rose-500 dark:text-rose-400'
                              : 'text-slate-400 dark:text-zinc-500 group-focus-within:text-orange-600 dark:group-focus-within:text-orange-400'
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
                              ? '!border-emerald-500/80 text-slate-900 dark:text-white'
                              : regPhone &&
                                (regPhoneTouched || regPhone.length >= 4) &&
                                !regPhoneValidation?.isValid
                              ? '!border-rose-400 text-slate-900 dark:text-white'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        />
                        {regPhone && regPhoneValidation?.isValid ? (
                          <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-600 dark:text-emerald-400 animate-otp-pop" />
                        ) : regPhone &&
                          (regPhoneTouched || regPhone.length >= 4) &&
                          !regPhoneValidation?.isValid ? (
                          <AlertCircle className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-rose-500 dark:text-rose-400 animate-otp-pop" />
                        ) : null}
                      </div>
                      {regPhone &&
                      (regPhoneTouched || regPhone.length >= 4) &&
                      !regPhoneValidation?.isValid ? (
                        <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-1">
                          {regPhoneValidation?.message}
                        </p>
                      ) : regPhone && regPhoneValidation?.isValid ? (
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
                          Valid (+{regPhoneValidation?.cleanedPhone})
                        </p>
                      ) : (
                        <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
                          Awali dengan 08 atau 62.
                        </p>
                      )}
                    </div>

                    <div className="group">
                      <label className="block text-xs font-medium text-slate-700 dark:text-zinc-200 mb-1.5">
                        Email pemilik <span className="text-rose-500">*</span>
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-zinc-500 transition-colors duration-200 group-focus-within:text-orange-600 dark:group-focus-within:text-orange-400" />
                        <input
                          type="email"
                          required
                          placeholder="pemilik@tokokita.id"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          className="w-full rounded-xl py-2.5 pl-9 pr-3 text-xs text-slate-900 dark:text-white liquid-glass-input focus:outline-none"
                        />
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">
                        Untuk kirim kode aktivasi.
                      </p>
                    </div>

                    <div className="sm:col-span-2 group">
                      <label className="block text-xs font-medium text-slate-700 dark:text-zinc-200 mb-1.5">
                        Kata sandi
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-zinc-500 transition-colors duration-200 group-focus-within:text-orange-600 dark:group-focus-within:text-orange-400" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          placeholder="Buat kata sandi yang kuat"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          onKeyUp={handlePasswordKeyEvent}
                          onKeyDown={handlePasswordKeyEvent}
                          className="w-full rounded-xl py-2.5 pl-9 pr-10 text-xs text-slate-900 dark:text-white liquid-glass-input focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/10 transition-all duration-150 cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {capsLockOn && (
                        <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-1 font-medium">
                          Caps Lock sedang aktif.
                        </p>
                      )}
                      <PasswordRequirementGuide password={regPassword} />
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      id="terms-check"
                      checked={agreeTerms}
                      onChange={(e) => setAgreeTerms(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded accent-orange-600 cursor-pointer"
                    />
                    <span className="text-[11px] text-slate-600 dark:text-zinc-400 leading-relaxed">
                      Saya setuju dengan ketentuan layanan dan kebijakan data DelPOS.
                    </span>
                  </label>

                  <MagneticButton
                    id="submit-register-btn"
                    type="submit"
                    strength={0.2}
                    maxOffset={6}
                    disabled={isSubmittingRegister}
                    className="group flex w-full items-center justify-center gap-2 rounded-xl liquid-glass-btn py-3 text-xs sm:text-sm font-semibold text-white cursor-pointer disabled:opacity-60"
                  >
                    {isSubmittingRegister ? (
                      <>
                        <BrandLottieLoader size="xs" variant="white" />
                        <span>Mengirim kode verifikasi...</span>
                      </>
                    ) : (
                      <>
                        <span>Daftar &amp; Kirim Kode</span>
                        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </>
                    )}
                  </MagneticButton>
                </motion.form>
              )}

              {/* VERIFY OTP */}
              {displayedMode === 'verify' && (
                <motion.div
                  key="verify"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-5"
                >
                  <div className="text-center space-y-1.5">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300">
                      <MessageCircle className="h-6 w-6" />
                    </div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Verifikasi WhatsApp
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-zinc-400 max-w-sm mx-auto">
                      Masukkan 6 angka OTP yang dikirim ke{' '}
                      <strong className="text-slate-900 dark:text-white font-mono tabular-nums">
                        {formatDisplayPhone(verifPhone || regPhone)}
                      </strong>
                    </p>
                  </div>

                  <div className="rounded-xl liquid-glass-subtle p-4 space-y-3 text-xs">
                    <p className="text-slate-700 dark:text-zinc-200">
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
                      <div className="bg-white/90 dark:bg-black/25 rounded-lg p-3 border border-slate-200/80 dark:border-white/[0.1] flex items-center justify-between gap-3">
                        <div>
                          <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">
                            Kode OTP
                          </span>
                          <div className="text-xl font-bold font-mono tracking-widest text-slate-900 dark:text-white tabular-nums">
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
                          className="rounded-lg bg-slate-900 dark:bg-orange-600 hover:bg-slate-800 dark:hover:bg-orange-500 text-white font-medium text-xs px-3 py-1.5 transition-colors cursor-pointer"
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
                          className={`h-12 w-11 rounded-xl text-center font-mono text-lg font-bold text-slate-900 dark:text-white tabular-nums liquid-glass-input focus:outline-none ${
                            digit ? 'animate-otp-pop !border-orange-500/70 dark:!border-orange-400/70' : ''
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-zinc-400 px-1 tabular-nums">
                      <span>Berlaku 10 menit</span>
                      {resendTimer > 0 ? (
                        <span>Kirim ulang dalam {resendTimer}s</span>
                      ) : (
                        <button
                          type="button"
                          onClick={handleResendOtp}
                          className="font-semibold text-orange-700 dark:text-orange-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RefreshCw className="h-3 w-3" />
                          <span>Kirim ulang</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <MagneticButton
                      id="btn-verify-otp"
                      type="button"
                      strength={0.2}
                      maxOffset={6}
                      onClick={() => handleVerifyOtp()}
                      disabled={isVerifying}
                      className="flex w-full items-center justify-center gap-2 rounded-xl liquid-glass-btn py-2.5 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
                    >
                      {isVerifying ? (
                        <>
                          <BrandLottieLoader size="xs" variant="white" />
                          <span>Memeriksa kode...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Verifikasi</span>
                        </>
                      )}
                    </MagneticButton>

                    <button
                      type="button"
                      onClick={() => setViewModeImmediate('register')}
                      className="w-full py-1.5 text-xs font-medium text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white text-center transition-colors cursor-pointer"
                    >
                      Kembali ubah data pendaftaran
                    </button>
                  </div>
                </motion.div>
              )}

              {/* FORGOT PASSWORD */}
              {displayedMode === 'forgot_password' && (
                <motion.form
                  key="forgot_password"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  onSubmit={handleForgotPasswordSubmit}
                  className="space-y-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setViewModeImmediate('login');
                          setErrorMessage('');
                          setResetSuccessMsg('');
                        }}
                        className="p-1.5 rounded-lg hover:bg-slate-900/5 dark:hover:bg-white/10 text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                        title="Kembali"
                        aria-label="Kembali ke halaman masuk"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white">
                        Lupa kata sandi
                      </h2>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1">
                      Masukkan email yang terdaftar. Kami akan kirim tautan untuk membuat kata sandi baru.
                    </p>
                  </div>

                  {resetSuccessMsg ? (
                    <div className="rounded-xl border border-emerald-200/90 dark:border-emerald-500/35 bg-emerald-50/90 dark:bg-emerald-950/35 backdrop-blur-md p-4 space-y-3 animate-glass-panel-in">
                      <div className="flex items-start gap-2.5 text-emerald-800 dark:text-emerald-200 text-xs">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <div className="space-y-0.5">
                          <span className="font-semibold text-emerald-950 dark:text-emerald-100 block">
                            Tautan sudah dikirim
                          </span>
                          <p className="leading-relaxed">{resetSuccessMsg}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setViewModeImmediate('login');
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
                        <label className="block text-xs font-medium text-slate-700 dark:text-zinc-200 mb-1.5">
                          Email terdaftar
                        </label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-zinc-500 transition-colors duration-200 group-focus-within:text-orange-600 dark:group-focus-within:text-orange-400" />
                          <input
                            type="email"
                            required
                            placeholder="nama@email.com"
                            value={forgotEmail}
                            onChange={(e) => setForgotEmail(e.target.value)}
                            className="w-full rounded-xl py-2.5 pl-10 pr-3.5 text-xs text-slate-900 dark:text-white liquid-glass-input focus:outline-none"
                          />
                        </div>
                      </div>

                      <MagneticButton
                        type="submit"
                        strength={0.2}
                        maxOffset={6}
                        disabled={isSendingReset}
                        className="group flex w-full items-center justify-center gap-2 rounded-xl liquid-glass-btn py-2.5 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
                      >
                        {isSendingReset ? (
                          <>
                            <BrandLottieLoader size="xs" variant="white" />
                            <span>Mengirim tautan...</span>
                          </>
                        ) : (
                          <>
                            <span>Kirim tautan reset</span>
                            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                          </>
                        )}
                      </MagneticButton>

                      <button
                        type="button"
                        onClick={() => {
                          setViewModeImmediate('login');
                          setErrorMessage('');
                        }}
                        className="w-full text-center text-xs font-medium text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                      >
                        Kembali ke halaman masuk
                      </button>
                    </>
                  )}
                </motion.form>
              )}

              {/* RESET PASSWORD */}
              {displayedMode === 'reset_password' && (
                <motion.form
                  key="reset_password"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  onSubmit={handleResetPasswordSubmit}
                  className="space-y-4"
                >
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Buat kata sandi baru
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-zinc-400 mt-0.5">
                      Untuk akun <strong className="text-slate-900 dark:text-white">{forgotEmail}</strong>.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="group">
                      <label className="block text-xs font-medium text-slate-700 dark:text-zinc-200 mb-1.5">
                        Kata sandi baru
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-zinc-500 transition-colors duration-200 group-focus-within:text-orange-600 dark:group-focus-within:text-orange-400" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          placeholder="Buat kata sandi baru"
                          value={newResetPassword}
                          onChange={(e) => setNewResetPassword(e.target.value)}
                          onKeyUp={handlePasswordKeyEvent}
                          onKeyDown={handlePasswordKeyEvent}
                          className="w-full rounded-xl py-2.5 pl-10 pr-10 text-xs text-slate-900 dark:text-white liquid-glass-input focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-900/5 dark:hover:bg-white/10 transition-all duration-150 cursor-pointer"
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
                      <label className="block text-xs font-medium text-slate-700 dark:text-zinc-200 mb-1.5">
                        Ulangi kata sandi baru
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-zinc-500 transition-colors duration-200 group-focus-within:text-orange-600 dark:group-focus-within:text-orange-400" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={4}
                          placeholder="Ketik ulang kata sandi baru"
                          value={confirmResetPassword}
                          onChange={(e) => setConfirmResetPassword(e.target.value)}
                          className="w-full rounded-xl py-2.5 pl-10 pr-3.5 text-xs text-slate-900 dark:text-white liquid-glass-input focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <MagneticButton
                    type="submit"
                    strength={0.2}
                    maxOffset={6}
                    disabled={isSubmittingResetPass}
                    className="group flex w-full items-center justify-center gap-2 rounded-xl liquid-glass-btn py-2.5 text-xs font-semibold text-white disabled:opacity-60 cursor-pointer"
                  >
                    {isSubmittingResetPass ? (
                      <>
                        <BrandLottieLoader size="xs" variant="white" />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      <>
                        <span>Simpan &amp; Masuk</span>
                        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                      </>
                    )}
                  </MagneticButton>

                  <button
                    type="button"
                    onClick={() => {
                      setViewModeImmediate('login');
                      setErrorMessage('');
                    }}
                    className="w-full text-center text-xs font-medium text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    Kembali ke halaman masuk
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
              </div>
            </motion.div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[11px] text-slate-500/90 dark:text-zinc-400/90">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>DelPOS v1.2 &middot; &copy; {new Date().getFullYear()} DelPOS</span>
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-zinc-700">&bull;</span>
          <button
            id="replay-character-anim-btn"
            type="button"
            disabled={characterPhase !== 'idle'}
            onClick={() => setReplayKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:text-zinc-300 bg-white/55 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.08] hover:text-orange-700 dark:hover:text-orange-400 hover:bg-white/90 dark:hover:bg-white/[0.08] transition-all disabled:opacity-45 disabled:cursor-default cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Putar ulang animasi</span>
          </button>
        </div>
      </div>
    </div>
  );
};
