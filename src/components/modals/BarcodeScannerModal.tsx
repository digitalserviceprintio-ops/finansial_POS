import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  ScanLine,
  Camera,
  CameraOff,
  Flashlight,
  Volume2,
  VolumeX,
  AlertTriangle,
  RotateCcw,
  Search,
  Plus,
  Minus,
  ShoppingCart,
  Info,
} from 'lucide-react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { useApp } from '../../context/AppContext';
import { Product } from '../../types';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    products,
    cart,
    addToCart,
    removeFromCart,
    formatCurrency,
    showToast,
  } = useApp();

  const [scannerActive, setScannerActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameras, setCameras] = useState<Array<{ id: string; label: string }>>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string | null>(null);
  const [facingMode] = useState<'environment' | 'user'>('environment');
  const [isTorchOn, setIsTorchOn] = useState(false);
  const [hasTorch, setHasTorch] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [scanMode, setScanMode] = useState<'auto_add' | 'lookup'>('auto_add');
  const [continuousMode, setContinuousMode] = useState(true);
  const [lastScannedResult, setLastScannedResult] = useState<{
    code: string;
    product?: Product;
    status: 'success' | 'not_found' | 'out_of_stock';
    timestamp: number;
  } | null>(null);
  const [manualCodeInput, setManualCodeInput] = useState('');

  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const isScanningRef = useRef<boolean>(false);
  const lastScannedTimeRef = useRef<number>(0);
  const lastScannedCodeRef = useRef<string>('');

  const playBeep = (isSuccess = true) => {
    if (!soundEnabled) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      if (isSuccess) {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1760, ctx.currentTime);
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);
        osc.start();
        osc.stop(ctx.currentTime + 0.12);
      } else {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, ctx.currentTime);
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
        osc.start();
        osc.stop(ctx.currentTime + 0.2);
      }

      osc.connect(gain);
      gain.connect(ctx.destination);
    } catch {
      // Ignore audio errors
    }
  };

  const findProductByBarcode = (scannedText: string): Product | undefined => {
    const cleanText = scannedText.trim().toLowerCase();
    return products.find(
      (p) =>
        p.sku.toLowerCase() === cleanText ||
        p.id.toLowerCase() === cleanText ||
        p.name.toLowerCase() === cleanText
    );
  };

  const handleBarcodeDecoded = (decodedText: string) => {
    const now = Date.now();
    if (
      decodedText === lastScannedCodeRef.current &&
      now - lastScannedTimeRef.current < 1500
    ) {
      return;
    }

    lastScannedCodeRef.current = decodedText;
    lastScannedTimeRef.current = now;

    const matchedProduct = findProductByBarcode(decodedText);

    if (matchedProduct) {
      if (matchedProduct.stock <= 0 || !matchedProduct.isAvailable) {
        playBeep(false);
        setLastScannedResult({
          code: decodedText,
          product: matchedProduct,
          status: 'out_of_stock',
          timestamp: now,
        });
        showToast(`Stok "${matchedProduct.name}" sedang habis.`, 'warning');
      } else {
        playBeep(true);
        if (scanMode === 'auto_add') {
          addToCart(matchedProduct);
          showToast(`+1 ${matchedProduct.name} masuk keranjang.`, 'success');
        } else {
          showToast(`${matchedProduct.name} · ${formatCurrency(matchedProduct.sellingPrice)}`, 'info');
        }

        setLastScannedResult({
          code: decodedText,
          product: matchedProduct,
          status: 'success',
          timestamp: now,
        });

        if (!continuousMode && scanMode === 'auto_add') {
          setTimeout(() => {
            onClose();
          }, 600);
        }
      }
    } else {
      playBeep(false);
      setLastScannedResult({
        code: decodedText,
        status: 'not_found',
        timestamp: now,
      });
      showToast(`Kode "${decodedText}" tidak ditemukan.`, 'warning');
    }
  };

  const startScanner = async () => {
    setCameraError(null);
    try {
      const elementId = 'qr-reader-container';
      const container = document.getElementById(elementId);
      if (!container) return;

      if (html5QrCodeRef.current && isScanningRef.current) {
        try {
          await html5QrCodeRef.current.stop();
          html5QrCodeRef.current.clear();
        } catch {
          // ignore
        }
        isScanningRef.current = false;
      }

      const html5QrCode = new Html5Qrcode(elementId, {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.UPC_E,
          Html5QrcodeSupportedFormats.QR_CODE,
          Html5QrcodeSupportedFormats.DATA_MATRIX,
          Html5QrcodeSupportedFormats.ITF,
          Html5QrcodeSupportedFormats.CODABAR,
        ],
        verbose: false,
      });

      html5QrCodeRef.current = html5QrCode;

      try {
        const availableDevices = await Html5Qrcode.getCameras();
        if (availableDevices && availableDevices.length > 0) {
          setCameras(availableDevices);
          if (!selectedCameraId) {
            const backCam = availableDevices.find(
              (d) =>
                d.label.toLowerCase().includes('back') ||
                d.label.toLowerCase().includes('rear') ||
                d.label.toLowerCase().includes('belakang') ||
                d.label.toLowerCase().includes('environment')
            );
            setSelectedCameraId(backCam ? backCam.id : availableDevices[0].id);
          }
        }
      } catch {
        // Ignore enumeration errors
      }

      const cameraConfig = selectedCameraId
        ? { deviceId: { exact: selectedCameraId } }
        : { facingMode };

      const qrConfig = {
        fps: 20,
        qrbox: (viewfinderWidth: number, viewfinderHeight: number) => {
          const minDim = Math.min(viewfinderWidth, viewfinderHeight);
          return {
            width: Math.floor(minDim * 0.88),
            height: Math.floor(minDim * 0.55),
          };
        },
        aspectRatio: 1.333,
      };

      await html5QrCode.start(
        cameraConfig,
        qrConfig,
        (decodedText) => {
          handleBarcodeDecoded(decodedText);
        },
        () => {
          // ignore empty frames
        }
      );

      isScanningRef.current = true;
      setScannerActive(true);

      try {
        const capabilities = html5QrCode.getRunningTrackCameraCapabilities();
        if (capabilities && capabilities.torchFeature().isSupported()) {
          setHasTorch(true);
        } else {
          setHasTorch(false);
        }
      } catch {
        setHasTorch(false);
      }
    } catch (err: unknown) {
      console.warn('Barcode camera scanner error:', err);
      const errMsg = err instanceof Error ? err.message : String(err);
      if (errMsg.includes('NotAllowedError') || errMsg.includes('Permission')) {
        setCameraError('Izin kamera belum aktif. Izinkan akses kamera di browser Anda.');
      } else if (errMsg.includes('NotFoundError') || errMsg.includes('DevicesNotFoundError')) {
        setCameraError('Kamera tidak ditemukan pada perangkat ini.');
      } else {
        setCameraError('Kamera tidak bisa dibuka. Anda bisa memasukkan kode SKU secara manual di bawah.');
      }
      setScannerActive(false);
      isScanningRef.current = false;
    }
  };

  const toggleTorch = async () => {
    if (!html5QrCodeRef.current || !isScanningRef.current || !hasTorch) return;
    try {
      const capabilities = html5QrCodeRef.current.getRunningTrackCameraCapabilities();
      const torchFeature = capabilities.torchFeature();
      const nextState = !isTorchOn;
      await torchFeature.apply(nextState);
      setIsTorchOn(nextState);
    } catch (e) {
      console.warn('Failed to toggle torch:', e);
    }
  };

  const stopScanner = async () => {
    if (html5QrCodeRef.current && isScanningRef.current) {
      try {
        await html5QrCodeRef.current.stop();
        html5QrCodeRef.current.clear();
      } catch {
        // ignore
      }
      isScanningRef.current = false;
      setScannerActive(false);
      setIsTorchOn(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        startScanner();
      }, 150);
      return () => {
        clearTimeout(timer);
        stopScanner();
      };
    } else {
      stopScanner();
      setLastScannedResult(null);
    }
  }, [isOpen, selectedCameraId, facingMode]);

  if (!isOpen) return null;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCodeInput.trim()) return;
    handleBarcodeDecoded(manualCodeInput);
    setManualCodeInput('');
  };

  const sampleSkus = products.slice(0, 8);

  const matchedProductInCart = lastScannedResult?.product
    ? cart.find((item) => item.product.id === lastScannedResult.product?.id)
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-4">
      <div className="relative w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5 space-y-4 max-h-[95vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-orange-700">
              <ScanLine className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Scan barcode</h3>
              <p className="text-xs text-slate-500">Arahkan kamera ke barcode atau kode SKU produk.</p>
            </div>
          </div>
          <button
            id="close-scanner-modal-btn"
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Selector */}
        <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
          <button
            id="btn-mode-auto-add"
            type="button"
            onClick={() => setScanMode('auto_add')}
            className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 px-3 text-xs font-semibold cursor-pointer ${
              scanMode === 'auto_add'
                ? 'bg-white text-orange-700 border border-slate-200'
                : 'text-slate-600 hover:text-slate-900 border border-transparent'
            }`}
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            <span>Tambah ke keranjang</span>
          </button>
          <button
            id="btn-mode-lookup"
            type="button"
            onClick={() => setScanMode('lookup')}
            className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 px-3 text-xs font-semibold cursor-pointer ${
              scanMode === 'lookup'
                ? 'bg-white text-orange-700 border border-slate-200'
                : 'text-slate-600 hover:text-slate-900 border border-transparent'
            }`}
          >
            <Info className="h-3.5 w-3.5" />
            <span>Cek harga dan stok</span>
          </button>
        </div>

        {/* Camera Viewport */}
        <div className="relative overflow-hidden rounded-xl bg-slate-900 border border-slate-300 flex flex-col items-center justify-center min-h-[250px] sm:min-h-[280px]">
          <div
            id="qr-reader-container"
            className="w-full h-full overflow-hidden [&_video]:w-full [&_video]:h-full [&_video]:object-cover"
          />

          {scannerActive && !cameraError && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="relative w-64 sm:w-72 h-36 sm:h-40 rounded-lg border-2 border-orange-400">
                <div className="absolute -top-0.5 -left-0.5 h-5 w-5 border-t-4 border-l-4 border-white rounded-tl-sm" />
                <div className="absolute -top-0.5 -right-0.5 h-5 w-5 border-t-4 border-r-4 border-white rounded-tr-sm" />
                <div className="absolute -bottom-0.5 -left-0.5 h-5 w-5 border-b-4 border-l-4 border-white rounded-bl-sm" />
                <div className="absolute -bottom-0.5 -right-0.5 h-5 w-5 border-b-4 border-r-4 border-white rounded-br-sm" />
                <div className="absolute left-3 right-3 h-0.5 bg-red-500 top-1/2 -translate-y-1/2" />
                <div className="absolute bottom-2 inset-x-0 text-center">
                  <span className="rounded bg-slate-900/80 px-2 py-0.5 text-[10px] font-medium text-white">
                    Arahkan barcode ke dalam kotak
                  </span>
                </div>
              </div>
            </div>
          )}

          {cameraError && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center p-6 text-center bg-slate-900 text-white space-y-3">
              <CameraOff className="h-9 w-9 text-amber-400" />
              <p className="text-xs font-medium max-w-xs">{cameraError}</p>
              <button
                type="button"
                onClick={startScanner}
                className="flex items-center gap-1.5 rounded-lg bg-orange-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-800 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Coba lagi</span>
              </button>
            </div>
          )}

          {/* Controls */}
          <div className="absolute top-2 right-2 z-20 flex items-center gap-1 rounded-lg bg-slate-900/80 p-1">
            {hasTorch && (
              <button
                type="button"
                onClick={toggleTorch}
                className={`p-1.5 rounded-md cursor-pointer ${
                  isTorchOn ? 'text-amber-300 bg-white/15' : 'text-slate-300 hover:text-white'
                }`}
                title={isTorchOn ? 'Matikan lampu' : 'Nyalakan lampu'}
              >
                <Flashlight className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`p-1.5 rounded-md cursor-pointer ${
                soundEnabled ? 'text-white bg-white/15' : 'text-slate-400 hover:text-white'
              }`}
              title={soundEnabled ? 'Matikan bunyi' : 'Nyalakan bunyi'}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            {cameras.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  const nextIndex =
                    (cameras.findIndex((c) => c.id === selectedCameraId) + 1) % cameras.length;
                  setSelectedCameraId(cameras[nextIndex].id);
                }}
                className="p-1.5 rounded-md text-white hover:bg-white/15 cursor-pointer"
                title="Ganti kamera"
              >
                <Camera className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Last Scanned Result */}
        {lastScannedResult && (
          <div
            className={`rounded-xl border p-3.5 ${
              lastScannedResult.status === 'success'
                ? 'border-emerald-200 bg-emerald-50'
                : lastScannedResult.status === 'out_of_stock'
                ? 'border-red-200 bg-red-50'
                : 'border-amber-200 bg-amber-50'
            }`}
          >
            <div className="flex items-start gap-3">
              {lastScannedResult.product ? (
                <img
                  src={lastScannedResult.product.image}
                  alt={lastScannedResult.product.name}
                  className="h-12 w-12 rounded-lg object-cover border border-slate-200 shrink-0 bg-white"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-amber-200 bg-amber-100 text-amber-700">
                  <AlertTriangle className="h-5 w-5" />
                </div>
              )}

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {lastScannedResult.product
                      ? lastScannedResult.product.name
                      : `Kode: ${lastScannedResult.code}`}
                  </p>
                  <span className="text-[10px] font-mono text-slate-600 shrink-0">
                    {lastScannedResult.product?.sku || 'Tidak dikenal'}
                  </span>
                </div>

                {lastScannedResult.product && (
                  <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                    <div className="tabular-nums">
                      <span className="font-bold text-orange-700">
                        {formatCurrency(lastScannedResult.product.sellingPrice)}
                      </span>
                      <span className="text-[11px] text-slate-600 ml-2">
                        Stok {lastScannedResult.product.stock} {lastScannedResult.product.unit || 'pcs'}
                      </span>
                    </div>

                    {matchedProductInCart ? (
                      <div className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-1 py-0.5">
                        <button
                          type="button"
                          onClick={() => removeFromCart(lastScannedResult.product!.id)}
                          className="p-1 text-slate-600 hover:text-red-700 cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="text-xs font-bold px-1 text-slate-900 tabular-nums">
                          {matchedProductInCart.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => addToCart(lastScannedResult.product!)}
                          disabled={matchedProductInCart.quantity >= lastScannedResult.product!.stock}
                          className="p-1 text-orange-700 hover:text-orange-800 disabled:opacity-30 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          addToCart(lastScannedResult.product!);
                          playBeep(true);
                          showToast(`+1 ${lastScannedResult.product!.name} masuk keranjang.`, 'success');
                        }}
                        disabled={lastScannedResult.product.stock <= 0}
                        className="flex items-center gap-1 rounded-lg bg-orange-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-orange-800 disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Tambah</span>
                      </button>
                    )}
                  </div>
                )}

                {lastScannedResult.status === 'out_of_stock' && (
                  <p className="text-[11px] font-semibold text-red-700 mt-1">
                    Stok produk ini sedang habis.
                  </p>
                )}

                {lastScannedResult.status === 'not_found' && (
                  <p className="text-[11px] text-amber-900 mt-1">
                    Tidak ada produk yang cocok dengan kode ini.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Continuous Toggle */}
        <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={continuousMode}
              onChange={(e) => setContinuousMode(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-orange-700 focus:ring-orange-700"
            />
            <span className="font-semibold text-slate-800">Scan beberapa produk sekaligus</span>
          </label>
          <span className="text-[11px] text-slate-500">
            {continuousMode ? 'Tetap terbuka' : 'Tutup otomatis'}
          </span>
        </div>

        {/* Manual Input */}
        <form onSubmit={handleManualSubmit} className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-700">
            Ketik barcode atau SKU manual
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                id="manual-barcode-input"
                type="text"
                value={manualCodeInput}
                onChange={(e) => setManualCodeInput(e.target.value)}
                placeholder="Contoh: MKN-001"
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-orange-700 focus:outline-none"
              />
            </div>
            <button
              id="btn-submit-manual-barcode"
              type="submit"
              disabled={!manualCodeInput.trim()}
              className="rounded-lg bg-orange-700 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-800 disabled:opacity-50 cursor-pointer"
            >
              Cari
            </button>
          </div>
        </form>

        {/* Quick SKU Shortcuts */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-medium text-slate-500">Coba cepat dengan kode produk:</p>
          <div className="flex flex-wrap gap-1.5">
            {sampleSkus.map((p) => (
              <button
                key={p.id}
                id={`chip-test-sku-${p.sku}`}
                type="button"
                onClick={() => handleBarcodeDecoded(p.sku)}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-mono text-slate-700 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700 cursor-pointer"
              >
                {p.sku}
              </button>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
          <span className="text-[11px] text-slate-600 tabular-nums">
            Di keranjang: <strong className="text-slate-900">{cart.reduce((a, b) => a + b.quantity, 0)} item</strong>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
