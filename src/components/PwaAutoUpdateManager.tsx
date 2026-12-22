import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RefreshCw, Sparkles, X } from 'lucide-react';
import {
  applyPwaUpdateNow,
  initPwaAutoUpdate,
  resetPwaUpdateDismissal,
  type AppVersionInfo,
} from '../utils/pwaAutoUpdate';

const AUTO_RELOAD_SECONDS = 3;

export const PwaAutoUpdateManager: React.FC = () => {
  const [updateInfo, setUpdateInfo] = useState<AppVersionInfo | null>(null);
  const [countdown, setCountdown] = useState(AUTO_RELOAD_SECONDS);
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    const cleanup = initPwaAutoUpdate({
      onUpdateAvailable: (info) => {
        setUpdateInfo(info);
        setCountdown(AUTO_RELOAD_SECONDS);
        setIsApplying(false);
      },
    });
    return cleanup;
  }, []);

  useEffect(() => {
    if (!updateInfo || isApplying) return;

    if (countdown <= 0) {
      setIsApplying(true);
      void applyPwaUpdateNow(updateInfo.buildId);
      return;
    }

    const timer = window.setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [updateInfo, countdown, isApplying]);

  const handleApplyNow = () => {
    if (!updateInfo || isApplying) return;
    setIsApplying(true);
    void applyPwaUpdateNow(updateInfo.buildId);
  };

  const handleDismiss = () => {
    setUpdateInfo(null);
    setIsApplying(false);
    resetPwaUpdateDismissal();
  };

  return (
    <AnimatePresence>
      {updateInfo && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.97 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-24 lg:bottom-5 right-4 left-4 sm:left-auto sm:w-[360px] z-[70] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_16px_40px_rgba(15,23,42,0.12)] dark:border-white/[0.12] dark:bg-[#16171C] dark:shadow-[0_16px_40px_rgba(0,0,0,0.45)]"
        >
          <div className="p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white dark:bg-orange-500">
                {isApplying ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {isApplying ? 'Memperbarui aplikasi...' : 'Versi baru tersedia'}
                  </p>
                  {!isApplying && (
                    <button
                      type="button"
                      onClick={handleDismiss}
                      aria-label="Tunda pembaruan"
                      className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.08] dark:hover:text-white cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {isApplying
                    ? 'Menerapkan pembaruan terbaru. Data toko Anda tetap aman.'
                    : `Memperbarui otomatis dalam ${countdown} detik agar semua fitur terbaru aktif.`}
                </p>

                {!isApplying && (
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleApplyNow}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-orange-600 dark:bg-orange-500 dark:hover:bg-orange-400 cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Perbarui sekarang</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDismiss}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-slate-300 dark:hover:bg-white/[0.08] cursor-pointer"
                    >
                      Nanti
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {!isApplying && (
            <div className="h-1 w-full bg-slate-100 dark:bg-white/[0.08] overflow-hidden">
              <motion.div
                key={updateInfo.buildId}
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: AUTO_RELOAD_SECONDS, ease: 'linear' }}
                className="h-full w-full origin-left bg-slate-900 dark:bg-orange-500"
              />
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
