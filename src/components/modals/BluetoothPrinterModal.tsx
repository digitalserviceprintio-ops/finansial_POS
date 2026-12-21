import React, { useState, useEffect } from 'react';
import {
  X,
  Printer,
  Bluetooth,
  BluetoothSearching,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  Smartphone,
  Power,
  Zap,
  ExternalLink,
  HelpCircle,
  ShieldAlert,
  FileText,
  Copy,
  Check,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BrandLottieLoader } from '../brand/BrandLottieLoader';
import {
  bluetoothPrinter,
  BluetoothPrinterState,
  BluetoothDiagnostic,
} from '../../utils/bluetoothPrinter';

interface BluetoothPrinterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BluetoothPrinterModal: React.FC<BluetoothPrinterModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { storeProfile, showToast } = useApp();
  const [btState, setBtState] = useState<BluetoothPrinterState>(
    bluetoothPrinter.getState()
  );
  const [diagnostics, setDiagnostics] = useState<BluetoothDiagnostic>(
    bluetoothPrinter.getDiagnostics()
  );
  const [activeTab, setActiveTab] = useState<'connect' | 'troubleshoot' | 'guide'>('connect');
  const [copiedPin, setCopiedPin] = useState<string | null>(null);

  useEffect(() => {
    setDiagnostics(bluetoothPrinter.getDiagnostics());
    const unsubscribe = bluetoothPrinter.subscribe((state) => {
      setBtState(state);
      setDiagnostics(bluetoothPrinter.getDiagnostics());
    });
    return () => unsubscribe();
  }, []);

  if (!isOpen) return null;

  const handleConnect = async () => {
    const res = await bluetoothPrinter.connect();
    if (res.success) {
      showToast(res.message, 'success');
    } else {
      showToast(res.message, 'warning');
      if (res.errorCode === 'IFRAME_BLOCKED' || res.errorCode === 'NOT_SUPPORTED') {
        setActiveTab('troubleshoot');
      }
    }
  };

  const handleDisconnect = () => {
    bluetoothPrinter.disconnect();
    showToast('Printer Bluetooth diputus.', 'info');
  };

  const handleTestPrint = async () => {
    const res = await bluetoothPrinter.printTest(storeProfile);
    if (res.success) {
      showToast(res.message, 'success');
    } else {
      showToast(res.message, 'error');
    }
  };

  const handleTestRawBT = () => {
    const success = bluetoothPrinter.printTestViaRawBT(storeProfile);
    if (success) {
      showToast('Membuka aplikasi RawBT.', 'info');
    } else {
      showToast('Gagal menyiapkan data untuk RawBT.', 'error');
    }
  };

  const handleTestBrowserPrint = () => {
    window.print();
    showToast('Membuka dialog cetak browser.', 'info');
  };

  const handleCopyPin = (pin: string) => {
    navigator.clipboard.writeText(pin);
    setCopiedPin(pin);
    showToast(`PIN "${pin}" disalin.`, 'info');
    setTimeout(() => setCopiedPin(null), 2000);
  };

  const currentHref = typeof window !== 'undefined' ? window.location.href : '#';

  const supportedBrands = [
    'Panda POS (PRJ-58D / 80)',
    'Iware (C-58 / MP-58 / C-80)',
    'Goojprt (PT-210 / MTP-3 / JP-58)',
    'VSC (MP-58A / MP-80)',
    'RPP02N / MPT-II',
    'Xprinter (XP-58 / XP-80 / XP-N160I)',
    'Eppos (EP-58 / POS-58)',
    'Kassen (BT-P290 / MT-200)',
    'Zijiang (ZJ-5802 / ZJ-5805)',
    'Mini POS 5802 / 5805',
    'Bellav Printer POS',
    'Epson TM-T88 / TM-m30 (Bluetooth)',
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4">
      <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-5 space-y-4 max-h-[94vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-orange-700">
              <Bluetooth className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Printer struk Bluetooth
              </h2>
              <p className="text-xs text-slate-500">
                Sambungkan printer thermal 58mm atau 80mm untuk cetak struk.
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

        {/* Tabs */}
        <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-1 text-xs font-semibold gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('connect')}
            className={`flex-1 rounded-md py-1.5 text-center whitespace-nowrap cursor-pointer ${
              activeTab === 'connect'
                ? 'bg-white text-orange-700 border border-slate-200'
                : 'text-slate-600 hover:text-slate-900 border border-transparent'
            }`}
          >
            Koneksi
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('troubleshoot')}
            className={`flex-1 flex items-center justify-center gap-1 rounded-md py-1.5 text-center whitespace-nowrap cursor-pointer ${
              activeTab === 'troubleshoot'
                ? 'bg-white text-orange-700 border border-slate-200'
                : 'text-slate-600 hover:text-slate-900 border border-transparent'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Bantuan error</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`flex-1 rounded-md py-1.5 text-center whitespace-nowrap cursor-pointer ${
              activeTab === 'guide'
                ? 'bg-white text-orange-700 border border-slate-200'
                : 'text-slate-600 hover:text-slate-900 border border-transparent'
            }`}
          >
            Panduan
          </button>
        </div>

        {/* Iframe Notice */}
        {diagnostics.isInIframe && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-amber-900">Halaman sedang dibuka di dalam bingkai pratinjau</p>
                <p className="text-[11px] text-amber-800 leading-relaxed mt-0.5">
                  Browser membatasi akses Bluetooth di dalam pratinjau. Buka di tab baru agar printer bisa tersambung.
                </p>
              </div>
            </div>
            <a
              href={currentHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 rounded-lg bg-amber-700 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-800 shrink-0 whitespace-nowrap"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Buka tab baru</span>
            </a>
          </div>
        )}

        {/* TAB 1: CONNECT */}
        {activeTab === 'connect' && (
          <div className="space-y-4">
            <div
              className={`rounded-xl border p-4 ${
                btState.isConnected
                  ? 'border-emerald-200 bg-emerald-50/70'
                  : btState.error
                  ? 'border-red-200 bg-red-50/70'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      btState.isConnected
                        ? 'bg-emerald-600'
                        : btState.error
                        ? 'bg-red-600'
                        : 'bg-slate-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {btState.isConnected
                        ? `Terhubung: ${btState.deviceName || 'Printer thermal'}`
                        : btState.error
                        ? 'Gagal terhubung'
                        : 'Belum terhubung'}
                    </p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      {btState.isConnected
                        ? 'Siap dipakai untuk mencetak struk.'
                        : btState.error
                        ? btState.error
                        : 'Nyalakan Bluetooth lalu pilih printer Anda.'}
                    </p>
                  </div>
                </div>

                <span
                  className={`text-xs font-semibold shrink-0 ${
                    btState.isConnected ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  {btState.isConnected ? 'Aktif' : 'Nonaktif'}
                </span>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-200/70 flex flex-wrap gap-2">
                {btState.isConnected ? (
                  <>
                    <button
                      type="button"
                      onClick={handleTestPrint}
                      disabled={btState.isPrinting}
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-orange-700 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-800 disabled:opacity-50 cursor-pointer"
                    >
                      <Zap className="h-3.5 w-3.5" />
                      <span>{btState.isPrinting ? 'Mencetak...' : 'Tes cetak'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDisconnect}
                      className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Power className="h-3.5 w-3.5" />
                      <span>Putus</span>
                    </button>
                  </>
                ) : (
                  <div className="w-full flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      onClick={handleConnect}
                      disabled={btState.isConnecting}
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-orange-700 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-800 disabled:opacity-50 cursor-pointer"
                    >
                      {btState.isConnecting ? (
                        <>
                          <BrandLottieLoader size="xs" variant="white" />
                          <span>Mencari printer...</span>
                        </>
                      ) : (
                        <>
                          <BluetoothSearching className="h-3.5 w-3.5" />
                          <span>Cari dan hubungkan printer</span>
                        </>
                      )}
                    </button>
                    {diagnostics.isInIframe && (
                      <a
                        href={currentHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Tab baru</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Paper Size */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-slate-500" />
                  <h4 className="text-xs font-bold text-slate-900">Ukuran kertas</h4>
                </div>
                <span className="text-[11px] text-slate-500">Thermal ESC/POS</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => bluetoothPrinter.setPaperWidth('58mm')}
                  className={`rounded-lg border p-3 text-left cursor-pointer ${
                    btState.paperWidth === '58mm'
                      ? 'border-orange-700 bg-orange-50/50'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-slate-900 tabular-nums">58 mm</span>
                    {btState.paperWidth === '58mm' && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-orange-700" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Printer portabel (32 karakter per baris)
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => bluetoothPrinter.setPaperWidth('80mm')}
                  className={`rounded-lg border p-3 text-left cursor-pointer ${
                    btState.paperWidth === '80mm'
                      ? 'border-orange-700 bg-orange-50/50'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-slate-900 tabular-nums">80 mm</span>
                    {btState.paperWidth === '80mm' && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-orange-700" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Printer meja lebar (48 karakter per baris)
                  </p>
                </button>
              </div>

              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    Cetak otomatis setelah bayar
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Langsung mencetak struk begitu pembayaran selesai.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={btState.autoPrintOnCheckout}
                    onChange={(e) => bluetoothPrinter.setAutoPrintOnCheckout(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-300 rounded-full peer peer-checked:bg-orange-700 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all" />
                </label>
              </div>
            </div>

            {/* Fallback Printing */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
              <h4 className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Printer className="h-3.5 w-3.5 text-slate-600" />
                <span>Cara cetak lain</span>
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleTestRawBT}
                  className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white p-2.5 text-left hover:bg-slate-100 cursor-pointer"
                >
                  <Smartphone className="h-4 w-4 text-slate-600 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">RawBT (Android)</p>
                    <p className="text-[11px] text-slate-500">Untuk printer Bluetooth biasa</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handleTestBrowserPrint}
                  className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white p-2.5 text-left hover:bg-slate-100 cursor-pointer"
                >
                  <FileText className="h-4 w-4 text-slate-600 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">Cetak browser</p>
                    <p className="text-[11px] text-slate-500">Pakai driver USB atau Bluetooth</p>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: TROUBLESHOOT */}
        {activeTab === 'troubleshoot' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h4 className="text-xs font-bold text-slate-900">Pemeriksaan perangkat</h4>
                <span className="text-[11px] font-medium text-slate-600">
                  {diagnostics.browserName}
                </span>
              </div>

              <div className="divide-y divide-slate-100 text-xs">
                <div className="flex items-center justify-between gap-2 py-2.5">
                  <div className="flex items-start gap-2">
                    {diagnostics.isSupported ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-semibold text-slate-900">Dukungan Web Bluetooth</p>
                      <p className="text-[11px] text-slate-500">
                        {diagnostics.isSupported
                          ? 'Browser mendukung Web Bluetooth.'
                          : 'Gunakan Chrome atau Edge di Android atau komputer.'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-semibold shrink-0 ${
                      diagnostics.isSupported ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {diagnostics.isSupported ? 'Didukung' : 'Tidak'}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 py-2.5">
                  <div className="flex items-start gap-2">
                    {!diagnostics.isInIframe ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-semibold text-slate-900">Jendela browser</p>
                      <p className="text-[11px] text-slate-500">
                        {!diagnostics.isInIframe
                          ? 'Berjalan langsung di jendela utama.'
                          : 'Sedang di dalam pratinjau; buka di tab baru.'}
                      </p>
                    </div>
                  </div>
                  {diagnostics.isInIframe ? (
                    <a
                      href={currentHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-semibold text-amber-700 underline shrink-0"
                    >
                      Buka tab
                    </a>
                  ) : (
                    <span className="text-[11px] font-semibold text-emerald-700 shrink-0">Aman</span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 py-2.5">
                  <div className="flex items-start gap-2">
                    {diagnostics.isSecureContext ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-semibold text-slate-900">Koneksi HTTPS</p>
                      <p className="text-[11px] text-slate-500">
                        {diagnostics.isSecureContext
                          ? 'Koneksi aman aktif.'
                          : 'Web Bluetooth membutuhkan HTTPS.'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-semibold shrink-0 ${
                      diagnostics.isSecureContext ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {diagnostics.isSecureContext ? 'Aktif' : 'Belum'}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
                <p className="font-bold text-slate-900">1. Printer tidak muncul saat dicari</p>
                <ul className="list-disc list-inside space-y-1 text-[11px] text-slate-600">
                  <li>Pastikan printer menyala dan lampu Bluetooth hidup.</li>
                  <li>Pastikan printer tidak sedang tersambung ke HP lain.</li>
                  <li>Di Android, aktifkan lokasi (GPS) dan izinkan Chrome mencari perangkat di sekitar.</li>
                </ul>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                <p className="font-bold text-slate-900">2. Diminta PIN saat menyambungkan</p>
                <p className="text-[11px] text-slate-600">
                  Coba gunakan PIN bawaan berikut:
                </p>
                <div className="flex items-center gap-2">
                  {['0000', '1234'].map((pin) => (
                    <button
                      key={pin}
                      type="button"
                      onClick={() => handleCopyPin(pin)}
                      className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
                    >
                      {copiedPin === pin ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 text-slate-500" />
                      )}
                      <span>{pin}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
                <p className="font-bold text-slate-900">3. Printer hanya mendukung Bluetooth lama</p>
                <p className="text-[11px] text-slate-600">
                  Gunakan aplikasi RawBT (gratis di Play Store) atau cetak lewat dialog cetak browser.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleTestRawBT}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    Buka RawBT
                  </button>
                  <button
                    type="button"
                    onClick={handleTestBrowserPrint}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Cetak browser
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: GUIDE */}
        {activeTab === 'guide' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
              <h4 className="font-bold text-slate-900">Langkah menyambungkan printer</h4>
              <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-700 leading-relaxed">
                <li>Nyalakan printer thermal Bluetooth sampai lampu status menyala.</li>
                <li>Aktifkan Bluetooth di HP, tablet, atau komputer kasir.</li>
                <li>Jika diminta PIN pertama kali, masukkan <strong>0000</strong> atau <strong>1234</strong>.</li>
                <li>Klik tombol <strong>Cari dan hubungkan printer</strong> di tab Koneksi.</li>
                <li>Pilih nama printer Anda, lalu klik <strong>Tes cetak</strong> untuk memastikan hasil rapi.</li>
              </ol>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
              <h4 className="text-xs font-bold text-slate-900">Contoh merek printer yang didukung</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {supportedBrands.map((brand, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-[11px] font-medium text-slate-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>{brand}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-200">
          <span className="text-[11px] text-slate-500">ESC/POS Thermal</span>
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
