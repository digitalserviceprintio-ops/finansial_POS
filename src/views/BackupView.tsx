import React, { useState, useRef } from 'react';
import {
  Download,
  Upload,
  HardDrive,
  CheckCircle2,
  AlertTriangle,
  FileJson,
  ShieldCheck,
  Copy,
  Check,
  Package,
  ShoppingCart,
  HelpCircle,
  Cloud,
  RotateCcw,
  BookmarkCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BackupData } from '../types';
import { ScheduledBackupCard } from '../components/ScheduledBackupCard';

const SAFETY_SNAPSHOT_KEY = 'delpos_safety_snapshot_v1';

const readSavedSnapshot = (): BackupData | null => {
  try {
    const raw = localStorage.getItem(SAFETY_SNAPSHOT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.data) {
      return parsed as BackupData;
    }
  } catch {
    // Abaikan jika penyimpanan tidak tersedia atau data rusak
  }
  return null;
};

export const BackupView: React.FC = () => {
  const {
    products,
    categories,
    transactions,
    expenses,
    customers,
    storeProfile,
    exportBackupJson,
    restoreBackupJson,
    formatCurrency,
    showToast,
  } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<'auto' | 'manual'>('auto');
  const [copied, setCopied] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedBackup, setParsedBackup] = useState<BackupData | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [restoreMode, setRestoreMode] = useState<'replace' | 'merge'>('replace');
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [savedSnapshot, setSavedSnapshot] = useState<BackupData | null>(() => readSavedSnapshot());
  const [isRollbackConfirmOpen, setIsRollbackConfirmOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const saveSafetySnapshot = (silent = false): boolean => {
    try {
      const snapshot = exportBackupJson();
      localStorage.setItem(SAFETY_SNAPSHOT_KEY, JSON.stringify(snapshot));
      setSavedSnapshot(snapshot);
      if (!silent) {
        showToast('Titik aman berhasil disimpan. Anda bisa kembali ke kondisi ini kapan saja.', 'success');
      }
      return true;
    } catch {
      if (!silent) {
        showToast(
          'Ukuran data cukup besar untuk disimpan di browser. Silakan unduh file JSON sebagai cadangan aman.',
          'warning'
        );
      }
      return false;
    }
  };

  const handleConfirmRollback = () => {
    if (!savedSnapshot) return;
    const result = restoreBackupJson(savedSnapshot, 'replace');
    if (result.success) {
      setIsRollbackConfirmOpen(false);
      showToast('Data toko sudah dikembalikan ke titik aman.', 'success');
    } else {
      showToast(result.message || 'Gagal mengembalikan titik aman.', 'error');
    }
  };

  const totalRevenue = transactions.reduce((sum, t) => sum + (t.total || 0), 0);
  const totalExpenseAmount = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

  const handleDownloadFullBackup = () => {
    const backupObj = exportBackupJson();
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backupObj, null, 2));
    const now = new Date();
    const timestampStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const filename = `DelPOS_Backup_${storeProfile.name.replace(/\s+/g, '_')}_${timestampStr}.json`;

    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', filename);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    showToast(`File cadangan "${filename}" berhasil diunduh.`, 'success');
  };

  const handleDownloadTransactionsOnly = () => {
    const backupObj = {
      app: 'DelPOS',
      type: 'transactions_only',
      version: '1.2.0',
      exportedAt: new Date().toISOString(),
      store: storeProfile,
      summary: {
        totalTransactions: transactions.length,
        totalRevenue,
        totalExpenses: expenses.length,
        totalExpenseAmount,
      },
      data: {
        transactions,
        expenses,
      },
    };

    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backupObj, null, 2));
    const now = new Date();
    const filename = `DelPOS_Transaksi_${now.toISOString().slice(0, 10)}.json`;

    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', filename);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    showToast('Cadangan transaksi dan pengeluaran berhasil diunduh.', 'success');
  };

  const handleDownloadProductsOnly = () => {
    const backupObj = {
      app: 'DelPOS',
      type: 'products_only',
      version: '1.2.0',
      exportedAt: new Date().toISOString(),
      store: storeProfile,
      summary: {
        totalProducts: products.length,
        totalCategories: categories.length,
      },
      data: {
        products,
        categories,
      },
    };

    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backupObj, null, 2));
    const now = new Date();
    const filename = `DelPOS_DaftarProduk_${now.toISOString().slice(0, 10)}.json`;

    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', filename);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    showToast('Cadangan daftar produk dan kategori berhasil diunduh.', 'success');
  };

  const handleCopyJson = () => {
    const backupObj = exportBackupJson();
    navigator.clipboard.writeText(JSON.stringify(backupObj, null, 2));
    setCopied(true);
    showToast('Isi cadangan disalin ke papan klip.', 'success');
    setTimeout(() => setCopied(false), 2500);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processSelectedFile(file);
  };

  const processSelectedFile = (file: File) => {
    setSelectedFile(file);
    setParseError(null);
    setParsedBackup(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);

        if (
          !parsed ||
          typeof parsed !== 'object' ||
          (!parsed.data && !parsed.products && !parsed.transactions)
        ) {
          setParseError('Format file belum sesuai. Pastikan memilih file cadangan JSON dari DelPOS.');
          return;
        }

        const normalizedData: BackupData = {
          app: parsed.app || 'DelPOS',
          version: parsed.version || '1.2.0',
          exportedAt: parsed.exportedAt || new Date().toISOString(),
          exportedTimestamp: parsed.exportedTimestamp || Date.now(),
          store: parsed.store || storeProfile,
          summary: parsed.summary || {
            totalProducts: parsed.data?.products?.length || parsed.products?.length || 0,
            totalCategories: parsed.data?.categories?.length || parsed.categories?.length || 0,
            totalTransactions: parsed.data?.transactions?.length || parsed.transactions?.length || 0,
            totalExpenses: parsed.data?.expenses?.length || parsed.expenses?.length || 0,
            totalCustomers: parsed.data?.customers?.length || parsed.customers?.length || 0,
            totalRevenue:
              parsed.data?.transactions?.reduce((sum: number, t: any) => sum + (t.total || 0), 0) ||
              0,
            totalExpenseAmount:
              parsed.data?.expenses?.reduce((sum: number, e: any) => sum + (e.amount || 0), 0) || 0,
          },
          data: {
            products: parsed.data?.products || parsed.products || [],
            categories: parsed.data?.categories || parsed.categories || [],
            transactions: parsed.data?.transactions || parsed.transactions || [],
            expenses: parsed.data?.expenses || parsed.expenses || [],
            customers: parsed.data?.customers || parsed.customers || [],
          },
        };

        setParsedBackup(normalizedData);
        setIsConfirmModalOpen(true);
      } catch (err: any) {
        setParseError('File JSON gagal dibaca. ' + (err.message || 'Pastikan file tidak rusak.'));
      }
    };
    reader.readAsText(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const handleExecuteRestore = () => {
    if (!parsedBackup) return;

    // Simpan titik aman otomatis sebelum menimpa/menggabungkan data agar bisa dibatalkan dalam 1 klik
    saveSafetySnapshot(true);

    const result = restoreBackupJson(parsedBackup, restoreMode);
    if (result.success) {
      setIsConfirmModalOpen(false);
      setSelectedFile(null);
      setParsedBackup(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div id="backup-view" className="space-y-5 max-w-5xl mx-auto">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Cadangkan & Pulihkan Data
          </h1>
          <p className="text-xs text-slate-600 dark:text-zinc-300 mt-1">
            Simpan salinan data transaksi, produk, dan pengeluaran supaya tetap aman saat ganti perangkat.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadFullBackup}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 dark:bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-600 dark:hover:bg-orange-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Unduh Cadangan</span>
        </button>
      </div>

      {/* Stored Data Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
        <div className="min-w-0 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#15171C] p-3.5 sm:p-4">
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-300 truncate">Transaksi</p>
          <p className="mt-1.5 text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {transactions.length}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 tabular-nums truncate">
            {formatCurrency(totalRevenue)}
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#15171C] p-3.5 sm:p-4">
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-300 truncate">Produk</p>
          <p className="mt-1.5 text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {products.length}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 tabular-nums truncate">
            {categories.length} kategori · {customers.length} pelanggan
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#15171C] p-3.5 sm:p-4">
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-300 truncate">Pengeluaran</p>
          <p className="mt-1.5 text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
            {expenses.length}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 tabular-nums truncate">
            {formatCurrency(totalExpenseAmount)}
          </p>
        </div>

        <div className="min-w-0 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#15171C] p-3.5 sm:p-4">
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-300 truncate">Penyimpanan</p>
          <p className="mt-1.5 text-xs sm:text-sm font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 min-w-0">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span className="truncate">Tersimpan di perangkat</span>
          </p>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 truncate">Format file JSON</p>
        </div>
      </div>

      {/* Quick Snapshot & 1-Click Rollback */}
      <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#15171C] p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <BookmarkCheck className="h-4 w-4 text-orange-600 dark:text-orange-400 shrink-0" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Titik aman &amp; rollback cepat
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
            {savedSnapshot ? (
              <>
                Titik aman terakhir:{' '}
                <strong className="font-semibold text-slate-900 dark:text-white tabular-nums">
                  {new Date(savedSnapshot.exportedAt || savedSnapshot.exportedTimestamp || Date.now()).toLocaleString('id-ID')}
                </strong>{' '}
                ({savedSnapshot.data?.transactions?.length || 0} transaksi · {savedSnapshot.data?.products?.length || 0} produk).
              </>
            ) : (
              'Simpan kondisi data saat ini sebelum memperbarui aplikasi atau memulihkan file, agar bisa kembali dalam 1 klik bila diperlukan.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            id="btn-save-snapshot"
            type="button"
            onClick={() => saveSafetySnapshot(false)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <BookmarkCheck className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />
            <span>{savedSnapshot ? 'Perbarui titik aman' : 'Simpan titik aman'}</span>
          </button>

          {savedSnapshot && (
            <button
              id="btn-rollback-snapshot"
              type="button"
              onClick={() => setIsRollbackConfirmOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-600 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Rollback data</span>
            </button>
          )}
        </div>
      </div>

      {/* Segmented Control */}
      <div className="inline-flex max-w-full overflow-x-auto no-scrollbar items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
        <button
          id="tab-auto-backup"
          type="button"
          onClick={() => setActiveSubTab('auto')}
          className={`inline-flex items-center gap-1.5 py-1.5 px-3.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            activeSubTab === 'auto'
              ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Cloud className="h-3.5 w-3.5" />
          <span>Jadwal otomatis</span>
        </button>

        <button
          id="tab-manual-backup"
          type="button"
          onClick={() => setActiveSubTab('manual')}
          className={`inline-flex items-center gap-1.5 py-1.5 px-3.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            activeSubTab === 'manual'
              ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-xs'
              : 'text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <HardDrive className="h-3.5 w-3.5" />
          <span>Unduh & pulihkan file</span>
        </button>
      </div>

      {/* Subtab 1 */}
      {activeSubTab === 'auto' && <ScheduledBackupCard />}

      {/* Subtab 2 */}
      {activeSubTab === 'manual' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Export */}
            <div className="bg-white dark:bg-[#15171C] rounded-xl border border-slate-200 dark:border-zinc-800 p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="pb-3 border-b border-slate-100 dark:border-zinc-800">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Simpan file cadangan</h2>
                  <p className="text-xs text-slate-600 dark:text-zinc-300 mt-0.5">
                    Pilih bagian data yang ingin diunduh ke komputer atau HP.
                  </p>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                  <button
                    id="btn-backup-full"
                    type="button"
                    onClick={handleDownloadFullBackup}
                    className="w-full flex items-center justify-between gap-3 py-3 text-left hover:bg-slate-50 dark:hover:bg-zinc-800/60 rounded-lg px-2 -mx-2 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 shrink-0">
                        <FileJson className="h-4.5 w-4.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">Semua data (.JSON)</p>
                        <p className="text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                          {transactions.length} transaksi · {products.length} produk · {expenses.length} pengeluaran
                        </p>
                      </div>
                    </div>
                    <Download className="h-4 w-4 text-slate-400 dark:text-zinc-400 shrink-0" />
                  </button>

                  <button
                    id="btn-backup-transactions"
                    type="button"
                    onClick={handleDownloadTransactionsOnly}
                    className="w-full flex items-center justify-between gap-3 py-3 text-left hover:bg-slate-50 dark:hover:bg-zinc-800/60 rounded-lg px-2 -mx-2 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 shrink-0">
                        <ShoppingCart className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">Transaksi & pengeluaran saja</p>
                        <p className="text-[11px] text-slate-500 dark:text-zinc-400">Untuk arsip penjualan dan laporan bulanan</p>
                      </div>
                    </div>
                    <Download className="h-4 w-4 text-slate-400 dark:text-zinc-400 shrink-0" />
                  </button>

                  <button
                    id="btn-backup-products"
                    type="button"
                    onClick={handleDownloadProductsOnly}
                    className="w-full flex items-center justify-between gap-3 py-3 text-left hover:bg-slate-50 dark:hover:bg-zinc-800/60 rounded-lg px-2 -mx-2 transition-colors cursor-pointer"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 shrink-0">
                      <Package className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">Daftar produk & kategori</p>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400">Untuk menyimpan SKU, harga, dan stok</p>
                    </div>
                    <Download className="h-4 w-4 text-slate-400 dark:text-zinc-400 shrink-0" />
                  </button>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between">
                <span className="text-[11px] text-slate-500 dark:text-zinc-400">Butuh teks mentahnya?</span>
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-orange-700 dark:text-orange-300 hover:underline cursor-pointer"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copied ? 'Sudah disalin' : 'Salin JSON'}</span>
                </button>
              </div>
            </div>

            {/* Restore */}
            <div className="bg-white dark:bg-[#15171C] rounded-xl border border-slate-200 dark:border-zinc-800 p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="pb-3 border-b border-slate-100 dark:border-zinc-800">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Pulihkan dari file</h2>
                  <p className="text-xs text-slate-600 dark:text-zinc-300 mt-0.5">
                    Unggah file cadangan JSON untuk mengganti atau menggabungkan data.
                  </p>
                </div>

                <div
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className="border border-dashed border-slate-300 dark:border-zinc-700 hover:border-orange-500 hover:bg-slate-50 dark:hover:bg-zinc-900 rounded-xl p-8 text-center cursor-pointer transition-colors space-y-2"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200">
                    <Upload className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      Pilih file <span className="text-orange-700 dark:text-orange-300">.JSON</span> atau seret ke kotak ini
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                      Isi file akan diperiksa dulu sebelum diterapkan.
                    </p>
                  </div>
                </div>

                {parseError && (
                  <div className="flex items-start gap-2 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/40 p-3 text-xs text-red-700 dark:text-red-300">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{parseError}</span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Anda akan diminta konfirmasi sebelum data diubah.</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-[#181B22] p-4 rounded-xl border border-slate-200 dark:border-zinc-800 flex items-start gap-3">
            <HelpCircle className="h-4 w-4 text-slate-500 dark:text-zinc-400 shrink-0 mt-0.5" />
            <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
              Sebaiknya simpan cadangan setiap akhir minggu atau setelah tutup buku bulanan, lalu
              taruh salinannya di Google Drive atau penyimpanan eksternal supaya mudah dicari bila perlu.
            </p>
          </div>
        </div>
      )}

      {/* Restore Confirmation Modal */}
      {isConfirmModalOpen && parsedBackup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 overflow-y-auto">
          <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-xl bg-white dark:bg-[#15171C] p-5 sm:p-6 border border-slate-200 dark:border-zinc-800 space-y-5 my-auto">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 shrink-0">
                <FileJson className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Konfirmasi pemulihan data</h3>
                <p className="text-xs text-slate-600 dark:text-zinc-300 mt-0.5">
                  Cek ringkasan isi file {selectedFile ? `"${selectedFile.name}"` : ''} sebelum melanjutkan.
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-zinc-800 pb-2">
                <span className="text-slate-600 dark:text-zinc-400">Nama toko</span>
                <strong className="font-semibold text-slate-900 dark:text-white">
                  {parsedBackup.store?.name || storeProfile.name}
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600 dark:text-zinc-400">Dibuat pada</span>
                <span className="font-mono text-slate-800 dark:text-zinc-200 tabular-nums">
                  {new Date(parsedBackup.exportedAt || Date.now()).toLocaleString('id-ID')}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200 dark:border-zinc-800">
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">Transaksi</span>
                  <strong className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                    {parsedBackup.data?.transactions?.length || 0}
                  </strong>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">Produk</span>
                  <strong className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                    {parsedBackup.data?.products?.length || 0}
                  </strong>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">Kategori</span>
                  <strong className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                    {parsedBackup.data?.categories?.length || 0}
                  </strong>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">Pengeluaran</span>
                  <strong className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                    {parsedBackup.data?.expenses?.length || 0}
                  </strong>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-900 dark:text-white">Cara memulihkan</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setRestoreMode('replace')}
                  className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    restoreMode === 'replace'
                      ? 'border-orange-600 bg-orange-50/60 dark:bg-orange-950/50'
                      : 'border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800'
                  }`}
                >
                  <strong className="text-xs font-semibold text-slate-900 dark:text-white block">
                    Ganti semua data
                  </strong>
                  <span className="text-[11px] text-slate-600 dark:text-zinc-300 mt-0.5 block">
                    Data saat ini akan diganti dengan isi file cadangan.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setRestoreMode('merge')}
                  className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    restoreMode === 'merge'
                      ? 'border-orange-600 bg-orange-50/60 dark:bg-orange-950/50'
                      : 'border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800'
                  }`}
                >
                  <strong className="text-xs font-semibold text-slate-900 dark:text-white block">
                    Gabungkan data
                  </strong>
                  <span className="text-[11px] text-slate-600 dark:text-zinc-300 mt-0.5 block">
                    Tambahkan data baru tanpa menghapus yang sudah ada.
                  </span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setIsConfirmModalOpen(false)}
                className="rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2 text-xs font-medium text-slate-800 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                id="btn-confirm-restore"
                type="button"
                onClick={handleExecuteRestore}
                className="inline-flex items-center gap-1.5 rounded-lg bg-orange-700 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-800 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Pulihkan Data</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rollback Confirmation Modal */}
      {isRollbackConfirmOpen && savedSnapshot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 overflow-y-auto">
          <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-xl bg-white dark:bg-[#15171C] p-5 sm:p-6 border border-slate-200 dark:border-zinc-800 space-y-4 my-auto">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 shrink-0">
                <RotateCcw className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Kembalikan data ke titik aman?
                </h3>
                <p className="text-xs text-slate-600 dark:text-zinc-300 mt-1 leading-relaxed">
                  Data transaksi, produk, kategori, pelanggan, pengeluaran, dan profil toko akan
                  dikembalikan ke kondisi{' '}
                  <strong className="font-semibold text-slate-900 dark:text-white tabular-nums">
                    {new Date(savedSnapshot.exportedAt || savedSnapshot.exportedTimestamp || Date.now()).toLocaleString('id-ID')}
                  </strong>.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 p-3 text-xs">
              <div>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">Transaksi</span>
                <strong className="font-semibold text-slate-900 dark:text-white tabular-nums">
                  {savedSnapshot.data?.transactions?.length || 0}
                </strong>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">Produk</span>
                <strong className="font-semibold text-slate-900 dark:text-white tabular-nums">
                  {savedSnapshot.data?.products?.length || 0}
                </strong>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">Kategori</span>
                <strong className="font-semibold text-slate-900 dark:text-white tabular-nums">
                  {savedSnapshot.data?.categories?.length || 0}
                </strong>
              </div>
              <div>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400 block">Pengeluaran</span>
                <strong className="font-semibold text-slate-900 dark:text-white tabular-nums">
                  {savedSnapshot.data?.expenses?.length || 0}
                </strong>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
              <button
                type="button"
                onClick={() => setIsRollbackConfirmOpen(false)}
                className="rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2 text-xs font-medium text-slate-800 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                id="btn-confirm-rollback"
                type="button"
                onClick={handleConfirmRollback}
                className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Ya, rollback sekarang</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
