import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  CheckCircle2,
  QrCode,
  AlertCircle,
  Maximize2,
  Settings,
} from 'lucide-react';
import { StoreQrisConfig } from '../../types';

interface QrisZoomModalProps {
  isOpen: boolean;
  onClose: () => void;
  qrisConfig?: StoreQrisConfig;
  storeName: string;
  amount?: number;
  formatCurrency?: (val: number) => string;
  customerName?: string;
  onConfirmPaid?: () => void;
  confirmLabel?: string;
  onOpenSettings?: () => void;
  isProcessing?: boolean;
}

export const QrisZoomModal: React.FC<QrisZoomModalProps> = ({
  isOpen,
  onClose,
  qrisConfig,
  storeName,
  amount,
  formatCurrency,
  customerName,
  onConfirmPaid,
  confirmLabel,
  onOpenSettings,
  isProcessing = false,
}) => {
  const [zoomScale, setZoomScale] = useState(1);

  useEffect(() => {
    if (isOpen) {
      setZoomScale(1);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isProcessing) {
        onClose();
      } else if (e.key === '+' || e.key === '=') {
        setZoomScale((prev) => Math.min(2, Number((prev + 0.25).toFixed(2))));
      } else if (e.key === '-') {
        setZoomScale((prev) => Math.max(0.75, Number((prev - 0.25).toFixed(2))));
      } else if (e.key === '0') {
        setZoomScale(1);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, isProcessing, onClose]);

  const merchantTitle = qrisConfig?.merchantName?.trim() || storeName || 'QRIS Pembayaran';
  const hasImage = Boolean(qrisConfig?.imageUrl);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          onClick={() => {
            if (!isProcessing) onClose();
          }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/78 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Tampilan Zoom Out QRIS Pembayaran"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.84, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28, mass: 0.85 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[460px] rounded-3xl bg-white dark:bg-[#17191F] border border-slate-200 dark:border-white/[0.12] shadow-[0_36px_90px_-20px_rgba(0,0,0,0.65)] overflow-hidden my-auto"
          >
            {/* Top Orange Accent Header */}
            <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3.5 border-b border-slate-100 dark:border-white/[0.08] bg-gradient-to-br from-orange-50/85 via-white to-white dark:from-orange-500/10 dark:via-[#17191F] dark:to-[#17191F]">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-orange-600 text-white shrink-0 shadow-xs">
                    <QrCode className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                      {merchantTitle}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-300 truncate">
                      {qrisConfig?.issuerName?.trim() || 'Scan QRIS dari aplikasi e-wallet atau mobile banking'}
                      {qrisConfig?.nmid?.trim() ? ` · NMID ${qrisConfig.nmid.trim()}` : ''}
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                disabled={isProcessing}
                aria-label="Tutup tampilan QRIS"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-300 dark:hover:bg-white/[0.1] dark:hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Amount Banner (when opened during transaction) */}
            {amount !== undefined && formatCurrency && (
              <div className="mx-5 mt-4 flex items-center justify-between gap-3 rounded-2xl bg-orange-50 dark:bg-orange-500/12 border border-orange-200/80 dark:border-orange-400/25 px-4 py-3">
                <div className="min-w-0">
                  <span className="block text-[11px] font-medium text-orange-800 dark:text-orange-200">
                    Total yang harus dibayar
                  </span>
                  {customerName && (
                    <span className="block text-[11px] text-slate-600 dark:text-zinc-300 truncate">
                      {customerName}
                    </span>
                  )}
                </div>
                <span className="text-xl sm:text-2xl font-bold text-orange-700 dark:text-orange-300 tracking-tight tabular-nums shrink-0">
                  {formatCurrency(amount)}
                </span>
              </div>
            )}

            {/* QRIS Image Display Stage (pure white frame for maximum scanner contrast) */}
            <div className="p-5">
              {hasImage ? (
                <div className="space-y-3">
                  <div className="relative rounded-2xl bg-white border-2 border-slate-200 dark:border-white/20 p-3 sm:p-4 shadow-inner overflow-auto max-h-[54vh] flex items-center justify-center">
                    <div
                      className="origin-center transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] flex items-center justify-center"
                      style={{
                        transform: `scale(${zoomScale})`,
                      }}
                    >
                      <img
                        src={qrisConfig?.imageUrl}
                        alt={`QRIS ${merchantTitle}`}
                        className="w-full max-w-[330px] max-h-[46vh] object-contain rounded-lg select-none bg-white"
                      />
                    </div>
                  </div>

                  {/* Zoom Controls */}
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-white/[0.05] border border-slate-200/80 dark:border-white/[0.08] px-3 py-2">
                    <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                      <Maximize2 className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />
                      <span>Ukuran tampil</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setZoomScale((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
                        disabled={zoomScale <= 0.75}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 dark:border-white/[0.12] bg-white dark:bg-white/[0.06] text-slate-700 dark:text-slate-100 hover:bg-orange-50 dark:hover:bg-white/[0.12] disabled:opacity-40 cursor-pointer"
                        title="Perkecil"
                      >
                        <ZoomOut className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-12 text-center text-xs font-semibold tabular-nums text-slate-800 dark:text-slate-100">
                        {Math.round(zoomScale * 100)}%
                      </span>
                      <button
                        type="button"
                        onClick={() => setZoomScale((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
                        disabled={zoomScale >= 2}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 dark:border-white/[0.12] bg-white dark:bg-white/[0.06] text-slate-700 dark:text-slate-100 hover:bg-orange-50 dark:hover:bg-white/[0.12] disabled:opacity-40 cursor-pointer"
                        title="Perbesar"
                      >
                        <ZoomIn className="h-3.5 w-3.5" />
                      </button>
                      {zoomScale !== 1 && (
                        <button
                          type="button"
                          onClick={() => setZoomScale(1)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:text-orange-700 dark:text-zinc-300 dark:hover:text-orange-300 cursor-pointer"
                          title="Reset ukuran (0)"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {qrisConfig?.instructions?.trim() && (
                    <p className="text-center text-xs text-slate-600 dark:text-zinc-300 leading-relaxed px-2">
                      {qrisConfig.instructions.trim()}
                    </p>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-orange-300 dark:border-orange-400/35 bg-orange-50/50 dark:bg-orange-500/8 p-7 text-center space-y-3">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 dark:bg-orange-500/20 text-orange-700 dark:text-orange-300">
                    <AlertCircle className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Gambar QRIS belum diunggah
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-zinc-300 max-w-xs mx-auto leading-relaxed">
                      Unggah foto kode QRIS resmi toko Anda di halaman Pengaturan agar dapat langsung ditampilkan besar saat pelanggan membayar.
                    </p>
                  </div>
                  {onOpenSettings && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSettings();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                    >
                      <Settings className="h-3.5 w-3.5" />
                      <span>Atur QRIS di Pengaturan</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center gap-2 px-5 pb-5 pt-2 border-t border-slate-100 dark:border-white/[0.08]">
              <button
                type="button"
                onClick={onClose}
                disabled={isProcessing}
                className="flex-1 rounded-xl border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-white/[0.06] py-2.5 px-4 text-xs font-semibold text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.1] transition-colors cursor-pointer disabled:opacity-50"
              >
                {onConfirmPaid ? 'Kembali' : 'Tutup'}
              </button>
              {onConfirmPaid && hasImage && (
                <button
                  type="button"
                  onClick={onConfirmPaid}
                  disabled={isProcessing}
                  className="flex-[1.5] inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 py-2.5 px-4 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>
                    {isProcessing
                      ? 'Memproses...'
                      : confirmLabel || 'Pembayaran diterima'}
                  </span>
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
