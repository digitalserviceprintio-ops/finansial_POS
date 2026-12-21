import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  Clock,
  ArrowRight,
  X,
  Sparkles,
  Phone,
  ShieldAlert,
  Key,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LicenseManager } from '../utils/licenseManager';
import { LicenseTier } from '../types';

export const LicenseExpirationAlert: React.FC = () => {
  const { currentLicense, setCurrentTab, formatCurrency, activateLicenseKey } = useApp();
  const [isDismissed, setIsDismissed] = useState(false);
  const [tierPricing, setTierPricing] = useState(() => LicenseManager.getTierPricing());
  const [isActivatingLifetime, setIsActivatingLifetime] = useState(false);

  const handleQuickActivateLifetime = () => {
    setIsActivatingLifetime(true);
    setTimeout(() => {
      activateLicenseKey(LicenseManager.getUniversalLifetimeKey());
      setIsActivatingLifetime(false);
    }, 400);
  };

  // Automatically listen to and synchronize pricing configured in Super Admin dashboard
  useEffect(() => {
    const syncPricing = () => {
      setTierPricing(LicenseManager.getTierPricing());
    };
    syncPricing();
    window.addEventListener('storage', syncPricing);
    return () => window.removeEventListener('storage', syncPricing);
  }, []);

  if (!currentLicense) return null;

  const now = Date.now();
  const isLifetime = currentLicense.expiresAt === null;

  // Don't show alert for lifetime licenses if active
  if (isLifetime && currentLicense.status === 'ACTIVE') {
    return null;
  }

  const isExpired =
    currentLicense.status === 'EXPIRED' ||
    (currentLicense.expiresAt !== null && now > currentLicense.expiresAt);

  const daysLeft = currentLicense.expiresAt
    ? Math.max(0, Math.ceil((currentLicense.expiresAt - now) / (1000 * 60 * 60 * 24)))
    : null;

  const isTrial = currentLicense.tier === 'TRIAL';

  /**
   * REVISI SESUAI INSTRUKSI PENGGUNA:
   * "revisi peringatan notifikasi lisensi tampilkan H-1 masa trial expired
   * ( notif menampilkan harga lisensi yang sudah terintegrasi dengan produk lisensi yang di atur di akun dashboard super admin"
   *
   * Untuk lisensi TRIAL:
   * - Hanya tampil pada H-1 (daysLeft <= 1 atau 1 hari lagi jatuh tempo) dan saat EXPIRED (isExpired).
   * - Selama masa trial normal (> 1 hari tersisa), peringatan tidak ditampilkan agar pengguna leluasa mencoba.
   *
   * Untuk lisensi Berbayar (STARTER / PRO):
   * - Tampil saat expired atau H-7 sebelum jatuh tempo.
   */
  const isExpiringSoon = isTrial
    ? !isExpired && daysLeft !== null && daysLeft <= 1
    : !isExpired && daysLeft !== null && daysLeft <= 7;

  if (!isExpired && !isExpiringSoon) {
    return null;
  }

  // If user dismissed a non-critical alert for this browser session
  if (isDismissed && !isExpired) {
    return null;
  }

  const formattedExpiry = currentLicense.expiresAt
    ? new Date(currentLicense.expiresAt).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '';

  // Produk Lisensi resmi yang terintegrasi langsung dari Katalog Super Admin
  const licenseProducts: Array<{
    tier: LicenseTier;
    name: string;
    period: string;
    price: number;
    cashiers: string;
    products: string;
    highlight?: boolean;
    badge: string;
  }> = [
    {
      tier: 'STARTER',
      name: 'Starter',
      period: '6 Bulan',
      price: tierPricing.STARTER,
      cashiers: 'Maks. 2 Kasir',
      products: '1.000 Produk',
      badge: 'Ekonomis',
    },
    {
      tier: 'PRO',
      name: 'Pro',
      period: '1 Tahun',
      price: tierPricing.PRO,
      cashiers: 'Maks. 10 Kasir',
      products: '10.000 Produk',
      highlight: true,
      badge: 'Rekomendasi',
    },
    {
      tier: 'ENTERPRISE',
      name: 'Enterprise',
      period: 'Seumur Hidup',
      price: tierPricing.ENTERPRISE,
      cashiers: 'Unlimited Kasir',
      products: 'Unlimited Produk',
      badge: 'Lifetime',
    },
  ];

  // Helper untuk membuat link WhatsApp pemesanan paket lisensi
  const getOrderWaLink = (pkgName: string, pkgPrice: number) => {
    const text =
      `Halo Tim Super Admin DelPOS,\n\n` +
      `Saya ingin memperpanjang/mengaktifkan lisensi toko ke *Paket ${pkgName}* seharga *${formatCurrency(pkgPrice)}*.\n\n` +
      `Informasi Toko:\n` +
      `- Nama Usaha: ${currentLicense.businessName || 'Toko UMKM'}\n` +
      `- Status: ${isExpired ? 'Masa Trial Telah Habis' : 'Masa Trial H-1 (Berakhir Besok)'}\n\n` +
      `Mohon dibantu nomor rekening pembayaran dan penerbitan lisensi resmi. Terima kasih.`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  };

  // 1. TAMPILAN KRITIS: JIKA TRIAL / LISENSI SUDAH EXPIRED
  if (isExpired) {
    return (
      <div className="mb-4 w-full rounded-xl bg-rose-50 p-4 sm:p-5 text-slate-900 border border-rose-200">
        <div className="flex flex-col gap-4">
          {/* Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-rose-200/70">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-700">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm font-semibold text-rose-900">
                    {isTrial ? 'Masa uji coba telah berakhir' : 'Masa berlaku lisensi telah berakhir'}
                  </h4>
                  <span className="text-xs font-medium text-rose-700">
                    · {isTrial ? 'Trial berakhir' : `${currentLicense.tier} berakhir`}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-rose-800 leading-relaxed">
                  Berakhir pada <strong className="font-semibold">{formattedExpiry || 'hari ini'}</strong>. Pilih paket lisensi di bawah ini untuk mengaktifkan kembali seluruh fitur kasir.
                </p>
              </div>
            </div>

            <button
              onClick={() => setCurrentTab('settings')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-800 transition-colors self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Key className="h-3.5 w-3.5" />
              <span>Masukkan Serial</span>
            </button>
          </div>

          {/* Universal Lifetime Quick Activation Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg bg-white border border-rose-200">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900">
                Aktivasi Lisensi Seumur Hidup (Enterprise)
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Aktifkan lisensi permanen tanpa batas waktu untuk toko Anda.
              </p>
            </div>
            <button
              onClick={handleQuickActivateLifetime}
              disabled={isActivatingLifetime}
              className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {isActivatingLifetime ? 'Mengaktifkan...' : 'Aktivasi Lifetime'}
            </button>
          </div>

          {/* Integrated License Products Pricing Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {licenseProducts.map((pkg) => (
              <div
                key={pkg.tier}
                className={`rounded-lg p-3.5 bg-white border ${
                  pkg.highlight ? 'border-orange-300' : 'border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h5 className="text-xs font-semibold text-slate-900">
                    Paket {pkg.name}
                  </h5>
                  <span className={`text-[11px] font-medium ${pkg.highlight ? 'text-orange-700' : 'text-slate-500'}`}>
                    {pkg.highlight ? `${pkg.badge} · ${pkg.period}` : pkg.period}
                  </span>
                </div>

                <div className="my-2">
                  <span className="text-lg font-bold font-mono tabular-nums text-slate-900">
                    {formatCurrency(pkg.price)}
                  </span>
                </div>

                <p className="text-[11px] text-slate-500 leading-snug mb-3">
                  {pkg.cashiers} · {pkg.products}
                </p>

                <a
                  href={getOrderWaLink(pkg.name, pkg.price)}
                  target="_blank"
                  rel="noreferrer"
                  className={`w-full py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                    pkg.highlight
                      ? 'bg-orange-700 hover:bg-orange-800 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>Pesan {pkg.name}</span>
                  <ExternalLink className="h-3 w-3 opacity-70" />
                </a>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 2. TAMPILAN PERINGATAN H-1 MASA TRIAL EXPIRED
  return (
    <div className="mb-4 w-full rounded-xl bg-amber-50 p-4 sm:p-5 text-slate-900 border border-amber-200">
      <div className="flex flex-col gap-3.5">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-amber-200/70">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm font-semibold text-amber-950">
                  {isTrial ? 'Masa trial berakhir besok' : `Lisensi tersisa ${daysLeft} hari lagi`}
                </h4>
                <span className="text-xs font-medium text-amber-800">
                  · {isTrial ? 'H-1 trial' : currentLicense.tier}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-amber-900 leading-relaxed">
                Jatuh tempo pada <strong className="font-semibold">{formattedExpiry}</strong>. Pilih paket lisensi di bawah ini agar operasional kasir tetap aktif.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <button
              onClick={() => setCurrentTab('settings')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Key className="h-3.5 w-3.5" />
              <span>Aktivasi Serial</span>
            </button>

            <button
              onClick={() => setIsDismissed(true)}
              className="rounded-lg p-2 text-amber-800 hover:bg-amber-100 transition-colors cursor-pointer"
              title="Tutup peringatan sesi ini"
              aria-label="Tutup peringatan"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Universal Lifetime Quick Activation Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg bg-white border border-amber-200">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900">
              Aktivasi Lisensi Seumur Hidup (Enterprise)
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Aktifkan lisensi permanen tanpa batasan waktu.
            </p>
          </div>
          <button
            onClick={handleQuickActivateLifetime}
            disabled={isActivatingLifetime}
            className="px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            {isActivatingLifetime ? 'Mengaktifkan...' : 'Aktivasi Lifetime'}
          </button>
        </div>

        {/* Integrated License Products Pricing Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {licenseProducts.map((pkg) => (
            <div
              key={pkg.tier}
              className={`rounded-lg p-3.5 bg-white border ${
                pkg.highlight ? 'border-orange-300' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h5 className="text-xs font-semibold text-slate-900">
                  Paket {pkg.name}
                </h5>
                <span className={`text-[11px] font-medium ${pkg.highlight ? 'text-orange-700' : 'text-slate-500'}`}>
                  {pkg.highlight ? `${pkg.badge} · ${pkg.period}` : pkg.period}
                </span>
              </div>

              <div className="my-2">
                <span className="text-lg font-bold font-mono tabular-nums text-slate-900">
                  {formatCurrency(pkg.price)}
                </span>
              </div>

              <p className="text-[11px] text-slate-500 leading-snug mb-3">
                {pkg.cashiers} · {pkg.products}
              </p>

              <a
                href={getOrderWaLink(pkg.name, pkg.price)}
                target="_blank"
                rel="noreferrer"
                className={`w-full py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  pkg.highlight
                    ? 'bg-orange-700 hover:bg-orange-800 text-white'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
              >
                <Phone className="h-3.5 w-3.5" />
                <span>Pesan {pkg.name}</span>
                <ExternalLink className="h-3 w-3 opacity-70" />
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
