import React, { useState } from 'react';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Search,
  Calendar,
  Filter,
  DollarSign,
  TrendingUp,
  Download,
  Trash2,
  Receipt,
  FileSpreadsheet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MagneticButton } from '../components/ui/MagneticButton';
import { ExportAccountingModal } from '../components/modals/ExportAccountingModal';

interface CashflowViewProps {
  onOpenAddExpenseModal: () => void;
}

export const CashflowView: React.FC<CashflowViewProps> = ({ onOpenAddExpenseModal }) => {
  const {
    transactions,
    expenses,
    deleteExpense,
    formatCurrency,
    showToast,
    setCurrentTab,
    setReportSubTab,
  } = useApp();

  const [filterType, setFilterType] = useState<'all' | 'in' | 'out'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Cash In calculation
  const completedTrx = transactions.filter((t) => t.status === 'Selesai');
  const totalCashIn = completedTrx.reduce((acc, t) => acc + t.total, 0);
  const totalCashOut = expenses.reduce((acc, e) => acc + e.amount, 0);
  const netCashBalance = totalCashIn - totalCashOut;

  // Combine transactions (Cash In) and expenses (Cash Out) into a single chronological ledger
  const inEntries = completedTrx.map((t) => ({
    id: t.id,
    date: `${t.date} - ${t.time}`,
    timestamp: t.timestamp,
    title: `Penjualan ${t.orderNumber}`,
    subtitle: t.customer?.name || 'Pelanggan Umum',
    category: 'Penjualan POS',
    type: 'in' as const,
    amount: t.total,
    method: t.paymentMethod,
  }));

  const outEntries = expenses.map((e) => ({
    id: e.id,
    date: `${e.date} - ${e.time}`,
    timestamp: e.timestamp,
    title: e.description,
    subtitle: e.recipient || e.refNumber,
    category: e.category,
    type: 'out' as const,
    amount: e.amount,
    method: 'Kas Tunai / Bank',
  }));

  const combinedLedger = [...inEntries, ...outEntries]
    .sort((a, b) => b.timestamp - a.timestamp)
    .filter((item) => {
      const matchesType =
        filterType === 'all' ||
        (filterType === 'in' && item.type === 'in') ||
        (filterType === 'out' && item.type === 'out');
      const matchesSearch =
        item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.subtitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.category.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesType && matchesSearch;
    });

  return (
    <div id="cashflow-view" className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-50 tracking-tight">
            Arus Kas
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 mt-0.5">
            Buku kas harian dan posisi likuiditas usaha.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="btn-export-cashflow"
            onClick={() => setIsExportModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-white/[0.06] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.12] transition-colors cursor-pointer whitespace-nowrap"
            title="Ekspor Buku Kas Akuntansi (CSV / Excel Rapi)"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-300" />
            <span>Ekspor CSV</span>
          </button>
          <button
            onClick={() => {
              setCurrentTab('reports');
              setReportSubTab('profit_loss');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-white/[0.06] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.12] transition-colors cursor-pointer whitespace-nowrap"
          >
            <TrendingUp className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-300" />
            <span>Laba Rugi</span>
          </button>
          <MagneticButton
            id="btn-catat-beban"
            type="button"
            onClick={onOpenAddExpenseModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Catat Pengeluaran</span>
          </MagneticButton>
        </div>
      </div>

      {/* 3 Metric Strip (Unified White Light / Matte Carbon Dark) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 matte-card rounded-2xl overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-white/10">
        <div className="min-w-0 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-zinc-300 truncate">Total kas masuk</p>
          <p className="text-lg sm:text-xl lg:text-2xl font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-300 mt-1 truncate">
            +{formatCurrency(totalCashIn)}
          </p>
          <p className="text-xs text-slate-400 dark:text-zinc-400 mt-0.5 tabular-nums truncate">{completedTrx.length} transaksi penjualan</p>
        </div>

        <div className="min-w-0 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-zinc-300 truncate">Total kas keluar</p>
          <p className="text-lg sm:text-xl lg:text-2xl font-semibold font-mono tabular-nums text-rose-600 dark:text-rose-300 mt-1 truncate">
            -{formatCurrency(totalCashOut)}
          </p>
          <p className="text-xs text-slate-400 dark:text-zinc-400 mt-0.5 tabular-nums truncate">{expenses.length} catatan beban</p>
        </div>

        <div className="min-w-0 p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-zinc-300 truncate">Saldo akhir kas</p>
          <p
            className={`text-lg sm:text-xl lg:text-2xl font-semibold font-mono tabular-nums mt-1 truncate ${
              netCashBalance >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600 dark:text-rose-300'
            }`}
          >
            {formatCurrency(netCashBalance)}
          </p>
          <p className={`text-xs font-medium mt-0.5 truncate ${netCashBalance >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'}`}>
            {netCashBalance >= 0 ? 'Likuiditas aman' : 'Defisit kas'}
          </p>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="matte-surface rounded-2xl overflow-hidden">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-b border-slate-100 dark:border-white/[0.08]">
          <div className="inline-flex max-w-full overflow-x-auto no-scrollbar items-center gap-0.5 bg-slate-100 dark:bg-white/[0.08] p-0.5 rounded-lg w-fit">
            <button
              onClick={() => setFilterType('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                filterType === 'all'
                  ? 'bg-white dark:bg-[#1B1E25] text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Semua ({combinedLedger.length})
            </button>
            <button
              onClick={() => setFilterType('in')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filterType === 'in'
                  ? 'bg-white dark:bg-[#1B1E25] text-emerald-700 dark:text-emerald-300 shadow-2xs'
                  : 'text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Kas masuk
            </button>
            <button
              onClick={() => setFilterType('out')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                filterType === 'out'
                  ? 'bg-white dark:bg-[#1B1E25] text-rose-700 dark:text-rose-300 shadow-2xs'
                  : 'text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Kas keluar
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 dark:text-zinc-400" />
            <input
              type="text"
              placeholder="Cari buku kas..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-white/[0.06] py-1.5 pl-8 pr-3 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15"
            />
          </div>
        </div>

        {/* Ledger List */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-white/[0.04] text-slate-600 dark:text-zinc-300">
                <th className="py-2.5 px-4 font-medium">Tanggal & waktu</th>
                <th className="py-2.5 px-4 font-medium">Keterangan</th>
                <th className="py-2.5 px-4 font-medium">Kategori</th>
                <th className="py-2.5 px-4 font-medium">Metode</th>
                <th className="py-2.5 px-4 font-medium text-right">Nominal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.07]">
              {combinedLedger.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.04]">
                  <td className="py-3 px-4 text-slate-600 dark:text-zinc-300 font-mono tabular-nums whitespace-nowrap">{entry.date}</td>
                  <td className="py-3 px-4">
                    <p className="font-medium text-slate-900 dark:text-slate-50">{entry.title}</p>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-300">{entry.subtitle}</p>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`text-xs font-medium ${entry.type === 'in' ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>
                      {entry.category}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-700 dark:text-zinc-200">{entry.method}</td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-xs sm:text-sm tabular-nums whitespace-nowrap">
                    <span className={entry.type === 'in' ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}>
                      {entry.type === 'in' ? '+' : '-'}
                      {formatCurrency(entry.amount)}
                    </span>
                  </td>
                </tr>
              ))}
              {combinedLedger.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-xs text-slate-500 dark:text-zinc-300">
                    Tidak ada catatan arus kas yang sesuai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Accounting CSV & Excel Export Modal */}
      <ExportAccountingModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        defaultReportType="cashflow_ledger"
      />
    </div>
  );
};
