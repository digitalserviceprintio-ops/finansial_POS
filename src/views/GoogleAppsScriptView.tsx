import React, { useState } from 'react';
import {
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  RefreshCw,
  Database,
  ArrowRight,
  Layers,
  Receipt,
  Package,
  Wallet,
  Clock,
  Trash2,
  HelpCircle,
  SlidersHorizontal,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEFAULT_GOOGLE_APPS_SCRIPT_CODE } from '../utils/googleAppsScript';
import { APP_CONFIG } from '../utils/appConfig';
import { BrandLottieLoader } from '../components/brand/BrandLottieLoader';

export const GoogleAppsScriptView: React.FC = () => {
  const {
    googleSheetsConfig,
    updateGoogleSheetsConfig,
    googleSheetsSyncLogs,
    syncAllToGoogleSheets,
    testGoogleSheetsConnection,
    clearGoogleSheetsLogs,
    products,
    transactions,
    expenses,
    customerOrders,
    showToast,
  } = useApp();

  const [inputUrl, setInputUrl] = useState(googleSheetsConfig.webAppUrl || '');
  const [activeSubTab, setActiveSubTab] = useState<'config' | 'guide' | 'code' | 'logs'>('config');
  const [isTesting, setIsTesting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  const handleSaveConfig = () => {
    updateGoogleSheetsConfig({
      webAppUrl: inputUrl.trim(),
      enabled: inputUrl.trim().length > 0,
    });
  };

  const handleTestConnection = async () => {
    if (!inputUrl.trim()) {
      showToast('Masukkan alamat Web App URL terlebih dahulu.', 'warning');
      return;
    }
    setIsTesting(true);
    updateGoogleSheetsConfig({ webAppUrl: inputUrl.trim(), enabled: true });
    const res = await testGoogleSheetsConnection();
    setIsTesting(false);
    if (res.success) {
      showToast(res.message, 'success');
    } else {
      showToast(res.message, 'error');
    }
  };

  const handleSyncAll = async () => {
    setIsSyncing(true);
    await syncAllToGoogleSheets();
    setIsSyncing(false);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(DEFAULT_GOOGLE_APPS_SCRIPT_CODE);
    setIsCopied(true);
    showToast('Kode Code.gs sudah disalin.', 'success');
    setTimeout(() => setIsCopied(false), 2500);
  };

  const isConnected = !!googleSheetsConfig.webAppUrl && googleSheetsConfig.lastSyncStatus === 'success';

  const tabs: Array<{ id: 'config' | 'guide' | 'code' | 'logs'; label: string; icon: React.ReactNode }> = [
    { id: 'config', label: 'Pengaturan', icon: <SlidersHorizontal className="h-3.5 w-3.5" /> },
    { id: 'guide', label: 'Panduan', icon: <HelpCircle className="h-3.5 w-3.5" /> },
    { id: 'code', label: 'Kode Script', icon: <Copy className="h-3.5 w-3.5" /> },
    { id: 'logs', label: `Riwayat (${googleSheetsSyncLogs.length})`, icon: <Clock className="h-3.5 w-3.5" /> },
  ];

  const syncRules = [
    {
      key: 'autoSyncTransactions' as const,
      enabled: googleSheetsConfig.autoSyncTransactions,
      title: 'Transaksi kasir',
      subtitle: 'Tercatat ke sheet Transaksi_Penjualan',
      icon: <Receipt className="h-4 w-4 text-slate-600" />,
    },
    {
      key: 'autoSyncProducts' as const,
      enabled: googleSheetsConfig.autoSyncProducts,
      title: 'Produk dan stok',
      subtitle: 'Tercatat ke sheet Master_Produk',
      icon: <Package className="h-4 w-4 text-slate-600" />,
    },
    {
      key: 'autoSyncExpenses' as const,
      enabled: googleSheetsConfig.autoSyncExpenses,
      title: 'Pengeluaran kas',
      subtitle: 'Tercatat ke sheet Biaya_Operasional',
      icon: <Wallet className="h-4 w-4 text-slate-600" />,
    },
    {
      key: 'autoSyncOrders' as const,
      enabled: googleSheetsConfig.autoSyncOrders,
      title: 'Antrian pesanan',
      subtitle: 'Tercatat ke sheet Antrian_Pesanan',
      icon: <Layers className="h-4 w-4 text-slate-600" />,
    },
  ];

  return (
    <div className="space-y-5 pb-12 max-w-5xl mx-auto">
      {/* Header */}
      <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#15171C] p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-orange-700 dark:text-orange-300">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                Google Spreadsheet
              </h1>
              <p className="text-xs text-slate-600 dark:text-zinc-300 mt-0.5">
                Catat transaksi, produk, biaya, dan antrian pesanan langsung ke Google Sheets lewat Apps Script.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-medium shrink-0">
            <span
              className={`h-2 w-2 rounded-full ${
                isConnected ? 'bg-emerald-600 dark:bg-emerald-400' : 'bg-amber-500'
              }`}
            />
            <span className={isConnected ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-zinc-300'}>
              {isConnected ? 'Terhubung' : 'Belum terhubung'}
            </span>
          </div>
        </div>

        {/* Sub-navigation */}
        <div className="mt-5 flex max-w-full overflow-x-auto no-scrollbar gap-1 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-900 p-1 w-fit">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id)}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeSubTab === tab.id
                  ? 'bg-white dark:bg-zinc-800 text-orange-700 dark:text-white border border-slate-200 dark:border-zinc-700'
                  : 'text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white border border-transparent'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Config Tab */}
      {activeSubTab === 'config' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            {/* Connection Card */}
            <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#15171C] p-5">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-slate-600 dark:text-zinc-300" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Alamat Web App Apps Script
                </h2>
              </div>
              <p className="text-xs text-slate-600 dark:text-zinc-300 mt-1">
                Tempel URL Web App hasil deploy dari Google Apps Script agar data bisa dikirim ke spreadsheet Anda.
              </p>

              <div className="mt-4 space-y-2">
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-200">
                  URL Web App (berakhiran /exec)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={inputUrl}
                    onChange={(e) => setInputUrl(e.target.value)}
                    placeholder="https://script.google.com/macros/s/.../exec"
                    className="flex-1 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-400 focus:border-orange-700 focus:outline-none"
                  />
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleSaveConfig}
                      className="rounded-lg bg-slate-900 dark:bg-white px-3.5 py-2 text-xs font-semibold text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-zinc-200 whitespace-nowrap cursor-pointer"
                    >
                      Simpan
                    </button>
                    <button
                      type="button"
                      disabled={isTesting || !inputUrl.trim()}
                      onClick={handleTestConnection}
                      className="flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-600 dark:hover:bg-orange-400 disabled:opacity-50 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      {isTesting ? (
                        <BrandLottieLoader size="xs" variant="white" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" />
                      )}
                      <span>{isTesting ? 'Menguji...' : 'Tes koneksi'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {googleSheetsConfig.lastSyncTimestamp && (
                <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    {googleSheetsConfig.lastSyncStatus === 'success' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                    )}
                    <span className="text-slate-700 truncate">
                      Terakhir: <strong className="text-slate-900">{googleSheetsConfig.lastSyncMessage || 'OK'}</strong>
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                    {new Date(googleSheetsConfig.lastSyncTimestamp).toLocaleTimeString('id-ID')} WIB
                  </span>
                </div>
              )}
            </div>

            {/* Auto-Sync Rules */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-bold text-slate-900">
                Kirim otomatis saat ada perubahan
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Pilih data di {APP_CONFIG.brand} yang ingin langsung dicatat ke spreadsheet tanpa ekspor manual.
              </p>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {syncRules.map((rule) => (
                  <button
                    key={rule.key}
                    type="button"
                    onClick={() =>
                      updateGoogleSheetsConfig({
                        [rule.key]: !rule.enabled,
                      })
                    }
                    className={`flex items-center justify-between gap-3 rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                      rule.enabled
                        ? 'border-orange-200 bg-orange-50/60'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white">
                        {rule.icon}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">{rule.title}</p>
                        <p className="text-[11px] text-slate-500 truncate">{rule.subtitle}</p>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${
                        rule.enabled ? 'text-orange-700' : 'text-slate-500'
                      }`}
                    >
                      {rule.enabled ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-5">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-bold text-slate-900">
                Kirim semua data sekarang
              </h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                Kirim seluruh data saat ini (<span className="tabular-nums font-medium text-slate-900">{products.length}</span> produk,{' '}
                <span className="tabular-nums font-medium text-slate-900">{transactions.length}</span> transaksi, dan{' '}
                <span className="tabular-nums font-medium text-slate-900">{expenses.length}</span> catatan biaya) ke spreadsheet.
              </p>

              <button
                type="button"
                disabled={isSyncing || !inputUrl.trim()}
                onClick={handleSyncAll}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-orange-700 py-2.5 text-xs font-semibold text-white hover:bg-orange-800 disabled:opacity-50 cursor-pointer"
              >
                {isSyncing ? (
                  <BrandLottieLoader size="xs" variant="white" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                <span>{isSyncing ? 'Mengirim data...' : 'Sinkronkan sekarang'}</span>
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Daftar sheet yang dibuat
              </h3>
              <div className="mt-3 divide-y divide-slate-100 text-xs">
                <div className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-slate-800">1. Transaksi_Penjualan</span>
                  <span className="text-[11px] text-slate-500 tabular-nums">{transactions.length} baris</span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-slate-800">2. Master_Produk</span>
                  <span className="text-[11px] text-slate-500 tabular-nums">{products.length} produk</span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-slate-800">3. Biaya_Operasional</span>
                  <span className="text-[11px] text-slate-500 tabular-nums">{expenses.length} baris</span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-slate-800">4. Antrian_Pesanan</span>
                  <span className="text-[11px] text-slate-500 tabular-nums">{customerOrders.length} pesanan</span>
                </div>
                <div className="flex items-center justify-between py-2.5">
                  <span className="font-medium text-slate-800">5. Ringkasan_Bisnis</span>
                  <span className="text-[11px] text-slate-500">Rumus otomatis</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Guide Tab */}
      {activeSubTab === 'guide' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
          <div className="border-b border-slate-200 pb-4">
            <h2 className="text-base font-bold text-slate-900">
              Cara menghubungkan {APP_CONFIG.brand} ke Google Spreadsheet
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Ikuti empat langkah berikut untuk membuat penghubung Google Apps Script.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                num: '1',
                title: 'Buka Spreadsheet dan Apps Script',
                body: (
                  <>
                    Buat Google Spreadsheet baru di browser Anda, lalu buka menu <strong>Ekstensi</strong> &gt; <strong>Apps Script</strong>.
                  </>
                ),
              },
              {
                num: '2',
                title: 'Tempel kode Code.gs',
                body: (
                  <>
                    Buka tab <strong>Kode Script</strong> di halaman ini, salin seluruh isinya, lalu tempel ke editor Apps Script menggantikan kode yang ada.
                  </>
                ),
              },
              {
                num: '3',
                title: 'Deploy sebagai Aplikasi Web',
                body: (
                  <>
                    Klik <strong>Deploy</strong> &gt; <strong>Deployment baru</strong>, pilih jenis <strong>Aplikasi Web</strong>, lalu atur akses ke <strong>Siapa saja (Anyone)</strong>.
                  </>
                ),
              },
              {
                num: '4',
                title: 'Masukkan URL ke halaman ini',
                body: (
                  <>
                    Salin URL Web App yang berakhiran <code className="font-mono text-slate-800">/exec</code>, tempel di tab Pengaturan, lalu klik <strong>Tes koneksi</strong>.
                  </>
                ),
              },
            ].map((step) => (
              <div key={step.num} className="flex gap-3.5 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-orange-700 text-xs font-bold text-white tabular-nums">
                  {step.num}
                </div>
                <div className="space-y-1">
                  <h3 className="text-xs font-bold text-slate-900">{step.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{step.body}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setActiveSubTab('code')}
              className="flex items-center gap-2 rounded-lg bg-orange-700 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-800 whitespace-nowrap cursor-pointer"
            >
              <span>Lihat kode Code.gs</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Code Tab */}
      {activeSubTab === 'code' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Kode Google Apps Script (Code.gs)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Salin seluruh kode ini dan tempel ke editor Apps Script spreadsheet Anda.
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyCode}
              className="flex items-center justify-center gap-2 rounded-lg bg-orange-700 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{isCopied ? 'Tersalin' : 'Salin kode'}</span>
            </button>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-950 p-4 font-mono text-xs text-slate-200 overflow-x-auto max-h-[500px]">
            <pre className="whitespace-pre">{DEFAULT_GOOGLE_APPS_SCRIPT_CODE}</pre>
          </div>
        </div>
      )}

      {/* Logs Tab */}
      {activeSubTab === 'logs' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Riwayat sinkronisasi</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Catatan setiap data yang dikirim ke Google Spreadsheet.
              </p>
            </div>

            {googleSheetsSyncLogs.length > 0 && (
              <button
                type="button"
                onClick={clearGoogleSheetsLogs}
                className="flex items-center gap-1.5 text-xs font-semibold text-red-700 hover:text-red-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Hapus riwayat</span>
              </button>
            )}
          </div>

          {googleSheetsSyncLogs.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              <Clock className="h-7 w-7 mx-auto mb-2 text-slate-400" />
              <p className="text-xs font-medium">Belum ada riwayat sinkronisasi.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {googleSheetsSyncLogs.map((log) => (
                <div key={log.id} className="py-3 flex items-start justify-between gap-4 text-xs">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[11px] font-semibold ${
                          log.status === 'SUCCESS' ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {log.action}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="font-semibold text-slate-900">{log.summary}</span>
                    </div>
                    {log.details && <p className="text-slate-500 text-[11px]">{log.details}</p>}
                  </div>
                  <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                    {new Date(log.timestamp).toLocaleTimeString('id-ID')} WIB
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
