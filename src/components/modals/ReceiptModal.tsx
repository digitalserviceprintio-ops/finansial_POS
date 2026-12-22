import React, { useState, useEffect } from 'react';
import {
  X,
  Printer,
  Download,
  Share2,
  CheckCircle2,
  Copy,
  Check,
  Send,
  Sliders,
  Bluetooth,
  BluetoothSearching,
  Zap,
  Smartphone,
  Settings2,
  Receipt as ReceiptIcon,
  Mail,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  bluetoothPrinter,
  BluetoothPrinterState,
} from '../../utils/bluetoothPrinter';
import { BluetoothPrinterModal } from './BluetoothPrinterModal';

export const ReceiptModal: React.FC = () => {
  const {
    isReceiptModalOpen,
    setIsReceiptModalOpen,
    completedTransaction,
    storeProfile,
    formatCurrency,
    showToast,
    setCurrentTab,
  } = useApp();

  const [paperWidth, setPaperWidth] = useState<'58mm' | '80mm'>('58mm');
  const [copied, setCopied] = useState(false);
  const [isBtModalOpen, setIsBtModalOpen] = useState(false);
  const [btState, setBtState] = useState<BluetoothPrinterState>(
    bluetoothPrinter.getState()
  );

  useEffect(() => {
    const unsubscribe = bluetoothPrinter.subscribe((state) => {
      setBtState(state);
      setPaperWidth(state.paperWidth);
    });
    return () => unsubscribe();
  }, []);

  // Check auto-print on mount if transaction completed and modal opens
  useEffect(() => {
    if (
      isReceiptModalOpen &&
      completedTransaction &&
      btState.isConnected &&
      btState.autoPrintOnCheckout
    ) {
      bluetoothPrinter.printTransaction(completedTransaction, storeProfile).then((res) => {
        if (res.success) {
          showToast('Struk otomatis dicetak ke printer Bluetooth!', 'success');
        }
      });
    }
  }, [isReceiptModalOpen, completedTransaction]);

  if (!isReceiptModalOpen || !completedTransaction) return null;

  const trx = completedTransaction;

  // Build raw text format for copy, download, and WhatsApp
  const generateReceiptPlainText = (): string => {
    const divider = '================================';
    const subDivider = '--------------------------------';
    const itemsText = trx.items
      .map(
        (it) =>
          `${it.productName}\n  ${it.quantity} x ${formatCurrency(it.price)} = ${formatCurrency(
            it.price * it.quantity
          )}`
      )
      .join('\n');

    let paymentDetails = '';
    if (trx.paymentMethod === 'Tunai' && trx.cashGiven !== undefined) {
      paymentDetails = `\nTunai Diterima: ${formatCurrency(trx.cashGiven)}\nKembalian: ${formatCurrency(
        trx.change || 0
      )}`;
    } else if (trx.paymentMethod === 'Transfer Bank') {
      if (trx.bankName) paymentDetails += `\nBank Tujuan   : ${trx.bankName}`;
      if (trx.bankRefNumber) paymentDetails += `\nRef Transfer  : ${trx.bankRefNumber}`;
    } else if (trx.paymentMethod === 'Kartu Debit') {
      if (trx.cardLastDigits) paymentDetails += `\nRef/Kartu EDC : ${trx.cardLastDigits}`;
    } else if (trx.paymentMethod === 'QRIS') {
      paymentDetails = `\nStatus Bayar  : LUNAS (QRIS/ASPI)`;
      if (trx.qrisRefNumber) paymentDetails += `\nRef QRIS      : ${trx.qrisRefNumber}`;
    }

    const taxPercent = Math.round((Number.isFinite(storeProfile.taxRate) ? storeProfile.taxRate : 0) * 100);

    return `${storeProfile.branch ? storeProfile.branch.toUpperCase() : storeProfile.name.toUpperCase()}
${storeProfile.address}
Telp: ${storeProfile.phone}
${divider}
No. Order : ${trx.orderNumber}
Waktu     : ${trx.date}, ${trx.time}
Kasir     : ${trx.cashierName}
Pelanggan : ${trx.customer ? trx.customer.name : 'Pelanggan Umum'}
${subDivider}
ITEMS:
${itemsText}
${subDivider}
Subtotal  : ${formatCurrency(trx.subtotal)}
Pajak(${taxPercent}%): ${formatCurrency(trx.tax)}
TOTAL     : ${formatCurrency(trx.total)}
Metode    : ${(trx.paymentMethod as string) === 'QRIS' ? 'QRIS (E-Wallet)' : trx.paymentMethod}${paymentDetails}
${divider}
Terima Kasih Atas Kunjungan Anda!
DelPOS • powered by microdata2r system`;
  };

  // Bluetooth Thermal ESC/POS Direct Print Handler
  const handlePrintBluetooth = async () => {
    if (!btState.isConnected) {
      // Prompt user to connect Bluetooth printer first
      setIsBtModalOpen(true);
      return;
    }

    const res = await bluetoothPrinter.printTransaction(trx, storeProfile);
    if (res.success) {
      showToast(res.message, 'success');
    } else {
      showToast(res.message, 'error');
    }
  };

  // Android RawBT App URL scheme fallback print
  const handlePrintRawBT = () => {
    const success = bluetoothPrinter.printViaRawBT(trx, storeProfile);
    if (success) {
      showToast('Membuka aplikasi RawBT thermal print...', 'info');
    } else {
      showToast('Gagal memformat struk untuk RawBT.', 'error');
    }
  };

  // Standard Browser / System printer fallback
  const handlePrintBrowser = () => {
    try {
      const oldFrame = document.getElementById('finansialpro-print-iframe');
      if (oldFrame) {
        oldFrame.remove();
      }

      const printIframe = document.createElement('iframe');
      printIframe.id = 'finansialpro-print-iframe';
      printIframe.style.position = 'fixed';
      printIframe.style.right = '0';
      printIframe.style.bottom = '0';
      printIframe.style.width = '0';
      printIframe.style.height = '0';
      printIframe.style.border = '0';
      document.body.appendChild(printIframe);

      const iframeDoc = printIframe.contentWindow?.document;
      if (!iframeDoc) {
        window.print();
        return;
      }

      const targetWidth = paperWidth === '58mm' ? '58mm' : '80mm';

      const itemsHtml = trx.items
        .map(
          (item) => `
        <div style="margin-bottom: 5px;">
          <div style="display: flex; justify-content: space-between; font-weight: bold;">
            <span style="max-width: 70%; word-break: break-word;">${item.productName}</span>
            <span>${formatCurrency(item.price * item.quantity)}</span>
          </div>
          <div style="font-size: 10px; color: #333;">
            ${item.quantity} x ${formatCurrency(item.price)}
          </div>
        </div>
      `
        )
        .join('');

      const escapeHtml = (val: string) =>
        val
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');

      let cashHtml = '';
      if (trx.paymentMethod === 'Tunai' && trx.cashGiven !== undefined) {
        cashHtml = `
          <div style="display: flex; justify-content: space-between; margin-top: 3px;">
            <span>Tunai</span>
            <span>${formatCurrency(trx.cashGiven)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; font-weight: bold; margin-top: 3px;">
            <span>Kembalian</span>
            <span>${formatCurrency(trx.change || 0)}</span>
          </div>
        `;
      } else if (trx.paymentMethod === 'Transfer Bank') {
        if (trx.bankName) {
          cashHtml += `<div style="display: flex; justify-content: space-between; margin-top: 3px;"><span>Bank Tujuan</span><span>${escapeHtml(trx.bankName)}</span></div>`;
        }
        if (trx.bankRefNumber) {
          cashHtml += `<div style="display: flex; justify-content: space-between; margin-top: 3px;"><span>Ref Transfer</span><span>${escapeHtml(trx.bankRefNumber)}</span></div>`;
        }
      } else if (trx.paymentMethod === 'Kartu Debit' && trx.cardLastDigits) {
        cashHtml += `<div style="display: flex; justify-content: space-between; margin-top: 3px;"><span>Ref/Kartu EDC</span><span>${escapeHtml(trx.cardLastDigits)}</span></div>`;
      } else if (trx.paymentMethod === 'QRIS') {
        cashHtml += `<div style="display: flex; justify-content: space-between; margin-top: 3px;"><span>Status Bayar</span><span>LUNAS (QRIS)</span></div>`;
        if (trx.qrisRefNumber) {
          cashHtml += `<div style="display: flex; justify-content: space-between; margin-top: 3px;"><span>Ref QRIS</span><span>${escapeHtml(trx.qrisRefNumber)}</span></div>`;
        }
      }

      const printContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Struk_${trx.orderNumber}</title>
          <style>
            @page {
              size: ${targetWidth} auto;
              margin: 0;
            }
            body {
              font-family: 'Courier New', Courier, monospace;
              font-size: 11px;
              line-height: 1.3;
              color: #000;
              margin: 0;
              padding: 10px 8px;
              width: ${targetWidth};
              box-sizing: border-box;
              background: #fff;
            }
            .text-center { text-align: center; }
            .bold { font-weight: bold; }
            .uppercase { text-transform: uppercase; }
            .divider { border-top: 1px dashed #000; margin: 8px 0; }
            .row { display: flex; justify-content: space-between; margin-bottom: 3px; font-size: 11px; }
            .total-row { display: flex; justify-content: space-between; font-weight: bold; font-size: 13px; margin: 5px 0; }
          </style>
        </head>
        <body>
          <div class="text-center">
            <div class="bold uppercase" style="font-size: 13px;">${storeProfile.branch || storeProfile.name}</div>
            <div style="font-size: 10px;">${storeProfile.address}</div>
            <div style="font-size: 10px;">Telp: ${storeProfile.phone}</div>
          </div>
          <div class="divider"></div>
          <div class="row">
            <span>No. Order:</span>
            <span class="bold">${trx.orderNumber}</span>
          </div>
          <div class="row">
            <span>Waktu:</span>
            <span>${trx.date}, ${trx.time}</span>
          </div>
          <div class="row">
            <span>Kasir:</span>
            <span>${trx.cashierName}</span>
          </div>
          <div class="row">
            <span>Pelanggan:</span>
            <span>${trx.customer ? trx.customer.name : 'Pelanggan Umum'}</span>
          </div>
          <div class="divider"></div>
          <div>${itemsHtml}</div>
          <div class="divider"></div>
          <div class="row">
            <span>Subtotal</span>
            <span>${formatCurrency(trx.subtotal)}</span>
          </div>
          <div class="row">
            <span>Pajak (${Math.round((Number.isFinite(storeProfile.taxRate) ? storeProfile.taxRate : 0) * 100)}%)</span>
            <span>${formatCurrency(trx.tax)}</span>
          </div>
          <div class="total-row">
            <span>TOTAL</span>
            <span>${formatCurrency(trx.total)}</span>
          </div>
          <div class="row" style="margin-top: 4px;">
            <span>Metode Bayar</span>
            <span class="bold uppercase">${trx.paymentMethod}</span>
          </div>
          ${cashHtml}
          <div class="divider"></div>
          <div class="text-center" style="font-size: 10px;">
            <div class="bold">TERIMA KASIH</div>
            <div>Struk resmi pembayaran POS</div>
            <div style="font-size: 9px; margin-top: 4px; color: #555;">DelPOS • powered by microdata2r</div>
          </div>
        </body>
        </html>
      `;

      iframeDoc.open();
      iframeDoc.write(printContent);
      iframeDoc.close();

      setTimeout(() => {
        printIframe.contentWindow?.focus();
        printIframe.contentWindow?.print();
        showToast('Membuka dialog cetak sistem...', 'info');
      }, 250);
    } catch (e) {
      console.error(e);
      window.print();
    }
  };

  const handleCopyText = () => {
    const text = generateReceiptPlainText();
    navigator.clipboard.writeText(text);
    setCopied(true);
    showToast('Teks struk berhasil disalin!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTxt = () => {
    const text = generateReceiptPlainText();
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Struk_${trx.orderNumber.replace(/[^a-zA-Z0-9_-]/g, '')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('File struk .txt berhasil diunduh', 'success');
  };

  const handleShareWhatsApp = () => {
    const rawText = generateReceiptPlainText();
    const encoded = encodeURIComponent(rawText);
    const targetPhone = trx.customer?.phone ? trx.customer.phone.replace(/[^0-9]/g, '') : '';
    const waUrl = targetPhone
      ? `https://wa.me/${targetPhone.startsWith('0') ? '62' + targetPhone.slice(1) : targetPhone}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
    window.open(waUrl, '_blank');
    showToast('Membuka WhatsApp untuk mengirim struk...', 'info');
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
        <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-xl space-y-4 max-h-[92vh] overflow-y-auto">
          {/* Header Actions */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span className="text-sm font-semibold text-slate-900">Transaksi selesai</span>
            </div>
            <button
              onClick={() => setIsReceiptModalOpen(false)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
              aria-label="Tutup struk"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Bluetooth Printer Status Row */}
          <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2.5 border border-slate-200">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  btState.isConnected
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-white text-slate-500 border border-slate-200'
                }`}
              >
                <Bluetooth className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {btState.isConnected
                    ? `Printer: ${btState.deviceName}`
                    : 'Printer Bluetooth'}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {btState.isConnected
                    ? `${paperWidth} · Terhubung`
                    : 'Belum terhubung'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsBtModalOpen(true)}
              className="flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Settings2 className="h-3.5 w-3.5 text-slate-500" />
              <span>{btState.isConnected ? 'Kelola' : 'Hubungkan'}</span>
            </button>
          </div>

          {/* Paper Size Selector */}
          <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-100 p-1 text-xs">
            <span className="px-2 text-slate-500 font-medium flex items-center gap-1.5 whitespace-nowrap">
              <Sliders className="h-3.5 w-3.5" />
              <span>Kertas</span>
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  setPaperWidth('58mm');
                  bluetoothPrinter.setPaperWidth('58mm');
                }}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  paperWidth === '58mm'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                58mm
              </button>
              <button
                onClick={() => {
                  setPaperWidth('80mm');
                  bluetoothPrinter.setPaperWidth('80mm');
                }}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  paperWidth === '80mm'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                80mm
              </button>
            </div>
          </div>

          {/* Printable Thermal Receipt Card Preview */}
          <div
            id="printable-receipt"
            className={`mx-auto rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-4 font-mono text-xs text-slate-900 space-y-2.5 transition-all ${
              paperWidth === '58mm' ? 'max-w-[290px]' : 'max-w-[340px]'
            }`}
          >
            {/* Store Branding */}
            <div className="text-center space-y-0.5">
              <h3 className="font-bold text-sm tracking-tight uppercase">
                {storeProfile.branch || storeProfile.name}
              </h3>
              <p className="text-[11px] text-slate-600 leading-tight">{storeProfile.address}</p>
              <p className="text-[10px] text-slate-500">Telp: {storeProfile.phone}</p>
            </div>

            <div className="border-t border-dashed border-slate-300 my-2"></div>

            {/* Transaction Metadata */}
            <div className="space-y-1 text-[11px] tabular-nums">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">No. Order</span>
                <span className="font-semibold text-slate-900">{trx.orderNumber}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Waktu</span>
                <span>{trx.date}, {trx.time}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Kasir</span>
                <span className="font-medium">{trx.cashierName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Pelanggan</span>
                <span>{trx.customer ? trx.customer.name : 'Pelanggan Umum'}</span>
              </div>
            </div>

            <div className="border-t border-dashed border-slate-300 my-2"></div>

            {/* Itemized Table */}
            <div className="space-y-1.5 text-[11px] tabular-nums">
              {trx.items.map((item, idx) => (
                <div key={idx} className="space-y-0.5">
                  <div className="flex justify-between gap-2 font-medium">
                    <span className="truncate max-w-[170px]">{item.productName}</span>
                    <span className="shrink-0">{formatCurrency(item.price * item.quantity)}</span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {item.quantity} x {formatCurrency(item.price)}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-dashed border-slate-300 my-2"></div>

            {/* Totals Calculation */}
            <div className="space-y-1 text-[11px] tabular-nums">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatCurrency(trx.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Pajak Resto ({Math.round((Number.isFinite(storeProfile.taxRate) ? storeProfile.taxRate : 0) * 100)}%)</span>
                <span>{formatCurrency(trx.tax)}</span>
              </div>
              <div className="flex justify-between font-bold text-sm text-slate-900 pt-1">
                <span>TOTAL</span>
                <span>{formatCurrency(trx.total)}</span>
              </div>
              <div className="flex justify-between text-slate-600 pt-1">
                <span>Metode Bayar</span>
                <span className="font-semibold text-slate-900 uppercase">{trx.paymentMethod}</span>
              </div>
              {trx.paymentMethod === 'Tunai' && trx.cashGiven !== undefined && (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>Uang Tunai</span>
                    <span>{formatCurrency(trx.cashGiven)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-emerald-700">
                    <span>Kembalian</span>
                    <span>{formatCurrency(trx.change || 0)}</span>
                  </div>
                </>
              )}
              {trx.paymentMethod === 'Transfer Bank' && (trx.bankName || trx.bankRefNumber) && (
                <>
                  {trx.bankName && (
                    <div className="flex justify-between text-slate-600">
                      <span>Bank Tujuan</span>
                      <span className="font-semibold">{trx.bankName}</span>
                    </div>
                  )}
                  {trx.bankRefNumber && (
                    <div className="flex justify-between text-slate-600">
                      <span>Ref Transfer</span>
                      <span className="font-mono text-[10px]">{trx.bankRefNumber}</span>
                    </div>
                  )}
                </>
              )}
              {trx.paymentMethod === 'Kartu Debit' && trx.cardLastDigits && (
                <div className="flex justify-between text-slate-600">
                  <span>Ref / Kartu EDC</span>
                  <span className="font-mono text-[10px]">{trx.cardLastDigits}</span>
                </div>
              )}
              {trx.paymentMethod === 'QRIS' && trx.qrisRefNumber && (
                <div className="flex justify-between text-slate-600">
                  <span>Ref QRIS</span>
                  <span className="font-mono text-[10px]">{trx.qrisRefNumber}</span>
                </div>
              )}
            </div>

            <div className="border-t border-dashed border-slate-300 my-2"></div>

            {/* Receipt Footer */}
            <div className="text-center text-[10px] text-slate-500 space-y-0.5">
              <p className="font-semibold text-slate-700">Terima kasih atas kunjungan Anda</p>
              <p>Struk ini sah sebagai bukti pembayaran resmi.</p>
              <p className="text-[9px] pt-1 text-slate-400">DelPos · microdata2r system</p>
            </div>
          </div>

          {/* Primary Action Buttons: Bluetooth Thermal & Regular Print */}
          <div className="space-y-2 pt-1">
            <button
              id="btn-print-bluetooth"
              onClick={handlePrintBluetooth}
              disabled={btState.isPrinting}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-orange-700 py-2.5 px-4 text-xs font-semibold text-white hover:bg-orange-800 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Bluetooth className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {btState.isPrinting
                  ? 'Mengirim ke printer...'
                  : btState.isConnected
                  ? `Cetak Bluetooth (${btState.deviceName || 'Thermal'})`
                  : 'Cetak via Bluetooth'}
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                id="btn-print-thermal-receipt"
                onClick={handlePrintBrowser}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                title="Cetak via dialog printer sistem / PDF"
              >
                <Printer className="h-3.5 w-3.5 text-slate-500" />
                <span>Cetak / PDF</span>
              </button>

              <button
                onClick={handlePrintRawBT}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-2 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                title="Cetak lewat aplikasi RawBT Android"
              >
                <Smartphone className="h-3.5 w-3.5 text-slate-500" />
                <span>RawBT App</span>
              </button>
            </div>
          </div>

          {/* Multi-channel Share & Actions */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-3 border-t border-slate-100">
            <button
              onClick={handleCopyText}
              className="flex flex-col items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
              title="Salin teks struk"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              <span className="text-[11px] font-medium whitespace-nowrap">{copied ? 'Tersalin' : 'Salin'}</span>
            </button>

            <button
              onClick={handleShareWhatsApp}
              className="flex flex-col items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition-colors cursor-pointer"
              title="Kirim ke WhatsApp"
            >
              <Send className="h-4 w-4" />
              <span className="text-[11px] font-medium whitespace-nowrap">WhatsApp</span>
            </button>

            <button
              onClick={() => {
                setIsReceiptModalOpen(false);
                setCurrentTab('gmail');
              }}
              className="flex flex-col items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
              title="Kirim Struk via Gmail"
            >
              <Mail className="h-4 w-4" />
              <span className="text-[11px] font-medium whitespace-nowrap">Gmail</span>
            </button>

            <button
              onClick={handleDownloadTxt}
              className="flex flex-col items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
              title="Download file .txt"
            >
              <Download className="h-4 w-4" />
              <span className="text-[11px] font-medium whitespace-nowrap">Unduh</span>
            </button>
          </div>

          {/* Finish & New Order */}
          <div className="pt-1">
            <button
              onClick={() => {
                setIsReceiptModalOpen(false);
              }}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <span>Tutup & Transaksi Baru</span>
            </button>
          </div>
        </div>
      </div>

      {/* Dedicated Bluetooth Printer Pairing Modal */}
      <BluetoothPrinterModal
        isOpen={isBtModalOpen}
        onClose={() => setIsBtModalOpen(false)}
      />
    </>
  );
};
