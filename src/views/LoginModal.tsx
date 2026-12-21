import React, { useState, useRef } from 'react';
import { UserCheck, ShieldCheck, ArrowRight, Lock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DelPOSLogo } from '../components/brand/DelPOSLogo';

export const LoginModal: React.FC = () => {
  const { storeProfile, setCurrentTab, setCashierName, cashierName, showToast } = useApp();

  const cashierProfiles = [
    {
      name: 'Siti Aisyah',
      role: 'Kasir shift pagi',
      avatar:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCoLtV3Bv2OBXPlq_WrGjzOKb2hx7Pr3DOTjypa8dkEKduOjjWvN91FeXpeuVJDGRacnpFhqLouF2glsjyg154-ONwKg9-AXq2ylnHCQIAwb0pQ9662t3tt1reJkfrz46PuKvm9rTpygmqRrJUs0iC2FvO13DZ8nlMx-0eSm-8yba6zLFIndlcCVnmVfynCOWQHJRodfFxaOXcZ1AmWZ9mFAugAFABkMmuQ6rlyglKy280HkFHaQKc',
    },
    {
      name: 'Budi Santoso',
      role: 'Pemilik toko',
      avatar:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBJ_UeVtMqix0sJCZHs2TtKM5-d72Pea84EAktZj50a8963OhMvLReqs1NHQ5_GHU31yQIOvnrJgSfVJ_GeiKlPatJEFijCOybVvFFiMGK5NOxgk9QrAVW_iXOt0iW_JoPaZYQPCnyP7yXiRGmSsKfKm7wGSICkKlm5wlq8E4GuzgUAsgAUa1swPQ-m8CDYgnJ9jjXFUt_9CTSEQH_yEVGaOFNO6eA39ylX7lz2CTC7oAh5YPsc0Mc',
    },
    {
      name: 'Andi Pratama',
      role: 'Kasir shift sore',
      avatar:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuC7B9KMRoYvNAmqNyV5w06IdeHLX2otFiqPJA8kZ3Goi212mrGTweb6BNH2e6e8Yb9MlgT8nzNzC-HWRvuUa2TOoyX4hVm44IyZcPbAocXR8y4C-lEK9s3rKLhxMg4b4pPpy_wMjMwxgNzG7yEfQlAU3aD4JIYfRfZRo6O6gWdkAwwkUTsSVqMbOO55lJ8DXxxWawcQlVMywxpMFfKkjQbZxcsAoEGnPnZvyDbWgRciVO1BOs7MuyU',
    },
  ];

  const [selectedUser, setSelectedUser] = useState(cashierName);
  const [pinCode, setPinCode] = useState('');
  const cardRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    const glow = glowRef.current;
    if (!card || !glow) return;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    glow.style.background = `radial-gradient(340px circle at ${x}px ${y}px, rgba(249, 115, 22, 0.14), rgba(251, 146, 60, 0.08) 40%, transparent 72%)`;
    glow.style.opacity = '1';
  };

  const handleMouseLeave = () => {
    if (glowRef.current) glowRef.current.style.opacity = '0';
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setCashierName(selectedUser);
    showToast(`Selamat bertugas, ${selectedUser}.`, 'success');
    setCurrentTab('dashboard');
  };

  const handleGoogleLogin = () => {
    setCashierName('Budi Santoso');
    showToast('Berhasil masuk dengan akun Google.', 'success');
    setCurrentTab('dashboard');
  };

  return (
    <div
      id="login-view"
      className="relative flex min-h-[82vh] items-center justify-center p-4 liquid-canvas rounded-2xl overflow-hidden"
    >
      {/* Ambient Liquid Orbs */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="animate-liquid-orb-a absolute -top-20 -left-16 h-72 w-72 rounded-full blur-3xl opacity-65"
          style={{
            background: 'radial-gradient(circle, rgba(249,115,22,0.32) 0%, transparent 72%)',
          }}
        />
        <div
          className="animate-liquid-orb-b absolute -bottom-24 -right-16 h-80 w-80 rounded-full blur-3xl opacity-65"
          style={{
            background: 'radial-gradient(circle, rgba(253,186,116,0.36) 0%, transparent 72%)',
          }}
        />
      </div>

      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="relative z-10 w-full max-w-md rounded-2xl liquid-glass-surface p-6 sm:p-8 space-y-5 overflow-hidden animate-glass-panel-in"
      >
        <div
          ref={glowRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300"
        />

        <div className="relative text-center space-y-1.5 flex flex-col items-center">
          <DelPOSLogo variant="full" size="lg" showPoweredBy={true} />
          <p className="text-xs text-slate-600 mt-1">
            Pilih kasir yang bertugas di {storeProfile.branch || storeProfile.name}.
          </p>
        </div>

        <button
          type="button"
          onClick={handleGoogleLogin}
          className="relative flex w-full items-center justify-center gap-2.5 rounded-xl liquid-glass-input py-2.5 text-xs font-medium text-slate-800 hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer"
        >
          <img
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuBTghKMA5mtlcJ7W76Of67ziEkujDvDv4RkgK5VuT_CsbvsLEKOKrBT17jv_yptB6pCVlBG7hPRJVqJ3r1pWL9mNQQNJghue2oDDqIXLV_J7TvONws78FLpSB8GY_TzUtFwI6TX28miJgaMiJlpwNFCY2RGQcBo3D7Buyn1dpvOTmfn9L4wY-reRlXm4UAZHxHW2pFx1K_67DTntlk6vkNCAPBNSDPJhSqXz2L3en67LcTvcpspz10"
            alt="Google"
            className="h-4 w-4 object-contain"
            referrerPolicy="no-referrer"
          />
          <span>Masuk dengan Google</span>
        </button>

        <div className="relative flex items-center justify-center">
          <div className="w-full border-t border-slate-900/[0.08]" />
          <span className="absolute px-3 text-[11px] text-slate-500 bg-white/75 backdrop-blur-sm rounded-full">
            atau pilih kasir
          </span>
        </div>

        <form onSubmit={handleLogin} className="relative space-y-4">
          <div className="space-y-2">
            {cashierProfiles.map((c) => {
              const isSelected = selectedUser === c.name;
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedUser(c.name)}
                  className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer ${
                    isSelected
                      ? 'border-orange-500/70 bg-white/90 shadow-[0_8px_20px_-10px_rgba(234,88,12,0.34)] -translate-y-0.5'
                      : 'border-white/80 bg-white/55 hover:bg-white/80 hover:-translate-y-0.5'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={c.avatar}
                      alt={c.name}
                      className={`h-9 w-9 rounded-full object-cover border transition-transform duration-200 ${
                        isSelected ? 'border-orange-400 scale-105' : 'border-white'
                      }`}
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <h4 className="text-xs font-semibold text-slate-900">{c.name}</h4>
                      <p className="text-[11px] text-slate-500">{c.role}</p>
                    </div>
                  </div>
                  <div
                    className={`h-5 w-5 rounded-full border flex items-center justify-center transition-all duration-200 ${
                      isSelected
                        ? 'border-orange-700 bg-orange-700 text-white scale-105'
                        : 'border-slate-300 bg-white/80'
                    }`}
                  >
                    {isSelected && <UserCheck className="h-3 w-3 animate-otp-pop" />}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="group">
            <label className="block text-xs font-medium text-slate-700 mb-1">PIN kasir</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 transition-colors duration-200 group-focus-within:text-orange-700" />
              <input
                type="password"
                maxLength={6}
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                placeholder="Masukkan PIN 4–6 angka"
                className="w-full rounded-xl py-2.5 pl-9 pr-3 text-xs font-mono text-slate-900 liquid-glass-input focus:outline-none"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="group flex w-full items-center justify-center gap-2 rounded-xl liquid-glass-btn py-2.5 text-xs font-semibold text-white cursor-pointer"
          >
            <span>Mulai Shift</span>
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
        </form>

        <div className="relative flex items-center justify-center gap-1.5 text-[11px] text-slate-600">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          <span>Sesi kasir tersimpan otomatis</span>
        </div>
      </div>
    </div>
  );
};
