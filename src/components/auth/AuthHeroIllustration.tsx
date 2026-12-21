import React, { useRef, useState } from 'react';
import { Receipt, BarChart3, ShieldCheck } from 'lucide-react';
import { HeroLiveChartBadge, HeroLiveReceiptBadge } from '../brand/AnimatedIllustrations';

const HIGHLIGHTS = [
  {
    id: 'pos',
    title: 'Kasir cepat',
    short: 'Cetak struk thermal langsung.',
    detail: 'Catat transaksi tunai, transfer, atau debit dalam hitungan detik lengkap dengan cetak struk Bluetooth.',
    icon: Receipt,
  },
  {
    id: 'report',
    title: 'Laporan rapi',
    short: 'Laba rugi terhitung otomatis.',
    detail: 'Pantau omzet harian, arus kas, dan ringkasan laba rugi bulanan tanpa repot rekap manual.',
    icon: BarChart3,
  },
  {
    id: 'backup',
    title: 'Data aman',
    short: 'Cadangkan rutin ke Drive.',
    detail: 'Simpan cadangan transaksi ke Google Drive atau Spreadsheet agar riwayat toko selalu terlindungi.',
    icon: ShieldCheck,
  },
] as const;

export const AuthHeroIllustration: React.FC = () => {
  const [activeId, setActiveId] = useState<(typeof HIGHLIGHTS)[number]['id']>('pos');
  const frameRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);

  const activeHighlight = HIGHLIGHTS.find((item) => item.id === activeId) || HIGHLIGHTS[0];
  const activeIndex = HIGHLIGHTS.findIndex((item) => item.id === activeId);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = frameRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotateX = (0.5 - py) * 7;
    const rotateY = (px - 0.5) * 9;
    el.style.transform = `perspective(960px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.015, 1.015, 1)`;
    if (sheenRef.current) {
      sheenRef.current.style.opacity = '1';
      sheenRef.current.style.background = `radial-gradient(360px circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(255,255,255,0.48), transparent 62%)`;
    }
  };

  const handleMouseLeave = () => {
    if (frameRef.current) {
      frameRef.current.style.transform = 'perspective(960px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    }
    if (sheenRef.current) {
      sheenRef.current.style.opacity = '0';
    }
  };

  return (
    <div className="w-full max-w-md mx-auto space-y-6 select-none animate-glass-panel-in">
      <div className="space-y-3">
        <h1 className="text-3xl xl:text-[2.15rem] font-bold tracking-tight text-slate-900 leading-[1.16]">
          Kelola kasir dan keuangan usaha dalam satu tempat.
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Catat penjualan harian, pantau stok barang, terima pesanan dari meja, dan baca laporan
          laba rugi bulanan dengan lebih tenang.
        </p>
      </div>

      {/* Interactive 3D-Tilt Liquid Glass Showcase Frame */}
      <div
        ref={frameRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="relative rounded-2xl p-2.5 liquid-glass-surface transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
      >
        <div className="relative rounded-xl overflow-hidden bg-white/80">
          <img
            src="/delpos_vector_clean.jpg"
            alt="Kasir dan pembukuan usaha DelPOS"
            referrerPolicy="no-referrer"
            onError={(e) => {
              const target = e.currentTarget;
              if (target.src.indexOf('delpos_login_hero.jpg') === -1) {
                target.src = '/delpos_login_hero.jpg';
              }
            }}
            className="w-full aspect-4/3 object-cover object-center transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
          />
          <div
            ref={sheenRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300"
          />
          <HeroLiveReceiptBadge />
          <HeroLiveChartBadge />
        </div>
      </div>

      {/* Interactive Feature Tabs with Sliding Glass Pill */}
      <div className="space-y-3">
        <div className="relative grid grid-cols-3 p-1 rounded-xl liquid-glass-subtle">
          <div
            aria-hidden="true"
            className="absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-lg bg-white/95 border border-white shadow-[0_4px_12px_-4px_rgba(15,23,42,0.12)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{ transform: `translateX(${activeIndex * 100}%)` }}
          />
          {HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                className={`relative z-10 flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                  isActive ? 'text-indigo-800 font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${isActive ? 'scale-110 text-indigo-700' : ''}`} />
                <span className="truncate">{item.title}</span>
              </button>
            );
          })}
        </div>

        <div
          key={activeHighlight.id}
          className="px-4 py-3 rounded-xl liquid-glass-subtle animate-glass-panel-in"
        >
          <p className="text-xs font-semibold text-slate-900">{activeHighlight.short}</p>
          <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">{activeHighlight.detail}</p>
        </div>
      </div>
    </div>
  );
};
