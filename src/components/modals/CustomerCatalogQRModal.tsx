import React, { useState, useEffect } from 'react';
import {
  X,
  QrCode,
  Download,
  Printer,
  ExternalLink,
  Check,
  Copy,
  UtensilsCrossed,
  Smartphone,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { generateQRCodeDataURL } from '../../utils/qrisGenerator';

interface CustomerCatalogQRModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CustomerCatalogQRModal: React.FC<CustomerCatalogQRModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { storeProfile, showToast, setCurrentTab } = useApp();
  const [tableNumber, setTableNumber] = useState<string>('01');
  const [includeTableParam, setIncludeTableParam] = useState<boolean>(true);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);

  const baseUrl =
    typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';
  const catalogUrl =
    includeTableParam && tableNumber.trim()
      ? `${baseUrl}?mode=katalog&meja=${encodeURIComponent(tableNumber.trim())}#katalog`
      : `${baseUrl}?mode=katalog#katalog`;

  useEffect(() => {
    if (isOpen) {
      generateQRCodeDataURL(catalogUrl, {
        width: 400,
        margin: 1,
        color: { dark: '#0f172a', light: '#ffffff' },
      }).then((url) => {
        if (url) setQrCodeDataUrl(url);
      });
    }
  }, [isOpen, catalogUrl]);

  if (!isOpen) return null;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(catalogUrl);
    setCopiedLink(true);
    showToast('Tautan katalog sudah disalin.', 'success');
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleDownloadQR = () => {
    if (!qrCodeDataUrl) return;
    const link = document.createElement('a');
    link.href = qrCodeDataUrl;
    link.download = `QR-Katalog-${storeProfile.name.replace(/\s+/g, '_')}-Meja-${tableNumber || 'All'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Gambar QR katalog sudah diunduh.', 'success');
  };

  const handlePrintStandee = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      showToast('Jendela cetak diblokir browser. Izinkan popup terlebih dahulu.', 'warning');
      return;
    }

    const escapePrintHtml = (value: string): string =>
      String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const safeStoreName = escapePrintHtml(storeProfile.name);
    const safeStoreBranch = escapePrintHtml(storeProfile.branch || 'Katalog Pelanggan');
    const safeTableLabel = escapePrintHtml(tableNumber.toUpperCase());
    const safeQrSrc = qrCodeDataUrl.startsWith('data:image/') ? escapePrintHtml(qrCodeDataUrl) : '';

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Standee QR Menu - ${safeStoreName}</title>
          <style>
            @page { size: A5 portrait; margin: 15mm; }
            body {
              font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              text-align: center;
              color: #0f172a;
              margin: 0;
              padding: 24px;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              min-height: 90vh;
              border: 2px dashed #ea580c;
              border-radius: 16px;
            }
            .store-name { font-size: 26px; font-weight: 800; color: #0f172a; margin-bottom: 4px; text-transform: uppercase; }
            .store-branch { font-size: 14px; font-weight: 600; color: #64748b; margin-bottom: 20px; }
            .badge { background: #fff7ed; color: #c2410c; padding: 6px 16px; border-radius: 8px; font-size: 13px; font-weight: 700; display: inline-block; margin-bottom: 16px; }
            .qr-frame { background: #ffffff; padding: 16px; border: 1px solid #cbd5e1; border-radius: 12px; display: inline-block; }
            .qr-img { width: 260px; height: 260px; display: block; }
            .table-box { margin-top: 18px; font-size: 18px; font-weight: 800; background: #0f172a; color: #ffffff; padding: 8px 24px; border-radius: 8px; display: inline-block; }
            .instructions { margin-top: 22px; max-width: 320px; font-size: 13px; color: #475569; line-height: 1.5; }
            .steps { text-align: left; margin: 12px auto 0; padding-left: 20px; font-size: 12px; color: #334155; }
            .footer { margin-top: 24px; font-size: 11px; color: #64748b; }
          </style>
        </head>
        <body>
          <div class="store-name">${safeStoreName}</div>
          <div class="store-branch">${safeStoreBranch}</div>
          <div class="badge">Pindai QR untuk melihat menu dan memesan</div>
          <div class="qr-frame">
            <img class="qr-img" src="${safeQrSrc}" alt="QR Katalog" />
          </div>
          ${
            includeTableParam && tableNumber.trim()
              ? `<div class="table-box">MEJA ${safeTableLabel}</div>`
              : `<div class="table-box">MENU DAN PESAN</div>`
          }
          <div class="instructions">
            <strong>Cara memesan:</strong>
            <ol class="steps">
              <li>Buka kamera HP atau pemindai QR.</li>
              <li>Pilih menu dan tambahkan catatan bila perlu.</li>
              <li>Kirim pesanan untuk mendapatkan nomor antrian.</li>
              <li>Pesanan langsung masuk ke layar kasir.</li>
            </ol>
          </div>
          <div class="footer">DelPOS · powered by microdata2r system</div>
          <script>
            window.onload = () => { window.print(); }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleOpenSimulatedCatalog = () => {
    onClose();
    setCurrentTab('customer_catalog');
    showToast('Membuka tampilan katalog pelanggan.', 'info');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-5 space-y-4 my-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-orange-700">
              <QrCode className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">QR katalog pelanggan</h3>
              <p className="text-xs text-slate-500">
                Pelanggan bisa scan QR ini untuk melihat menu dan pesan sendiri.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Table Setting */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
              <UtensilsCrossed className="h-3.5 w-3.5 text-slate-500" />
              <span>Nomor meja (opsional)</span>
            </label>
            <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={includeTableParam}
                onChange={(e) => setIncludeTableParam(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-orange-700 focus:ring-orange-700"
              />
              <span>Sertakan nomor meja di QR</span>
            </label>
          </div>

          {includeTableParam && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="text"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                placeholder="Contoh: 01, VIP-1"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 focus:border-orange-700 focus:outline-none"
              />
              <div className="flex gap-1">
                {['01', '02', '03', '04', 'VIP'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTableNumber(preset)}
                    className={`rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                      tableNumber === preset
                        ? 'border-orange-700 bg-orange-700 text-white'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* QR Display */}
        <div className="flex flex-col sm:flex-row items-center gap-5 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-3 shrink-0">
            <div className="h-44 w-44 flex items-center justify-center">
              {qrCodeDataUrl ? (
                <img
                  src={qrCodeDataUrl}
                  alt="QR katalog pelanggan"
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="text-xs text-slate-500">Menyiapkan QR...</span>
              )}
            </div>
            <span className="mt-2 text-[11px] font-semibold text-slate-700">
              {includeTableParam && tableNumber ? `Meja ${tableNumber.toUpperCase()}` : 'Semua menu'}
            </span>
          </div>

          <div className="flex-1 space-y-3 text-left w-full">
            <div className="space-y-1.5">
              <h4 className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Smartphone className="h-3.5 w-3.5 text-slate-600" />
                <span>Cara pelanggan memesan</span>
              </h4>
              <ol className="list-decimal list-inside space-y-1 text-xs text-slate-600 leading-relaxed">
                <li>Pelanggan memindai QR dengan kamera HP.</li>
                <li>Pilih menu, jumlah, dan catatan pesanan.</li>
                <li>Kirim pesanan untuk mendapat nomor antrian.</li>
                <li>Pesanan langsung muncul di menu antrian kasir.</li>
              </ol>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="text"
                readOnly
                value={catalogUrl}
                className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-mono text-slate-600 truncate"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-orange-700 hover:bg-orange-50 shrink-0 cursor-pointer"
              >
                {copiedLink ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedLink ? 'Disalin' : 'Salin'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={handleDownloadQR}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2.5 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-slate-600" />
            <span>Unduh PNG</span>
          </button>

          <button
            type="button"
            onClick={handlePrintStandee}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-orange-700 py-2.5 px-3 text-xs font-semibold text-white hover:bg-orange-800 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Cetak standee</span>
          </button>

          <button
            type="button"
            onClick={handleOpenSimulatedCatalog}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 py-2.5 px-3 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Buka katalog</span>
          </button>
        </div>
      </div>
    </div>
  );
};
