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
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../../context/AppContext';
import { PaymentMethod } from '../../types';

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
  } = useApp();

  const taxRate = Number.isFinite(storeProfile.taxRate) ? storeProfile.taxRate : 0;
  const subtotal = cart.reduce((acc, item) => acc + item.product.sellingPrice * item.quantity, 0);
  const tax = Math.round(subtotal * taxRate);
  const total = subtotal + tax;

  const [cashGiven, setCashGiven] = useState<number>(total);
  const [selectedBankIdx, setSelectedBankIdx] = useState<number>(0);
  const [bankRefNumber, setBankRefNumber] = useState<string>('');
  const [cardLastDigits, setCardLastDigits] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [copiedBank, setCopiedBank] = useState<string | null>(null);
  const processTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
      setIsProcessing(false);
      setCopiedBank(null);
      if ((pendingPaymentMethod as string) === 'QRIS') {
        setPendingPaymentMethod('Tunai');
      }
    } else if (processTimeoutRef.current) {
      clearTimeout(processTimeoutRef.current);
      processTimeoutRef.current = null;
      setIsProcessing(false);
    }
  }, [isPaymentModalOpen, total]);

  // Sync default bank index on modal open (kept above early return to obey Rules of Hooks)
  useEffect(() => {
    if (isPaymentModalOpen) {
      const defaultIdx = bankAccounts.findIndex((acc) => acc.isDefault);
      setSelectedBankIdx(defaultIdx !== -1 ? defaultIdx : 0);
    }
  }, [isPaymentModalOpen, bankAccounts]);

  // Close modal with Escape key
  useEffect(() => {
    if (!isPaymentModalOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isProcessing) {
        setIsPaymentModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isPaymentModalOpen, isProcessing, setIsPaymentModalOpen]);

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
        : undefined;

    processTimeoutRef.current = setTimeout(() => {
      processTimeoutRef.current = null;
      setIsProcessing(false);
      try {
        confetti({
          particleCount: 80,
          spread: 60,
          origin: { y: 0.6 },
        });
      } catch {
        // Ignore confetti errors in restricted environments
      }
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
        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setPendingPaymentMethod('Tunai')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              pendingPaymentMethod === 'Tunai'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Banknote className="h-4 w-4 text-emerald-700" />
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
            <Building2 className="h-4 w-4 text-indigo-700" />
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
            <CreditCard className="h-4 w-4 text-slate-700" />
            <span>Kartu / EDC</span>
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
                  className="w-full pl-11 pr-4 py-2.5 text-base font-bold text-slate-900 rounded-lg border border-slate-300 bg-white focus:border-indigo-700 focus:outline-none tabular-nums"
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
                          ? 'bg-indigo-50/50'
                          : 'bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`h-8 w-8 rounded-md flex items-center justify-center font-bold text-[11px] shrink-0 ${
                            isSelected
                              ? 'bg-indigo-700 text-white'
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
                className="w-full px-3.5 py-2 text-xs text-slate-900 rounded-lg border border-slate-300 focus:border-indigo-700 focus:outline-none"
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
                className="w-full px-3.5 py-2 text-xs text-slate-900 rounded-lg border border-slate-300 focus:border-indigo-700 focus:outline-none font-mono"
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
            className="flex-2 py-2.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer tabular-nums"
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
    </div>
  );
};
