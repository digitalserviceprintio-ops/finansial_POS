import React, { useRef, useState } from 'react';
import {
  QrCode,
  Upload,
  Trash2,
  Maximize2,
  CheckCircle2,
  FolderOpen,
  AlertCircle,
} from 'lucide-react';
import { StoreQrisConfig } from '../../types';
import { QrisZoomModal } from '../modals/QrisZoomModal';

interface StoreQrisSettingsProps {
  qrisConfig: StoreQrisConfig;
  onChange: (updated: StoreQrisConfig) => void;
  storeName: string;
  showToast: (message: string, type?: 'success' | 'warning' | 'error' | 'info') => void;
}

/**
 * Resize uploaded QRIS image while preserving FULL aspect ratio and crisp white padding
 * so QR finder patterns are NEVER cropped or distorted.
 */
function processQrisImageFile(
  file: File,
  onSuccess: (dataUrl: string, info: { name: string; sizeFormatted: string }) => void,
  onError: (msg: string) => void
) {
  if (!file.type.startsWith('image/')) {
    onError('Pilih file gambar yang valid (PNG, JPG, atau WebP).');
    return;
  }
  if (file.size > 15 * 1024 * 1024) {
    onError('Ukuran file terlalu besar (maksimal 15 MB).');
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    const rawDataUrl = e.target?.result as string;
    if (!rawDataUrl) {
      onError('Gagal membaca file gambar QRIS.');
      return;
    }

    const img = new Image();
    img.onload = () => {
      try {
        const maxEdge = 1080;
        let width = img.width;
        let height = img.height;
        if (width > maxEdge || height > maxEdge) {
          const ratio = Math.min(maxEdge / width, maxEdge / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          onSuccess(rawDataUrl, {
            name: file.name,
            sizeFormatted: `${Math.round(file.size / 1024)} KB`,
          });
          return;
        }

        // Fill crisp white background behind transparent PNGs
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);

        // Keep PNG/high-quality JPEG for razor-sharp QR edges while keeping storage reasonable
        let dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        if (dataUrl.length > 750_000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        }
        const approxBytes = Math.round((dataUrl.length * 3) / 4);
        const sizeFormatted =
          approxBytes < 1024 * 1024
            ? `${Math.round(approxBytes / 1024)} KB`
            : `${(approxBytes / (1024 * 1024)).toFixed(1)} MB`;

        onSuccess(dataUrl, { name: file.name, sizeFormatted });
      } catch {
        onSuccess(rawDataUrl, {
          name: file.name,
          sizeFormatted: `${Math.round(file.size / 1024)} KB`,
        });
      }
    };
    img.onerror = () => onError('Gambar QRIS tidak dapat dibuka atau rusak.');
    img.src = rawDataUrl;
  };
  reader.onerror = () => onError('Gagal membuka file dari perangkat.');
  reader.readAsDataURL(file);
}

export const StoreQrisSettings: React.FC<StoreQrisSettingsProps> = ({
  qrisConfig,
  onChange,
  storeName,
  showToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadMeta, setUploadMeta] = useState<{ name: string; sizeFormatted: string } | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const handleFileSelected = (file: File) => {
    processQrisImageFile(
      file,
      (dataUrl, info) => {
        onChange({
          ...qrisConfig,
          enabled: true,
          imageUrl: dataUrl,
          merchantName: qrisConfig.merchantName || storeName,
        });
        setUploadMeta(info);
        showToast(`Gambar QRIS "${info.name}" (${info.sizeFormatted}) berhasil disimpan.`, 'success');
      },
      (errMsg) => showToast(errMsg, 'warning')
    );
  };

  const handleRemoveImage = () => {
    onChange({
      ...qrisConfig,
      imageUrl: undefined,
    });
    setUploadMeta(null);
    showToast('Gambar QRIS dihapus.', 'info');
  };

  const autoZoom = qrisConfig.autoZoomOnSelect !== false;

  return (
    <>
      <div
        id="settings-qris-payment"
        className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#15171C] p-5 space-y-5"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-white/[0.08] pb-3.5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-orange-200 dark:border-orange-400/25 bg-orange-50 dark:bg-orange-500/12 text-orange-700 dark:text-orange-300">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Pengaturan QRIS pembayaran
                </h3>
                <span className="text-slate-300 dark:text-zinc-600">·</span>
                <span
                  className={`text-xs font-medium ${
                    qrisConfig.enabled && qrisConfig.imageUrl
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : qrisConfig.enabled
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-slate-500 dark:text-zinc-400'
                  }`}
                >
                  {qrisConfig.enabled && qrisConfig.imageUrl
                    ? 'Siap digunakan'
                    : qrisConfig.enabled
                    ? 'Menunggu unggah gambar'
                    : 'Nonaktif'}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-zinc-300 mt-0.5">
                Unggah gambar QRIS toko. Saat kasir memilih metode QRIS pada transaksi, kode otomatis tampil diperbesar agar mudah dipindai pelanggan.
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center gap-2.5 cursor-pointer shrink-0 self-start sm:self-auto">
            <span className="text-xs font-semibold text-slate-700 dark:text-zinc-200">
              {qrisConfig.enabled ? 'Aktif' : 'Nonaktif'}
            </span>
            <input
              type="checkbox"
              checked={Boolean(qrisConfig.enabled)}
              onChange={(e) => onChange({ ...qrisConfig, enabled: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-10 h-5 bg-slate-300 dark:bg-zinc-700 rounded-full peer peer-checked:bg-orange-600 peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-[2px] after:right-[22px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all" />
          </label>
        </div>

        {/* Upload & Preview Layout */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          id="settings-qris-file-input"
          onChange={(e) => {
            if (e.target.files && e.target.files[0]) {
              handleFileSelected(e.target.files[0]);
              e.target.value = '';
            }
          }}
        />

        <div className="grid grid-cols-1 md:grid-cols-[190px_1fr] gap-5 items-start">
          {/* Preview Frame */}
          <div className="flex flex-col items-center gap-2.5">
            <div
              onClick={() => (qrisConfig.imageUrl ? setIsPreviewOpen(true) : fileInputRef.current?.click())}
              className="relative group w-full max-w-[190px] aspect-[4/5] rounded-2xl border border-slate-200 dark:border-white/[0.12] bg-white p-2.5 flex items-center justify-center overflow-hidden cursor-pointer shadow-xs"
            >
              {qrisConfig.imageUrl ? (
                <>
                  <img
                    src={qrisConfig.imageUrl}
                    alt="Pratinjau QRIS Toko"
                    className="h-full w-full object-contain rounded-lg"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-slate-950/0 group-hover:bg-slate-950/45 transition-colors flex items-center justify-center">
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-900 shadow">
                      <Maximize2 className="h-3 w-3 text-orange-600" />
                      <span>Zoom out</span>
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center text-center p-3 space-y-2 text-slate-400">
                  <QrCode className="h-10 w-10 text-orange-400/80" />
                  <span className="text-[11px] font-medium text-slate-500 leading-snug">
                    Belum ada gambar QRIS
                  </span>
                </div>
              )}
            </div>

            {qrisConfig.imageUrl && (
              <button
                type="button"
                onClick={() => setIsPreviewOpen(true)}
                className="inline-flex w-full max-w-[190px] items-center justify-center gap-1.5 rounded-lg border border-orange-200 dark:border-orange-400/30 bg-orange-50 dark:bg-orange-500/12 px-3 py-1.5 text-[11px] font-semibold text-orange-700 dark:text-orange-300 hover:bg-orange-100 dark:hover:bg-orange-500/20 transition-colors cursor-pointer"
              >
                <Maximize2 className="h-3 w-3" />
                <span>Uji tampilan zoom out</span>
              </button>
            )}
          </div>

          {/* Controls & Metadata Inputs */}
          <div className="space-y-4">
            {/* Upload Dropzone */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  <span>{qrisConfig.imageUrl ? 'Ganti gambar QRIS' : 'Unggah gambar QRIS'}</span>
                </button>
                {qrisConfig.imageUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 dark:border-red-400/30 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-500/15 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus</span>
                  </button>
                )}
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                    handleFileSelected(e.dataTransfer.files[0]);
                  }
                }}
                onClick={() => fileInputRef.current?.click()}
                className={`flex items-center justify-between gap-2 rounded-lg border border-dashed p-3 cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-orange-600 bg-orange-50 dark:bg-orange-500/12'
                    : 'border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-white/[0.03] hover:border-orange-400'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Upload className="h-4 w-4 text-slate-500 dark:text-zinc-400 shrink-0" />
                  <span className="text-xs text-slate-600 dark:text-zinc-300 truncate">
                    {uploadMeta
                      ? `Terunggah: ${uploadMeta.name} (${uploadMeta.sizeFormatted})`
                      : 'Tarik file QRIS ke sini (PNG, JPG, WebP · rasio utuh tanpa dipotong)'}
                  </span>
                </div>
                <span className="text-xs font-semibold text-orange-700 dark:text-orange-300 shrink-0">
                  Pilih
                </span>
              </div>
            </div>

            {/* Metadata fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-200 mb-1">
                  Nama merchant QRIS
                </label>
                <input
                  type="text"
                  value={qrisConfig.merchantName || ''}
                  onChange={(e) => onChange({ ...qrisConfig, merchantName: e.target.value })}
                  placeholder={storeName || 'Nama usaha di QRIS'}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-2.5 text-xs text-slate-900 dark:text-white focus:border-orange-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-200 mb-1">
                  NMID (opsional)
                </label>
                <input
                  type="text"
                  value={qrisConfig.nmid || ''}
                  onChange={(e) => onChange({ ...qrisConfig, nmid: e.target.value })}
                  placeholder="Contoh: ID1020030040050"
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-2.5 text-xs font-mono text-slate-900 dark:text-white focus:border-orange-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-200 mb-1">
                  Penyedia / Bank QRIS (opsional)
                </label>
                <input
                  type="text"
                  value={qrisConfig.issuerName || ''}
                  onChange={(e) => onChange({ ...qrisConfig, issuerName: e.target.value })}
                  placeholder="Contoh: GoPay, DANA Bisnis, BCA, BRI"
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-2.5 text-xs text-slate-900 dark:text-white focus:border-orange-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-200 mb-1">
                  Catatan untuk pelanggan (opsional)
                </label>
                <input
                  type="text"
                  value={qrisConfig.instructions || ''}
                  onChange={(e) => onChange({ ...qrisConfig, instructions: e.target.value })}
                  placeholder="Contoh: Tunjukkan bukti bayar ke kasir"
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-2.5 text-xs text-slate-900 dark:text-white focus:border-orange-600 focus:outline-none"
                />
              </div>
            </div>

            {/* Auto Zoom Out Switch */}
            <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-white/[0.03] p-3">
              <div>
                <p className="text-xs font-semibold text-slate-800 dark:text-zinc-100">
                  Otomatis zoom out saat pilih pembayaran QRIS
                </p>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                  Kode QRIS langsung tampil besar di layar transaksi supaya cepat dipindai pelanggan.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={autoZoom}
                  onChange={(e) => onChange({ ...qrisConfig, autoZoomOnSelect: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-slate-300 dark:bg-zinc-700 rounded-full peer peer-checked:bg-orange-600 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all" />
              </label>
            </div>

            {qrisConfig.enabled && !qrisConfig.imageUrl && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-200 dark:border-amber-400/30 bg-amber-50 dark:bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
                <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span>Unggah gambar QRIS terlebih dahulu agar pelanggan dapat langsung memindai saat checkout.</span>
              </div>
            )}

            {qrisConfig.enabled && qrisConfig.imageUrl && (
              <div className="flex items-center gap-2 text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>QRIS tersimpan otomatis dan siap muncul saat kasir memilih pembayaran QRIS.</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <QrisZoomModal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        qrisConfig={qrisConfig}
        storeName={storeName}
        amount={50000}
        formatCurrency={(v) => `Rp ${v.toLocaleString('id-ID')}`}
        customerName="Pratinjau tampilan pelanggan"
      />
    </>
  );
};
