import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Banknote,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  CreditCard,
  Building2,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Zap,
  QrCode,
  Maximize2,
  Settings,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PaymentMethod } from '../../types';
import { QrisZoomModal } from './QrisZoomModal';

export const PaymentModal: React.FC = () => {
  const {
    isPaymentModalOpen,
    setIsPaymentModalOpen,
    pendingPaymentMethod,
    setPendingPaymentMethod,
    cart,
    selectedCustomer,
    storeProfile,
    processPayment,
    formatCurrency,
    showToast,
    setCurrentTab,
  } = useApp();

  const taxRate = Number.isFinite(storeProfile.taxRate) ? storeProfile.taxRate : 0;
  const subtotal = cart.reduce((acc, item) => acc + item.product.sellingPrice * item.quantity, 0);
  const tax = Math.round(subtotal * taxRate);
  const total = subtotal + tax;

  const [cashGiven, setCashGiven] = useState<number>(total);
  const [selectedBankIdx, setSelectedBankIdx] = useState<number>(0);
  const [bankRefNumber, setBankRefNumber] = useState<string>('');
  const [cardLastDigits, setCardLastDigits] = useState<string>('');
  const [qrisRefNumber, setQrisRefNumber] = useState<string>('');
  const [isQrisZoomOpen, setIsQrisZoomOpen] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [copiedBank, setCopiedBank] = useState<string | null>(null);
  const processTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevMethodRef = useRef<PaymentMethod | null>(null);

  const qrisConfig = storeProfile.qrisConfig;
  const isQrisEnabled = qrisConfig?.enabled !== false;
  const shouldAutoZoomQris = qrisConfig?.autoZoomOnSelect !== false;

  const bankAccounts = useMemo(
    () =>
      storeProfile.bankAccounts && storeProfile.bankAccounts.length > 0
        ? storeProfile.bankAccounts
        : [
            {
              bankName: 'BCA',
              accountNumber: '8830-1928-33',
              accountHolder: `${storeProfile.owner || 'BUDI SANTOSO'} / ${storeProfile.name || 'TOKO 2R'}`,
              isDefault: true,
            },
            {
              bankName: 'BRI',
              accountNumber: '0206-01-002849-50-8',
              accountHolder: storeProfile.name || 'TOKO 2R MAJU BERSAMA',
              isDefault: false,
            },
            {
              bankName: 'Mandiri',
              accountNumber: '137-00-1982736-1',
              accountHolder: storeProfile.name || 'TOKO 2R UMKM',
              isDefault: false,
            },
          ],
    [storeProfile.bankAccounts, storeProfile.owner, storeProfile.name]
  );

  // Sync cash default & reset form inputs when modal opens
  useEffect(() => {
    if (isPaymentModalOpen) {
      setCashGiven(total);
      setBankRefNumber('');
      setCardLastDigits('');
      setQrisRefNumber('');
      setIsProcessing(false);
      setCopiedBank(null);
      if (pendingPaymentMethod === 'QRIS' && shouldAutoZoomQris) {
        setIsQrisZoomOpen(true);
      } else {
        setIsQrisZoomOpen(false);
      }
      prevMethodRef.current = pendingPaymentMethod;
    } else {
      setIsQrisZoomOpen(false);
      prevMethodRef.current = null;
      if (processTimeoutRef.current) {
        clearTimeout(processTimeoutRef.current);
        processTimeoutRef.current = null;
        setIsProcessing(false);
      }
    }
  }, [isPaymentModalOpen, total]);

  // Auto-open zoomed QRIS view whenever cashier switches to QRIS payment
  useEffect(() => {
    if (!isPaymentModalOpen) return;
    if (pendingPaymentMethod === 'QRIS' && prevMethodRef.current !== 'QRIS' && shouldAutoZoomQris) {
      setIsQrisZoomOpen(true);
    }
    prevMethodRef.current = pendingPaymentMethod;
  }, [pendingPaymentMethod, isPaymentModalOpen, shouldAutoZoomQris]);

  // Sync default bank index on modal open (kept above early return to obey Rules of Hooks)
  useEffect(() => {
    if (isPaymentModalOpen) {
      const defaultIdx = bankAccounts.findIndex((acc) => acc.isDefault);
      setSelectedBankIdx(defaultIdx !== -1 ? defaultIdx : 0);
    }
  }, [isPaymentModalOpen, bankAccounts]);

  // Close modal with Escape key (let QRIS zoom modal handle Esc first when open)
  useEffect(() => {
    if (!isPaymentModalOpen || isQrisZoomOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isProcessing) {
        setIsPaymentModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isPaymentModalOpen, isQrisZoomOpen, isProcessing, setIsPaymentModalOpen]);

  // Clear pending timer on unmount
  useEffect(() => {
    return () => {
      if (processTimeoutRef.current) {
        clearTimeout(processTimeoutRef.current);
      }
    };
  }, []);

  if (!isPaymentModalOpen) return null;

  const safeCashGiven = Number.isFinite(cashGiven) && cashGiven >= 0 ? cashGiven : 0;
  const change = Math.max(0, safeCashGiven - total);
  const isCashSufficient = safeCashGiven >= total;

  // Preset cash nominals
  const cashPresets = [
    total,
    Math.ceil(total / 10000) * 10000,
    Math.ceil(total / 50000) * 50000,
    50000,
    100000,
    200000,
    500000,
  ].filter((v, i, a) => v >= total && a.indexOf(v) === i);

  const handleCopyBankAcc = (accNumber: string) => {
    navigator.clipboard.writeText(accNumber.replace(/\D/g, ''));
    setCopiedBank(accNumber);
    showToast(`Nomor rekening ${accNumber} berhasil disalin!`, 'info');
    setTimeout(() => setCopiedBank(null), 2000);
  };

  const handleConfirmPayment = () => {
    if (isProcessing) return;

    if (cart.length === 0) {
      showToast('Keranjang belanja masih kosong!', 'warning');
      setIsPaymentModalOpen(false);
      return;
    }

    if (pendingPaymentMethod === 'Tunai' && !isCashSufficient) {
      showToast('Uang tunai yang diterima kurang dari total tagihan!', 'warning');
      return;
    }

    setIsProcessing(true);

    const selectedBank = bankAccounts[selectedBankIdx] || bankAccounts[0];
    const paymentDetails =
      pendingPaymentMethod === 'Transfer Bank'
        ? {
            bankName: selectedBank?.bankName,
            bankRefNumber: bankRefNumber.trim() || undefined,
          }
        : pendingPaymentMethod === 'Kartu Debit'
        ? {
            cardLastDigits: cardLastDigits.trim() || undefined,
          }
        : pendingPaymentMethod === 'QRIS'
        ? {
            qrisRefNumber: qrisRefNumber.trim() || undefined,
          }
        : undefined;

    processTimeoutRef.current = setTimeout(() => {
      processTimeoutRef.current = null;
      setIsProcessing(false);
      processPayment(
        pendingPaymentMethod,
        pendingPaymentMethod === 'Tunai' ? safeCashGiven : undefined,
        paymentDetails
      );
    }, 300);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xl space-y-5 my-auto">
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">Pembayaran Transaksi</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {selectedCustomer
                ? `${selectedCustomer.name}${selectedCustomer.phone ? ` · ${selectedCustomer.phone}` : ''}`
                : 'Pelanggan Umum'}
              <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
              <span className="tabular-nums">{cart.reduce((a, c) => a + c.quantity, 0)} item</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsPaymentModalOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer transition-colors"
            title="Tutup (Esc)"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Payment Method Segmented Control */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setPendingPaymentMethod('Tunai')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              pendingPaymentMethod === 'Tunai'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Banknote className="h-4 w-4 text-emerald-700 shrink-0" />
            <span>Tunai</span>
          </button>

          <button
            type="button"
            onClick={() => setPendingPaymentMethod('Transfer Bank')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              pendingPaymentMethod === 'Transfer Bank'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="h-4 w-4 text-orange-700 shrink-0" />
            <span>Transfer</span>
          </button>

          <button
            type="button"
            onClick={() => setPendingPaymentMethod('Kartu Debit')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              pendingPaymentMethod === 'Kartu Debit'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CreditCard className="h-4 w-4 text-slate-700 shrink-0" />
            <span>Kartu</span>
          </button>

          <button
            id="payment-method-qris-btn"
            type="button"
            onClick={() => {
              if (pendingPaymentMethod === 'QRIS') {
                setIsQrisZoomOpen(true);
              } else {
                setPendingPaymentMethod('QRIS');
              }
            }}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              pendingPaymentMethod === 'QRIS'
                ? 'bg-orange-600 text-white shadow-2xs'
                : 'text-slate-600 hover:text-orange-700'
            }`}
          >
            <QrCode className={`h-4 w-4 shrink-0 ${pendingPaymentMethod === 'QRIS' ? 'text-white' : 'text-orange-600'}`} />
            <span>QRIS</span>
          </button>
        </div>

        {/* Total Bill Display (flat surface, no gradient) */}
        <div className="flex items-baseline justify-between py-3 px-4 rounded-xl bg-slate-50 border border-slate-200/80">
          <span className="text-xs font-medium text-slate-600">Total Tagihan</span>
          <p className="text-2xl font-bold text-slate-900 tracking-tight tabular-nums">{formatCurrency(total)}</p>
        </div>

        {/* TAB 1: TUNAI */}
        {pendingPaymentMethod === 'Tunai' && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Uang diterima
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                  Rp
                </span>
                <input
                  type="number"
                  min={0}
                  value={cashGiven || ''}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    setCashGiven(Number.isFinite(parsed) && parsed >= 0 ? parsed : 0);
                  }}
                  placeholder="0"
                  className="w-full pl-11 pr-4 py-2.5 text-base font-bold text-slate-900 rounded-lg border border-slate-300 bg-white focus:border-orange-700 focus:outline-none tabular-nums"
                  autoFocus
                />
              </div>
            </div>

            {/* Quick Nominal Presets */}
            <div>
              <span className="text-xs text-slate-500">Nominal cepat</span>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {cashPresets.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCashGiven(preset)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer tabular-nums border ${
                      cashGiven === preset
                        ? 'bg-slate-900 text-white border-slate-900 font-semibold'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {preset === total ? 'Uang pas' : formatCurrency(preset)}
                  </button>
                ))}
              </div>
            </div>

            {/* Change Calculation Summary */}
            <div
              className={`p-3.5 rounded-lg border flex items-center justify-between ${
                isCashSufficient
                  ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                  : 'bg-rose-50/60 border-rose-200 text-rose-950'
              }`}
            >
              <div>
                <span className="text-xs font-medium text-slate-600">
                  {isCashSufficient ? 'Kembalian' : 'Kurang bayar'}
                </span>
                <p className={`text-xl font-bold tabular-nums mt-0.5 ${isCashSufficient ? 'text-emerald-800' : 'text-rose-800'}`}>
                  {isCashSufficient
                    ? formatCurrency(change)
                    : formatCurrency(Math.abs(total - safeCashGiven))}
                </p>
              </div>
              <span
                className={`text-xs font-semibold ${
                  isCashSufficient ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {isCashSufficient ? 'Cukup' : 'Belum cukup'}
              </span>
            </div>
          </div>
        )}

        {/* TAB 2: TRANSFER BANK */}
        {pendingPaymentMethod === 'Transfer Bank' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700">
                Rekening tujuan
              </label>
              <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 overflow-hidden bg-white">
                {bankAccounts.map((acc, idx) => {
                  const isSelected = selectedBankIdx === idx;
                  return (
                    <div
                      key={idx}
                      onClick={() => setSelectedBankIdx(idx)}
                      className={`p-3 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-orange-50/50'
                          : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`h-8 w-8 rounded-md flex items-center justify-center font-bold text-[11px] shrink-0 ${
                            isSelected
                              ? 'bg-orange-700 text-white'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {acc.bankName.substring(0, 3)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs">
                            <span className="font-semibold text-slate-900">{acc.bankName}</span>
                            <span aria-hidden="true" className="text-slate-300">·</span>
                            <span className="font-mono text-slate-700 tabular-nums">{acc.accountNumber}</span>
                            {acc.isDefault && (
                              <>
                                <span aria-hidden="true" className="text-slate-300">·</span>
                                <span className="text-[11px] font-medium text-emerald-700">Utama</span>
                              </>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 truncate">a.n. {acc.accountHolder}</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyBankAcc(acc.accountNumber);
                        }}
                        className="px-2.5 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
                      >
                        {copiedBank === acc.accountNumber ? 'Disalin' : 'Salin'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nomor referensi atau nama pengirim (opsional)
              </label>
              <input
                type="text"
                value={bankRefNumber}
                onChange={(e) => setBankRefNumber(e.target.value)}
                placeholder="Contoh: TRF-BCA-9921 / Doni"
                className="w-full px-3.5 py-2 text-xs text-slate-900 rounded-lg border border-slate-300 focus:border-orange-700 focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* TAB 3: KARTU DEBIT / EDC */}
        {pendingPaymentMethod === 'Kartu Debit' && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
              <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                <CreditCard className="h-4 w-4 text-slate-500" />
                Pembayaran kartu melalui mesin EDC
              </span>
              <p className="text-[11px] text-slate-500">
                Gesek atau masukkan kartu debit/kredit pelanggan pada mesin EDC, lalu catat referensi bila diperlukan.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                4 digit terakhir kartu / kode otorisasi (opsional)
              </label>
              <input
                type="text"
                value={cardLastDigits}
                onChange={(e) => setCardLastDigits(e.target.value)}
                placeholder="Contoh: 4321 - APPR 981244"
                maxLength={20}
                className="w-full px-3.5 py-2 text-xs text-slate-900 rounded-lg border border-slate-300 focus:border-orange-700 focus:outline-none font-mono"
              />
            </div>
          </div>
        )}

        {/* TAB 4: QRIS */}
        {pendingPaymentMethod === 'QRIS' && (
          <div className="space-y-4">
            {isQrisEnabled && qrisConfig?.imageUrl ? (
              <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-orange-200 bg-orange-50/55 p-3.5">
                <button
                  type="button"
                  onClick={() => setIsQrisZoomOpen(true)}
                  className="relative group h-28 w-24 rounded-xl border border-slate-200 bg-white p-1.5 shrink-0 overflow-hidden cursor-pointer shadow-xs"
                  title="Klik untuk zoom out QRIS"
                >
                  <img
                    src={qrisConfig.imageUrl}
                    alt="QRIS Toko"
                    className="h-full w-full object-contain rounded"
                  />
                  <span className="absolute inset-0 bg-slate-950/0 group-hover:bg-slate-950/35 transition-colors flex items-center justify-center">
                    <Maximize2 className="h-4 w-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </span>
                </button>

                <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
                  <div>
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {qrisConfig.merchantName?.trim() || storeProfile.name}
                    </p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      {qrisConfig.issuerName?.trim() || 'Scan dari aplikasi e-wallet atau mobile banking'}
                      {qrisConfig.nmid?.trim() ? ` · NMID ${qrisConfig.nmid.trim()}` : ''}
                    </p>
                  </div>
                  <button
                    id="payment-qris-zoom-btn"
                    type="button"
                    onClick={() => setIsQrisZoomOpen(true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span>Tampilkan Zoom Out QRIS</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-orange-300 bg-orange-50/50 p-4 text-center space-y-2.5">
                <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
                  <AlertCircle className="h-4 w-4" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-slate-900">
                    {!isQrisEnabled ? 'Pembayaran QRIS sedang nonaktif' : 'Gambar QRIS belum diunggah'}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Atur dan unggah foto QRIS toko Anda di halaman Pengaturan terlebih dahulu.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsPaymentModalOpen(false);
                    setCurrentTab('settings');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  <Settings className="h-3.5 w-3.5" />
                  <span>Buka Pengaturan QRIS</span>
                </button>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nomor referensi / nama pengirim QRIS (opsional)
              </label>
              <input
                type="text"
                value={qrisRefNumber}
                onChange={(e) => setQrisRefNumber(e.target.value)}
                placeholder="Contoh: GoPay / DANA / RRN 883210"
                maxLength={40}
                className="w-full px-3.5 py-2 text-xs text-slate-900 rounded-lg border border-slate-300 focus:border-orange-700 focus:outline-none font-mono"
              />
            </div>
          </div>
        )}

        {/* Footer Confirm */}
        <div className="pt-2 border-t border-slate-100 flex gap-2">
          <button
            type="button"
            onClick={() => setIsPaymentModalOpen(false)}
            className="flex-1 py-2.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={isProcessing || (pendingPaymentMethod === 'Tunai' && !isCashSufficient)}
            onClick={handleConfirmPayment}
            className="flex-2 py-2.5 rounded-lg bg-orange-700 hover:bg-orange-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer tabular-nums"
          >
            {isProcessing ? (
              <span>Memproses pembayaran...</span>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>Konfirmasi bayar ({formatCurrency(total)})</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Enlarged QRIS Zoom-Out Overlay */}
      <QrisZoomModal
        isOpen={isQrisZoomOpen}
        onClose={() => setIsQrisZoomOpen(false)}
        qrisConfig={qrisConfig}
        storeName={storeProfile.name}
        amount={total}
        formatCurrency={formatCurrency}
        customerName={selectedCustomer?.name || 'Pelanggan Umum'}
        onConfirmPaid={() => {
          setIsQrisZoomOpen(false);
          handleConfirmPayment();
        }}
        confirmLabel={`Lunas (${formatCurrency(total)})`}
        onOpenSettings={() => {
          setIsPaymentModalOpen(false);
          setCurrentTab('settings');
        }}
        isProcessing={isProcessing}
      />
    </div>
  );
};
