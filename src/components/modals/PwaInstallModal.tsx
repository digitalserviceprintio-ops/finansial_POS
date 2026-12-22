import React, { useState } from 'react';
import {
  X,
  Smartphone,
  Download,
  CheckCircle2,
  Share2,
  PlusSquare,
  ShieldCheck,
  WifiOff,
  Bell,
  RefreshCw,
} from 'lucide-react';
import { usePWAInstall } from '../../utils/usePWAInstall';
import { requestNativeNotificationPermission, soundManager } from '../../utils/soundAlert';
import { APP_CONFIG } from '../../utils/appConfig';

interface PwaInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PwaInstallModal: React.FC<PwaInstallModalProps> = ({ isOpen, onClose }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [activeTab, setActiveTab] = useState<'android' | 'ios' | 'desktop'>('android');
  const [notificationEnabled, setNotificationEnabled] = useState(false);

  if (!isOpen) return null;

  const handleInstallClick = async () => {
    soundManager.playPopSound();
    if (isInstallable) {
      const res = await install();
      if (res) {
        onClose();
      }
    } else if (isAndroid) {
      setActiveTab('android');
    } else if (isIOS) {
      setActiveTab('ios');
    } else {
      setActiveTab('desktop');
    }
  };

  const handleEnableNotification = async () => {
    const granted = await requestNativeNotificationPermission();
    if (granted) {
      setNotificationEnabled(true);
      soundManager.playSuccessChime();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 overflow-y-auto">
      <div className="flex w-full max-w-2xl flex-col rounded-xl border border-slate-200 bg-white overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-50 p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-900">
              <Smartphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-slate-900">
                Pasang {APP_CONFIG.brand} di perangkat
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Tambahkan ke layar utama HP, tablet, atau komputer agar terbuka penuh tanpa bilah browser.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 overflow-y-auto max-h-[70vh]">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Pasang langsung</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Lebih cepat dibuka dan hemat kuota saat dipakai harian.
                </p>
              </div>

              {isInstalled ? (
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 shrink-0">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Sudah terpasang</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-orange-600 whitespace-nowrap cursor-pointer shrink-0"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Pasang sekarang</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-slate-200 text-[11px] text-slate-700">
              <div className="flex items-center gap-2">
                <WifiOff className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                <span>Tetap cepat saat sinyal lemah</span>
              </div>
              <div className="flex items-center gap-2">
                <RefreshCw className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                <span>Pembaruan otomatis di semua perangkat</span>
              </div>
              <div className="flex items-center gap-2">
                <Bell className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                <span>Notifikasi pesanan baru</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                <span>Data tersimpan aman &amp; terpisah</span>
              </div>
            </div>
          </div>

          {/* Manual Guide Tabs */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-700">
              Langkah pemasangan manual
            </h4>

            <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActiveTab('android')}
                className={`flex-1 rounded-md py-1.5 cursor-pointer ${
                  activeTab === 'android'
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900 border border-transparent'
                }`}
              >
                Android
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ios')}
                className={`flex-1 rounded-md py-1.5 cursor-pointer ${
                  activeTab === 'ios'
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900 border border-transparent'
                }`}
              >
                iPhone / iPad
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('desktop')}
                className={`flex-1 rounded-md py-1.5 cursor-pointer ${
                  activeTab === 'desktop'
                    ? 'bg-white text-slate-900 border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900 border border-transparent'
                }`}
              >
                Komputer
              </button>
            </div>

            {activeTab === 'android' && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs text-slate-700">
                <p><strong className="text-slate-900">1.</strong> Buka halaman ini lewat Google Chrome di Android.</p>
                <p><strong className="text-slate-900">2.</strong> Ketuk ikon titik tiga di pojok kanan atas browser.</p>
                <p><strong className="text-slate-900">3.</strong> Pilih <strong>Instal aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong>.</p>
                <p><strong className="text-slate-900">4.</strong> Ikon <strong>{APP_CONFIG.brand}</strong> akan muncul di layar utama HP Anda.</p>
              </div>
            )}

            {activeTab === 'ios' && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs text-slate-700">
                <p><strong className="text-slate-900">1.</strong> Buka halaman ini lewat Safari di iPhone atau iPad.</p>
                <p>
                  <strong className="text-slate-900">2.</strong> Ketuk tombol <strong>Bagikan</strong>{' '}
                  (<Share2 className="inline h-3.5 w-3.5 text-slate-600" />) di bagian bawah.
                </p>
                <p>
                  <strong className="text-slate-900">3.</strong> Pilih <strong>Tambah ke Layar Utama</strong>{' '}
                  (<PlusSquare className="inline h-3.5 w-3.5 text-slate-600" />).
                </p>
                <p><strong className="text-slate-900">4.</strong> Ketuk <strong>Tambah</strong> di pojok kanan atas.</p>
              </div>
            )}

            {activeTab === 'desktop' && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs text-slate-700">
                <p><strong className="text-slate-900">1.</strong> Di Chrome atau Edge, klik ikon pasang aplikasi di ujung kanan bilah alamat.</p>
                <p><strong className="text-slate-900">2.</strong> Klik <strong>Install</strong> saat konfirmasi muncul.</p>
                <p><strong className="text-slate-900">3.</strong> {APP_CONFIG.brand} akan terbuka di jendela tersendiri.</p>
              </div>
            )}
          </div>

          {/* Notification Permission */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-start gap-2.5">
              <Bell className="h-4 w-4 text-slate-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-slate-900">Notifikasi browser</p>
                <p className="text-[11px] text-slate-500">
                  Dapatkan pemberitahuan saat ada transaksi atau pesanan baru.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleEnableNotification}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                notificationEnabled
                  ? 'bg-emerald-700 text-white'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {notificationEnabled ? 'Notifikasi aktif' : 'Aktifkan'}
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
