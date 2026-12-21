import React, { useState } from 'react';
import {
  Landmark,
  CreditCard,
  Plus,
  Trash2,
  Edit3,
  Star,
  Copy,
  Check,
  Building2,
  X,
} from 'lucide-react';
import { StoreBankAccount } from '../../types';

interface StoreBankAccountSettingsProps {
  bankAccounts: StoreBankAccount[];
  onChange: (accounts: StoreBankAccount[]) => void;
  storeName: string;
  storeOwner: string;
  showToast: (message: string, type?: 'success' | 'warning' | 'error' | 'info') => void;
}

export const POPULAR_INDONESIAN_BANKS = [
  { code: 'BCA', name: 'BCA (Bank Central Asia)', color: 'bg-blue-700 text-white' },
  { code: 'BRI', name: 'BRI (Bank Rakyat Indonesia)', color: 'bg-sky-700 text-white' },
  { code: 'Mandiri', name: 'Bank Mandiri', color: 'bg-[#002f6c] text-amber-300' },
  { code: 'BNI', name: 'BNI (Bank Negara Indonesia)', color: 'bg-orange-600 text-white' },
  { code: 'BSI', name: 'BSI (Bank Syariah Indonesia)', color: 'bg-emerald-700 text-white' },
  { code: 'CIMB', name: 'CIMB Niaga', color: 'bg-red-700 text-white' },
  { code: 'Permata', name: 'Permata Bank', color: 'bg-violet-700 text-white' },
  { code: 'Danamon', name: 'Bank Danamon', color: 'bg-amber-600 text-white' },
  { code: 'BTN', name: 'Bank BTN', color: 'bg-slate-800 text-white' },
  { code: 'Jago', name: 'Bank Jago', color: 'bg-amber-400 text-slate-950' },
  { code: 'SeaBank', name: 'SeaBank Indonesia', color: 'bg-orange-500 text-white' },
  { code: 'Blu', name: 'Blu by BCA Digital', color: 'bg-cyan-700 text-white' },
  { code: 'Lainnya', name: 'Bank lainnya (ketik manual)', color: 'bg-orange-700 text-white' },
];

export const getBankBadgeColor = (bankName: string): string => {
  const normalized = bankName.trim().toUpperCase();
  if (normalized.includes('BCA') && !normalized.includes('BLU')) return 'bg-blue-700 text-white';
  if (normalized.includes('BRI')) return 'bg-sky-700 text-white';
  if (normalized.includes('MANDIRI')) return 'bg-[#002f6c] text-amber-300';
  if (normalized.includes('BNI')) return 'bg-orange-600 text-white';
  if (normalized.includes('BSI') || normalized.includes('SYARIAH')) return 'bg-emerald-700 text-white';
  if (normalized.includes('CIMB')) return 'bg-red-700 text-white';
  if (normalized.includes('PERMATA')) return 'bg-violet-700 text-white';
  if (normalized.includes('DANAMON')) return 'bg-amber-600 text-white';
  if (normalized.includes('JAGO')) return 'bg-amber-400 text-slate-950';
  if (normalized.includes('SEABANK')) return 'bg-orange-500 text-white';
  if (normalized.includes('BLU')) return 'bg-cyan-700 text-white';
  return 'bg-orange-700 text-white';
};

export const StoreBankAccountSettings: React.FC<StoreBankAccountSettingsProps> = ({
  bankAccounts,
  onChange,
  storeName,
  storeOwner,
  showToast,
}) => {
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [copiedAccount, setCopiedAccount] = useState<string | null>(null);
  const [confirmDeleteIndex, setConfirmDeleteIndex] = useState<number | null>(null);

  const [selectedBankCode, setSelectedBankCode] = useState<string>('BCA');
  const [customBankName, setCustomBankName] = useState<string>('');
  const [accountNumber, setAccountNumber] = useState<string>('');
  const [accountHolder, setAccountHolder] = useState<string>('');
  const [isDefault, setIsDefault] = useState<boolean>(false);
  const [notes, setNotes] = useState<string>('');

  const openAddForm = () => {
    setEditingIndex(null);
    setSelectedBankCode('BCA');
    setCustomBankName('');
    setAccountNumber('');
    setAccountHolder(storeOwner || storeName || '');
    setIsDefault(bankAccounts.length === 0);
    setNotes('');
    setIsEditorOpen(true);
  };

  const openEditForm = (index: number) => {
    const acc = bankAccounts[index];
    if (!acc) return;
    setEditingIndex(index);

    const matchedBank = POPULAR_INDONESIAN_BANKS.find(
      (b) =>
        b.code.toUpperCase() === acc.bankName.toUpperCase() ||
        b.name.toLowerCase().includes(acc.bankName.toLowerCase())
    );

    if (matchedBank && matchedBank.code !== 'Lainnya') {
      setSelectedBankCode(matchedBank.code);
      setCustomBankName('');
    } else {
      setSelectedBankCode('Lainnya');
      setCustomBankName(acc.bankName);
    }

    setAccountNumber(acc.accountNumber);
    setAccountHolder(acc.accountHolder);
    setIsDefault(!!acc.isDefault);
    setNotes(acc.notes || '');
    setIsEditorOpen(true);
  };

  const handleCopy = (accNum: string) => {
    navigator.clipboard.writeText(accNum.replace(/\D/g, ''));
    setCopiedAccount(accNum);
    showToast(`Nomor rekening ${accNum} disalin.`, 'info');
    setTimeout(() => setCopiedAccount(null), 2000);
  };

  const handleSetDefault = (index: number) => {
    const updated = bankAccounts.map((acc, idx) => ({
      ...acc,
      isDefault: idx === index,
    }));
    onChange(updated);
    showToast(`Rekening ${bankAccounts[index].bankName} dijadikan utama.`, 'success');
  };

  const handleDelete = (index: number) => {
    const target = bankAccounts[index];
    const updated = bankAccounts.filter((_, idx) => idx !== index);
    if (target.isDefault && updated.length > 0) {
      updated[0].isDefault = true;
    }

    onChange(updated);
    setConfirmDeleteIndex(null);
    showToast(`Rekening ${target.bankName} dihapus.`, 'info');
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();

    const finalBankName =
      selectedBankCode === 'Lainnya' ? customBankName.trim() : selectedBankCode;

    if (!finalBankName) {
      showToast('Nama bank wajib diisi.', 'warning');
      return;
    }

    const cleanAccNumber = accountNumber.trim();
    if (!cleanAccNumber || cleanAccNumber.length < 4) {
      showToast('Nomor rekening minimal 4 digit.', 'warning');
      return;
    }

    const cleanHolder = accountHolder.trim();
    if (!cleanHolder) {
      showToast('Nama pemilik rekening wajib diisi.', 'warning');
      return;
    }

    const newAccountItem: StoreBankAccount = {
      id:
        editingIndex !== null && bankAccounts[editingIndex]?.id
          ? bankAccounts[editingIndex].id
          : `BANK-${Date.now()}`,
      bankName: finalBankName,
      accountNumber: cleanAccNumber,
      accountHolder: cleanHolder,
      isDefault: isDefault || bankAccounts.length === 0,
      notes: notes.trim() || undefined,
    };

    let updatedList: StoreBankAccount[] = [];

    if (editingIndex !== null) {
      updatedList = bankAccounts.map((item, idx) => {
        if (idx === editingIndex) {
          return newAccountItem;
        }
        if (newAccountItem.isDefault) {
          return { ...item, isDefault: false };
        }
        return item;
      });
      showToast(`Rekening ${finalBankName} diperbarui.`, 'success');
    } else {
      if (newAccountItem.isDefault) {
        updatedList = bankAccounts.map((item) => ({ ...item, isDefault: false }));
        updatedList.push(newAccountItem);
      } else {
        updatedList = [...bankAccounts, newAccountItem];
      }
      showToast(`Rekening ${finalBankName} ditambahkan.`, 'success');
    }

    onChange(updatedList);
    setIsEditorOpen(false);
    setEditingIndex(null);
  };

  const defaultAccount = bankAccounts.find((a) => a.isDefault) || bankAccounts[0];

  return (
    <div
      id="settings-bank-accounts"
      className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-orange-700">
            <Landmark className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">Rekening transfer toko</h3>
              <span className="text-slate-300">·</span>
              <span className="text-xs font-medium text-slate-600 tabular-nums">
                {bankAccounts.length} rekening
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              Dipakai saat pelanggan memilih pembayaran Transfer Bank di kasir maupun katalog online.
            </p>
          </div>
        </div>

        {!isEditorOpen && (
          <button
            type="button"
            onClick={openAddForm}
            className="flex items-center gap-1.5 rounded-lg bg-orange-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-800 whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tambah rekening</span>
          </button>
        )}
      </div>

      {/* Inline Editor */}
      {isEditorOpen && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-slate-600" />
              <h4 className="text-xs font-bold text-slate-900">
                {editingIndex !== null ? 'Ubah rekening bank' : 'Rekening bank baru'}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsEditorOpen(false);
                setEditingIndex(null);
              }}
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-200 hover:text-slate-900 cursor-pointer"
              aria-label="Tutup"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmitForm} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Bank</label>
                <select
                  value={selectedBankCode}
                  onChange={(e) => setSelectedBankCode(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:border-orange-700 focus:outline-none"
                  required
                >
                  {POPULAR_INDONESIAN_BANKS.map((b) => (
                    <option key={b.code} value={b.code}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              {selectedBankCode === 'Lainnya' ? (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nama bank
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Bank BJB, Bank Nagari"
                    value={customBankName}
                    onChange={(e) => setCustomBankName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:border-orange-700 focus:outline-none"
                    required
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Label bank
                  </label>
                  <input
                    type="text"
                    value={selectedBankCode}
                    disabled
                    className="w-full rounded-lg border border-slate-200 bg-slate-100 p-2.5 text-xs font-semibold text-slate-600 cursor-not-allowed"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nomor rekening
                </label>
                <input
                  type="text"
                  placeholder="Contoh: 8830-1928-33"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs font-mono font-semibold text-slate-900 focus:border-orange-700 focus:outline-none"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-700">Atas nama</label>
                  <div className="flex items-center gap-2 text-[11px]">
                    {storeOwner && (
                      <button
                        type="button"
                        onClick={() => setAccountHolder(storeOwner)}
                        className="text-orange-700 hover:underline font-medium cursor-pointer"
                      >
                        Pemilik
                      </button>
                    )}
                    {storeName && (
                      <button
                        type="button"
                        onClick={() => setAccountHolder(storeName)}
                        className="text-orange-700 hover:underline font-medium cursor-pointer"
                      >
                        Toko
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="text"
                  placeholder="Contoh: BUDI SANTOSO"
                  value={accountHolder}
                  onChange={(e) => setAccountHolder(e.target.value.toUpperCase())}
                  className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs font-semibold text-slate-900 focus:border-orange-700 focus:outline-none"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Catatan (opsional)
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Rekening utama kasir"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:border-orange-700 focus:outline-none"
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-white p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-orange-700 focus:ring-orange-700"
              />
              <div>
                <span className="text-xs font-semibold text-slate-900">
                  Jadikan rekening utama
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Akan dipilih paling atas saat pembayaran transfer dibuka.
                </p>
              </div>
            </label>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsEditorOpen(false);
                  setEditingIndex(null);
                }}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-lg bg-orange-700 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-800 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span>{editingIndex !== null ? 'Simpan' : 'Tambahkan'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bank Accounts Grid */}
      {bankAccounts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 py-8 px-4 text-center space-y-2.5">
          <Landmark className="h-7 w-7 text-slate-400 mx-auto" />
          <div>
            <h4 className="text-xs font-semibold text-slate-800">Belum ada rekening terdaftar</h4>
            <p className="text-[11px] text-slate-500 max-w-sm mx-auto mt-1">
              Tambahkan minimal satu rekening agar kasir bisa menerima pembayaran transfer bank.
            </p>
          </div>
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-800 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tambah rekening</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {bankAccounts.map((acc, index) => {
            const badgeClass = getBankBadgeColor(acc.bankName);
            const isConfirmingDelete = confirmDeleteIndex === index;
            return (
              <div
                key={acc.id || index}
                className={`flex flex-col justify-between rounded-xl border p-4 ${
                  acc.isDefault
                    ? 'border-orange-300 bg-orange-50/30'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${badgeClass}`}>
                        {acc.bankName}
                      </span>
                      {acc.isDefault && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-700">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                          <span>Utama</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {!acc.isDefault && (
                        <button
                          type="button"
                          onClick={() => handleSetDefault(index)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                          title="Jadikan utama"
                        >
                          <Star className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditForm(index)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-orange-700 cursor-pointer"
                        title="Ubah rekening"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteIndex(isConfirmingDelete ? null : index)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        title="Hapus rekening"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {isConfirmingDelete && (
                    <div className="mb-3 flex items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-900">
                      <span>Hapus rekening ini?</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteIndex(null)}
                          className="font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(index)}
                          className="font-semibold text-red-700 hover:underline cursor-pointer"
                        >
                          Ya, hapus
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="mb-2.5 flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                    <div className="min-w-0">
                      <span className="block text-[10px] text-slate-500">Nomor rekening</span>
                      <span className="block truncate font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {acc.accountNumber}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(acc.accountNumber)}
                      className="flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      {copiedAccount === acc.accountNumber ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          <span className="text-emerald-700">Disalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="text-xs space-y-0.5">
                    <span className="text-[10px] text-slate-500">Atas nama</span>
                    <p className="font-semibold text-slate-900">{acc.accountHolder}</p>
                    {acc.notes && <p className="text-[11px] text-slate-500">{acc.notes}</p>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Footer Note */}
      <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
        <Building2 className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
        <p className="text-[11px] leading-relaxed">
          Saat kasir memilih <strong className="text-slate-800">Transfer Bank</strong>, rekening utama ({defaultAccount?.bankName || 'BCA'}) akan tampil paling atas beserta tombol salin nomor.
        </p>
      </div>
    </div>
  );
};
