import React, { useState, useMemo } from 'react';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  FileSpreadsheet,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Trash2,
  FileText,
  Filter,
  ShoppingBag,
  Receipt,
  RotateCcw,
  PackageOpen,
  Info,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ReportSubTab } from '../types';
import { MagneticButton } from '../components/ui/MagneticButton';
import { ExportAccountingModal } from '../components/modals/ExportAccountingModal';
import { ExportPdfModal } from '../components/modals/ExportPdfModal';
import { AccountingReportType } from '../utils/accountingExport';
import { INDONESIAN_MONTHS, isDateInRange, normalizeDateToISO } from '../utils/dateUtils';

interface FinanceReportViewProps {
  onOpenAddExpenseModal: () => void;
}

export const FinanceReportView: React.FC<FinanceReportViewProps> = ({ onOpenAddExpenseModal }) => {
  const {
    reportSubTab,
    setReportSubTab,
    transactions,
    expenses,
    deleteExpense,
    products,
    formatCurrency,
  } = useApp();

  // Modals state
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);

  // Filter mode state: 'month' (per bulan spesifik) atau 'all' (semua periode)
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0-indexed (0 = Jan, 8 = Sep)

  const [filterMode, setFilterMode] = useState<'month' | 'all'>('month');
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth);
  const [onlyShowSoldProducts, setOnlyShowSoldProducts] = useState<boolean>(false);

  // Extract all available years from transactions, expenses, and current year
  const availableYears = useMemo(() => {
    const yearsSet = new Set<number>([currentYear, currentYear - 1]);
    transactions.forEach((t) => {
      const iso = normalizeDateToISO(t.date, t.timestamp);
      if (iso) {
        const y = parseInt(iso.slice(0, 4), 10);
        if (!isNaN(y)) yearsSet.add(y);
      }
    });
    expenses.forEach((e) => {
      const iso = normalizeDateToISO(e.date, e.timestamp);
      if (iso) {
        const y = parseInt(iso.slice(0, 4), 10);
        if (!isNaN(y)) yearsSet.add(y);
      }
    });
    return Array.from(yearsSet).sort((a, b) => b - a);
  }, [transactions, expenses, currentYear]);

  // Compute date range for selected month
  const {
    startISO,
    endISO,
    monthLabel,
    periodDescription,
    isCurrentMonth,
    isPreviousMonth,
    daysInMonth,
  } = useMemo(() => {
    if (filterMode === 'all') {
      return {
        startISO: undefined,
        endISO: undefined,
        monthLabel: 'Semua Periode',
        periodDescription: 'Seluruh riwayat transaksi & pengeluaran operasional',
        isCurrentMonth: false,
        isPreviousMonth: false,
        daysInMonth: 0,
      };
    }

    const y = selectedYear;
    const m = selectedMonth;
    const lastDay = new Date(y, m + 1, 0).getDate();
    const pad = (n: number) => String(n).padStart(2, '0');
    const start = `${y}-${pad(m + 1)}-01`;
    const end = `${y}-${pad(m + 1)}-${pad(lastDay)}`;
    const mName = INDONESIAN_MONTHS[m] || 'Bulan';
    const label = `${mName} ${y}`;
    const desc = `01 ${mName.slice(0, 3)} ${y} s/d ${lastDay} ${mName.slice(0, 3)} ${y}`;

    const isCurr = y === currentYear && m === currentMonth;
    const prevDate = new Date(currentYear, currentMonth - 1, 1);
    const isPrev = y === prevDate.getFullYear() && m === prevDate.getMonth();

    return {
      startISO: start,
      endISO: end,
      monthLabel: label,
      periodDescription: desc,
      isCurrentMonth: isCurr,
      isPreviousMonth: isPrev,
      daysInMonth: lastDay,
    };
  }, [filterMode, selectedYear, selectedMonth, currentYear, currentMonth]);

  // Filter handlers
  const handlePrevMonth = () => {
    setFilterMode('month');
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    setFilterMode('month');
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const handleSelectThisMonth = () => {
    setFilterMode('month');
    setSelectedYear(currentYear);
    setSelectedMonth(currentMonth);
  };

  const handleSelectLastMonth = () => {
    setFilterMode('month');
    const prevDate = new Date(currentYear, currentMonth - 1, 1);
    setSelectedYear(prevDate.getFullYear());
    setSelectedMonth(prevDate.getMonth());
  };

  // Filtered transactions & expenses based on selected month
  const completedTrx = useMemo(() => {
    return transactions.filter((t) => {
      if (t.status !== 'Selesai') return false;
      if (filterMode === 'all') return true;
      return isDateInRange(t.date, t.timestamp, startISO, endISO);
    });
  }, [transactions, filterMode, startISO, endISO]);

  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => {
      if (filterMode === 'all') return true;
      return isDateInRange(e.date, e.timestamp, startISO, endISO);
    });
  }, [expenses, filterMode, startISO, endISO]);

  // Calculations for Arus Kas & P&L
  const totalCashIn = useMemo(() => completedTrx.reduce((acc, t) => acc + t.total, 0), [completedTrx]);
  const totalRevenue = useMemo(() => completedTrx.reduce((acc, t) => acc + t.subtotal, 0), [completedTrx]);
  const totalCashOut = useMemo(() => filteredExpenses.reduce((acc, e) => acc + e.amount, 0), [filteredExpenses]);
  const netCashFlow = totalCashIn - totalCashOut;

  // COGS / HPP estimation based on transactions items in this period
  const totalHPP = useMemo(() => {
    return completedTrx.reduce((acc, t) => {
      return (
        acc +
        t.items.reduce((itemAcc, item) => {
          const prod = products.find((p) => p.id === item.productId);
          const buyPrice = prod ? prod.purchasePrice : item.price * 0.6;
          return itemAcc + buyPrice * item.quantity;
        }, 0)
      );
    }, 0);
  }, [completedTrx, products]);

  const grossProfit = totalRevenue - totalHPP;
  const grossMarginPercent = totalRevenue > 0 ? Math.round((grossProfit / totalRevenue) * 100) : 0;
  const netProfit = grossProfit - totalCashOut;
  const netMarginPercent = totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 100) : 0;

  // Operational metrics
  const totalUnitsSold = useMemo(() => {
    return completedTrx.reduce(
      (acc, t) => acc + t.items.reduce((iAcc, item) => iAcc + item.quantity, 0),
      0
    );
  }, [completedTrx]);

  const avgBasketSize = completedTrx.length > 0 ? Math.round(totalRevenue / completedTrx.length) : 0;

  // Month-over-Month (MoM) Comparison with previous month
  const momStats = useMemo(() => {
    if (filterMode === 'all') return null;

    const prevMonthIdx = selectedMonth === 0 ? 11 : selectedMonth - 1;
    const prevYearVal = selectedMonth === 0 ? selectedYear - 1 : selectedYear;
    const lastDayPrev = new Date(prevYearVal, prevMonthIdx + 1, 0).getDate();
    const pad = (n: number) => String(n).padStart(2, '0');
    const prevStart = `${prevYearVal}-${pad(prevMonthIdx + 1)}-01`;
    const prevEnd = `${prevYearVal}-${pad(prevMonthIdx + 1)}-${pad(lastDayPrev)}`;

    const prevCompletedTrx = transactions.filter(
      (t) => t.status === 'Selesai' && isDateInRange(t.date, t.timestamp, prevStart, prevEnd)
    );
    const prevExpensesList = expenses.filter((e) =>
      isDateInRange(e.date, e.timestamp, prevStart, prevEnd)
    );

    const prevRevenue = prevCompletedTrx.reduce((acc, t) => acc + t.subtotal, 0);
    const prevCashOut = prevExpensesList.reduce((acc, e) => acc + e.amount, 0);
    const prevHPP = prevCompletedTrx.reduce((acc, t) => {
      return (
        acc +
        t.items.reduce((itemAcc, item) => {
          const prod = products.find((p) => p.id === item.productId);
          const buyPrice = prod ? prod.purchasePrice : item.price * 0.6;
          return itemAcc + buyPrice * item.quantity;
        }, 0)
      );
    }, 0);
    const prevGrossProfit = prevRevenue - prevHPP;
    const prevNetProfit = prevGrossProfit - prevCashOut;

    const revDiffPercent =
      prevRevenue > 0 ? Math.round(((totalRevenue - prevRevenue) / prevRevenue) * 100) : null;

    const netProfitDiffPercent =
      prevNetProfit !== 0
        ? Math.round(((netProfit - prevNetProfit) / Math.abs(prevNetProfit)) * 100)
        : null;

    const expenseDiffPercent =
      prevCashOut > 0 ? Math.round(((totalCashOut - prevCashOut) / prevCashOut) * 100) : null;

    const trxCountDiffPercent =
      prevCompletedTrx.length > 0
        ? Math.round(((completedTrx.length - prevCompletedTrx.length) / prevCompletedTrx.length) * 100)
        : null;

    const prevMonthName = INDONESIAN_MONTHS[prevMonthIdx] || 'Bulan';

    return {
      prevRevenue,
      prevCashOut,
      prevNetProfit,
      prevTrxCount: prevCompletedTrx.length,
      revDiffPercent,
      netProfitDiffPercent,
      expenseDiffPercent,
      trxCountDiffPercent,
      prevLabel: `${prevMonthName.slice(0, 3)} ${prevYearVal}`,
    };
  }, [
    filterMode,
    selectedMonth,
    selectedYear,
    transactions,
    expenses,
    products,
    totalRevenue,
    totalCashOut,
    netProfit,
    completedTrx.length,
  ]);

  // Expense breakdown by category for this period
  const expenseCategories = [
    'Bahan Baku',
    'Gaji Karyawan',
    'Utilitas',
    'Pemasaran',
    'Sewa Tempat',
    'Operasional',
    'Lainnya',
  ] as const;

  const expenseBreakdown = useMemo(() => {
    return expenseCategories.map((cat) => {
      const totalForCat = filteredExpenses
        .filter((e) => e.category === cat)
        .reduce((sum, e) => sum + e.amount, 0);
      const percentage = totalCashOut > 0 ? Math.round((totalForCat / totalCashOut) * 100) : 0;
      return {
        category: cat,
        amount: totalForCat,
        percentage,
      };
    });
  }, [filteredExpenses, totalCashOut]);

  // Product sales aggregated specifically for this filtered period
  const productSalesPerformance = useMemo(() => {
    const itemMap = new Map<string, { quantity: number; revenue: number; hpp: number }>();

    completedTrx.forEach((trx) => {
      trx.items.forEach((item) => {
        const existing = itemMap.get(item.productId) || { quantity: 0, revenue: 0, hpp: 0 };
        const prod = products.find((p) => p.id === item.productId);
        const buyPrice = prod ? prod.purchasePrice : item.price * 0.6;
        existing.quantity += item.quantity;
        existing.revenue += item.price * item.quantity;
        existing.hpp += buyPrice * item.quantity;
        itemMap.set(item.productId, existing);
      });
    });

    const list = products.map((prod) => {
      const stats = itemMap.get(prod.id) || { quantity: 0, revenue: 0, hpp: 0 };
      const soldInPeriod = stats.quantity;
      const omzetInPeriod = stats.revenue;
      const profitInPeriod = omzetInPeriod - stats.hpp;
      const contribution = totalRevenue > 0 ? Math.round((omzetInPeriod / totalRevenue) * 100) : 0;

      return {
        ...prod,
        periodSoldCount: soldInPeriod,
        periodOmzet: omzetInPeriod,
        periodProfit: profitInPeriod,
        contribution,
      };
    });

    // Sort by revenue descending
    const sorted = list.sort((a, b) => b.periodOmzet - a.periodOmzet);

    if (onlyShowSoldProducts) {
      return sorted.filter((p) => p.periodSoldCount > 0);
    }
    return sorted;
  }, [completedTrx, products, totalRevenue, onlyShowSoldProducts]);

  const activeSoldProductsCount = useMemo(() => {
    return productSalesPerformance.filter((p) => p.periodSoldCount > 0).length;
  }, [productSalesPerformance]);

  const getAccountingTypeForSubTab = (): AccountingReportType => {
    if (reportSubTab === 'cashflow') return 'cashflow_ledger';
    if (reportSubTab === 'profit_loss') return 'profit_loss';
    return 'product_sales';
  };

  const getPdfTypeForSubTab = (): 'all_summary' | 'cashflow' | 'profit_loss' | 'product_sales' => {
    if (reportSubTab === 'cashflow') return 'cashflow';
    if (reportSubTab === 'profit_loss') return 'profit_loss';
    if (reportSubTab === 'product_sales') return 'product_sales';
    return 'all_summary';
  };

  return (
    <div id="finance-report-view" className="space-y-5">
      {/* Header & Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-50 tracking-tight">
            Laporan Keuangan
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 mt-0.5">
            Omzet, arus kas, laba rugi, dan penjualan produk · <span className="font-medium text-slate-800 dark:text-slate-100">{monthLabel}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <MagneticButton
            id="print-pdf-report-btn"
            type="button"
            onClick={() => setIsPdfModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-orange-500 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600 dark:hover:bg-orange-400 transition-colors cursor-pointer whitespace-nowrap"
            title={`Cetak & Unduh Laporan PDF Resmi Periode ${monthLabel}`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Cetak PDF</span>
          </MagneticButton>

          <button
            id="export-report-btn"
            onClick={() => setIsExportModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-white/[0.06] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.12] transition-colors cursor-pointer whitespace-nowrap"
            title={`Ekspor Laporan Keuangan CSV / Excel Periode ${monthLabel}`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-300" />
            <span>Ekspor CSV</span>
          </button>

          <MagneticButton
            id="open-expense-modal-btn"
            type="button"
            onClick={onOpenAddExpenseModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-700 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Catat Pengeluaran</span>
          </MagneticButton>
        </div>
      </div>

      {/* FILTER PERIODE LAPORAN BULANAN */}
      <div
        id="monthly-filter-bar"
        className="matte-surface rounded-2xl px-4 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-white/[0.08] p-0.5">
            <button
              type="button"
              id="filter-this-month-btn"
              onClick={handleSelectThisMonth}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                filterMode === 'month' && isCurrentMonth
                  ? 'bg-white dark:bg-[#1B1E25] text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Bulan ini
            </button>
            <button
              type="button"
              id="filter-last-month-btn"
              onClick={handleSelectLastMonth}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                filterMode === 'month' && isPreviousMonth
                  ? 'bg-white dark:bg-[#1B1E25] text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Bulan lalu
            </button>
            <button
              type="button"
              id="filter-all-time-btn"
              onClick={() => setFilterMode('all')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                filterMode === 'all'
                  ? 'bg-white dark:bg-[#1B1E25] text-slate-900 dark:text-white shadow-2xs'
                  : 'text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Semua
            </button>
          </div>

          <div className="flex items-center gap-0.5 rounded-lg border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-[#1B1E25] p-0.5">
            <button
              type="button"
              id="prev-month-btn"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-md text-slate-500 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.08] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
              title="Bulan Sebelumnya"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>

            <select
              id="select-month-dropdown"
              value={filterMode === 'month' ? selectedMonth : ''}
              onChange={(e) => {
                setFilterMode('month');
                setSelectedMonth(parseInt(e.target.value, 10));
              }}
              className="bg-transparent text-xs font-medium text-slate-900 dark:text-white py-1 px-2 border-0 outline-none cursor-pointer focus:ring-0"
            >
              {filterMode === 'all' && <option value="" className="dark:bg-[#1B1E25]">Semua Bulan</option>}
              {INDONESIAN_MONTHS.map((mName, idx) => (
                <option key={mName} value={idx} className="dark:bg-[#1B1E25]">
                  {mName}
                </option>
              ))}
            </select>

            <select
              id="select-year-dropdown"
              value={filterMode === 'month' ? selectedYear : ''}
              onChange={(e) => {
                setFilterMode('month');
                setSelectedYear(parseInt(e.target.value, 10));
              }}
              className="bg-transparent text-xs font-medium text-slate-700 dark:text-zinc-200 py-1 px-2 border-0 outline-none cursor-pointer focus:ring-0 border-l border-slate-200 dark:border-white/[0.12] font-mono tabular-nums"
            >
              {filterMode === 'all' && <option value="" className="dark:bg-[#1B1E25]">Semua Tahun</option>}
              {availableYears.map((yr) => (
                <option key={yr} value={yr} className="dark:bg-[#1B1E25]">
                  {yr}
                </option>
              ))}
            </select>

            <button
              type="button"
              id="next-month-btn"
              onClick={handleNextMonth}
              className="p-1.5 rounded-md text-slate-500 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.08] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
              title="Bulan Berikutnya"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {filterMode === 'month' && !isCurrentMonth && (
            <button
              type="button"
              onClick={handleSelectThisMonth}
              className="inline-flex items-center gap-1 text-xs font-medium text-orange-700 dark:text-orange-300 hover:text-orange-800 dark:hover:text-orange-200 px-2 py-1 rounded-md hover:bg-orange-50 dark:hover:bg-orange-500/15 transition-colors cursor-pointer whitespace-nowrap"
              title="Kembali ke Bulan Sekarang"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Bulan ini</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-zinc-300 tabular-nums pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-white/[0.08]">
          <span className="font-medium text-slate-800 dark:text-slate-100">{monthLabel}</span>
          <span className="text-slate-300 dark:text-zinc-600">·</span>
          <span>{completedTrx.length} transaksi</span>
          <span className="text-slate-300 dark:text-zinc-600">·</span>
          <span>{filteredExpenses.length} beban</span>
        </div>
      </div>

      {/* RINGKASAN PERFORMA BISNIS BULANAN */}
      <div
        id="monthly-performance-summary"
        className="rounded-2xl matte-surface overflow-hidden"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-100 dark:border-white/[0.08]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Ringkasan {monthLabel}
              </h2>
              {isCurrentMonth && (
                <span className="text-xs font-medium text-orange-700 dark:text-orange-300">
                  · Berjalan
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 dark:text-zinc-300 mt-0.5">
              {filterMode === 'month' ? periodDescription : 'Akumulasi seluruh catatan transaksi & beban'}
            </p>
          </div>

          <div className="text-xs font-semibold whitespace-nowrap shrink-0">
            {netProfit > 0 ? (
              <span className="text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1 tabular-nums">
                <TrendingUp className="h-3.5 w-3.5" />
                Surplus laba bersih ({netMarginPercent}%)
              </span>
            ) : netProfit < 0 ? (
              <span className="text-rose-700 dark:text-rose-300 inline-flex items-center gap-1">
                <TrendingDown className="h-3.5 w-3.5" />
                Defisit operasional
              </span>
            ) : (
              <span className="text-slate-500 dark:text-zinc-300 inline-flex items-center gap-1">
                <Info className="h-3.5 w-3.5" />
                Impas
              </span>
            )}
          </div>
        </div>

        {/* 5 Key Metric Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-px bg-slate-100 dark:bg-white/[0.08]">
          <div className="min-w-0 bg-white dark:bg-[#16171C] p-3.5 sm:p-4 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-slate-600 dark:text-zinc-300 truncate">Omzet penjualan</p>
              <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1 truncate">
                {formatCurrency(totalRevenue)}
              </p>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] tabular-nums">
              <span className="text-slate-500 dark:text-zinc-300">{completedTrx.length} trx</span>
              {momStats && momStats.revDiffPercent !== null && (
                <span className={`font-medium truncate ${momStats.revDiffPercent >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'}`}>
                  {momStats.revDiffPercent >= 0 ? '+' : ''}
                  {momStats.revDiffPercent}% MoM
                </span>
              )}
            </div>
          </div>

          <div className="min-w-0 bg-white dark:bg-[#16171C] p-3.5 sm:p-4 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-slate-600 dark:text-zinc-300 truncate">Beban pokok (HPP)</p>
              <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1 truncate">
                {formatCurrency(totalHPP)}
              </p>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] tabular-nums">
              <span className="text-slate-500 dark:text-zinc-300 shrink-0">Laba kotor</span>
              <span className="font-mono font-medium text-slate-700 dark:text-zinc-100 truncate">{formatCurrency(grossProfit)}</span>
            </div>
          </div>

          <div className="min-w-0 bg-white dark:bg-[#16171C] p-3.5 sm:p-4 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-slate-600 dark:text-zinc-300 truncate">Beban operasional</p>
              <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-rose-700 dark:text-rose-300 mt-1 truncate">
                {formatCurrency(totalCashOut)}
              </p>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] tabular-nums">
              <span className="text-slate-500 dark:text-zinc-300">{filteredExpenses.length} pos</span>
              {momStats && momStats.expenseDiffPercent !== null && (
                <span
                  className={`font-medium truncate ${momStats.expenseDiffPercent <= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}`}
                  title="Perubahan pengeluaran dibanding bulan lalu"
                >
                  {momStats.expenseDiffPercent > 0 ? '+' : ''}
                  {momStats.expenseDiffPercent}% MoM
                </span>
              )}
            </div>
          </div>

          <div className="min-w-0 bg-white dark:bg-[#16171C] p-3.5 sm:p-4 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-slate-600 dark:text-zinc-300 truncate">Laba bersih</p>
              <p
                className={`text-base sm:text-lg font-bold font-mono tabular-nums mt-1 truncate ${
                  netProfit >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-700 dark:text-rose-300'
                }`}
              >
                {formatCurrency(netProfit)}
              </p>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] tabular-nums">
              <span className="text-slate-500 dark:text-zinc-300">Net margin</span>
              <span className="font-mono font-semibold text-slate-900 dark:text-white">{netMarginPercent}%</span>
            </div>
          </div>

          <div className="min-w-0 bg-white dark:bg-[#16171C] p-3.5 sm:p-4 flex flex-col justify-between sm:col-span-2 md:col-span-2 xl:col-span-1">
            <div>
              <p className="text-xs font-medium text-slate-600 dark:text-zinc-300 truncate">Arus kas bersih</p>
              <p
                className={`text-base sm:text-lg font-bold font-mono tabular-nums mt-1 truncate ${
                  netCashFlow >= 0 ? 'text-orange-700 dark:text-orange-300' : 'text-rose-700 dark:text-rose-300'
                }`}
              >
                {formatCurrency(netCashFlow)}
              </p>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-[11px] tabular-nums">
              <span className="text-slate-500 dark:text-zinc-300 shrink-0">Kas masuk</span>
              <span className="font-mono font-medium text-emerald-700 dark:text-emerald-300 truncate">{formatCurrency(totalCashIn)}</span>
            </div>
          </div>
        </div>

        {/* Secondary Metrics Footer */}
        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-white/[0.08] border-t border-slate-100 dark:border-white/[0.08] bg-slate-50/60 dark:bg-white/[0.04] text-xs tabular-nums">
          <div className="px-4 py-2.5 flex items-center justify-between sm:justify-start gap-2">
            <span className="text-slate-600 dark:text-zinc-300">Rata-rata / transaksi</span>
            <span className="font-mono font-semibold text-slate-900 dark:text-white">{formatCurrency(avgBasketSize)}</span>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between sm:justify-start gap-2">
            <span className="text-slate-600 dark:text-zinc-300">Volume terjual</span>
            <span className="font-mono font-semibold text-slate-900 dark:text-white">{totalUnitsSold} unit</span>
          </div>
          <div className="px-4 py-2.5 flex items-center justify-between sm:justify-start gap-2">
            <span className="text-slate-600 dark:text-zinc-300">Produk aktif terjual</span>
            <span className="font-mono font-semibold text-slate-900 dark:text-white">{activeSoldProductsCount} SKU</span>
          </div>
        </div>
      </div>

      {/* REPORT SUB-TABS SWITCHER */}
      <div className="flex items-center gap-1 bg-slate-100 dark:bg-white/[0.08] border border-transparent dark:border-white/[0.08] p-1 rounded-lg w-fit max-w-full overflow-x-auto">
        <button
          id="subtab-cashflow"
          onClick={() => setReportSubTab('cashflow')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            reportSubTab === 'cashflow'
              ? 'bg-white dark:bg-[#1B1E25] text-slate-900 dark:text-white shadow-2xs'
              : 'text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <span>Arus Kas</span>
          <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
            {filteredExpenses.length}
          </span>
        </button>

        <button
          id="subtab-profit-loss"
          onClick={() => setReportSubTab('profit_loss')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            reportSubTab === 'profit_loss'
              ? 'bg-white dark:bg-[#1B1E25] text-slate-900 dark:text-white shadow-2xs'
              : 'text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <span>Laba & Rugi</span>
        </button>

        <button
          id="subtab-product-sales"
          onClick={() => setReportSubTab('product_sales')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            reportSubTab === 'product_sales'
              ? 'bg-white dark:bg-[#1B1E25] text-slate-900 dark:text-white shadow-2xs'
              : 'text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <span>Penjualan Produk</span>
          <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
            {totalUnitsSold}
          </span>
        </button>
      </div>

      {/* TAB 1: LAPORAN ARUS KAS (CASH FLOW) */}
      {reportSubTab === 'cashflow' && (
        <div className="space-y-5">
          {/* Top 3 Summary Strip (Unified White Light / Matte Carbon Dark) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 matte-card rounded-2xl overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-white/10">
            <div className="p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-zinc-300">Kas masuk · {monthLabel}</p>
              <p className="text-xl font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-300 mt-1">
                {formatCurrency(totalCashIn)}
              </p>
              <p className="text-xs text-slate-400 dark:text-zinc-400 mt-0.5 tabular-nums">
                {completedTrx.length} transaksi selesai
              </p>
            </div>

            <div className="p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-zinc-300">Kas keluar · {monthLabel}</p>
              <p className="text-xl font-semibold font-mono tabular-nums text-rose-600 dark:text-rose-300 mt-1">
                {formatCurrency(totalCashOut)}
              </p>
              <p className="text-xs text-slate-400 dark:text-zinc-400 mt-0.5 tabular-nums">
                {filteredExpenses.length} catatan pengeluaran
              </p>
            </div>

            <div className="p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-zinc-300">Arus kas bersih · {monthLabel}</p>
              <p
                className={`text-xl font-semibold font-mono tabular-nums mt-1 ${
                  netCashFlow >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600 dark:text-rose-300'
                }`}
              >
                {formatCurrency(netCashFlow)}
              </p>
              <p className={`text-xs font-medium mt-0.5 ${netCashFlow >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'}`}>
                {netCashFlow >= 0 ? 'Surplus operasional' : 'Defisit operasional'}
              </p>
            </div>
          </div>

          {/* Breakdown & Expense Table */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Expense breakdown by category */}
            <div className="rounded-2xl matte-surface p-5 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">Struktur beban</h3>
                <p className="text-xs text-slate-600 dark:text-zinc-300">Proporsi pengeluaran {monthLabel}</p>
              </div>

              {totalCashOut === 0 ? (
                <div className="text-center py-8 text-xs text-slate-500 dark:text-zinc-300 bg-slate-50 dark:bg-white/[0.04] rounded-lg border border-dashed border-slate-200 dark:border-white/[0.14]">
                  Belum ada pengeluaran di {monthLabel}.
                </div>
              ) : (
                <div className="space-y-3">
                  {expenseBreakdown.map((item) => (
                    <div key={item.category} className="space-y-1">
                      <div className="flex justify-between gap-2 text-xs tabular-nums">
                        <span className="font-medium text-slate-700 dark:text-zinc-200">{item.category}</span>
                        <span className="font-mono font-medium text-slate-900 dark:text-slate-50">
                          {formatCurrency(item.amount)}
                          <span className="text-slate-500 dark:text-zinc-400 font-normal ml-1.5">{item.percentage}%</span>
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-white/[0.1] overflow-hidden">
                        <div
                          style={{ width: `${item.percentage}%` }}
                          className="h-full rounded-full bg-rose-500"
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Expense Ledger Table */}
            <div className="lg:col-span-2 rounded-2xl matte-surface overflow-hidden">
              <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-100 dark:border-white/[0.08]">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">Catatan kas keluar</h3>
                  <p className="text-xs text-slate-600 dark:text-zinc-300 tabular-nums">
                    {filteredExpenses.length} catatan · {monthLabel}
                  </p>
                </div>
                <button
                  onClick={onOpenAddExpenseModal}
                  className="text-xs font-semibold text-rose-700 dark:text-rose-300 hover:text-rose-800 dark:hover:text-rose-200 cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah</span>
                </button>
              </div>

              {filteredExpenses.length === 0 ? (
                <div className="m-5 text-center py-10 text-xs text-slate-500 dark:text-zinc-300 bg-slate-50 dark:bg-white/[0.04] rounded-lg border border-dashed border-slate-200 dark:border-white/[0.14] space-y-1">
                  <p className="font-medium text-slate-700 dark:text-slate-100">
                    Tidak ada pengeluaran pada {monthLabel}.
                  </p>
                  <p>Klik Tambah untuk mencatat biaya operasional bulan ini.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-white/[0.04] text-slate-600 dark:text-zinc-300">
                        <th className="py-2.5 px-4 font-medium">Tanggal</th>
                        <th className="py-2.5 px-4 font-medium">Keterangan</th>
                        <th className="py-2.5 px-4 font-medium">Kategori</th>
                        <th className="py-2.5 px-4 font-medium">Penerima</th>
                        <th className="py-2.5 px-4 font-medium text-right">Nominal</th>
                        <th className="py-2.5 px-4 font-medium text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/[0.07]">
                      {filteredExpenses.map((exp) => (
                        <tr key={exp.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.04]">
                          <td className="py-3 px-4 text-slate-600 dark:text-zinc-300 font-mono tabular-nums whitespace-nowrap">{exp.date}</td>
                          <td className="py-3 px-4">
                            <span className="font-medium text-slate-900 dark:text-slate-50">{exp.description}</span>
                            <span className="block text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                              {exp.refNumber}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-700 dark:text-zinc-200 whitespace-nowrap">{exp.category}</td>
                          <td className="py-3 px-4 text-slate-700 dark:text-zinc-200">{exp.recipient || '—'}</td>
                          <td className="py-3 px-4 font-mono font-semibold text-rose-700 dark:text-rose-300 text-right tabular-nums whitespace-nowrap">
                            -{formatCurrency(exp.amount)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => {
                                if (confirm('Hapus catatan pengeluaran ini?')) deleteExpense(exp.id);
                              }}
                              className="text-slate-400 dark:text-zinc-400 hover:text-rose-700 dark:hover:text-rose-300 p-1 rounded-md hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
                              title="Hapus"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LAPORAN LABA & RUGI (PROFIT & LOSS SAK EMKM) */}
      {reportSubTab === 'profit_loss' && (
        <div className="space-y-5">
          {/* Top KPI Bar */}
          <div className="rounded-2xl matte-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-zinc-300">
                Laba bersih · {monthLabel}
              </p>
              <h2
                className={`text-2xl sm:text-3xl font-semibold font-mono tabular-nums tracking-tight mt-1 ${
                  netProfit >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600 dark:text-rose-300'
                }`}
              >
                {formatCurrency(netProfit)}
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1 tabular-nums">
                Margin bersih <span className="font-semibold text-slate-900 dark:text-white">{netMarginPercent}%</span> dari total omzet periode ini
              </p>
            </div>

            <div className="flex items-center gap-6 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-white/10 tabular-nums">
              <div>
                <p className="text-xs text-slate-500 dark:text-zinc-400">Gross margin</p>
                <p className="text-lg font-semibold font-mono text-slate-900 dark:text-white">{grossMarginPercent}%</p>
              </div>
              <div className="h-8 w-px bg-slate-200 dark:bg-white/15" />
              <div>
                <p className="text-xs text-slate-500 dark:text-zinc-400">Net margin</p>
                <p className={`text-lg font-semibold font-mono ${netMarginPercent >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'}`}>
                  {netMarginPercent}%
                </p>
              </div>
            </div>
          </div>

          {/* Hierarchical P&L Statement Table */}
          <div className="rounded-2xl matte-surface p-5 space-y-4">
            <div className="pb-3 border-b border-slate-100 dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Laporan laba rugi · {monthLabel}
                </h3>
                <p className="text-xs text-slate-600 dark:text-zinc-300">
                  Format SAK EMKM · {periodDescription}
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-white/[0.08] text-xs tabular-nums">
              {/* Section 1: Pendapatan */}
              <div className="py-3">
                <div className="flex justify-between items-center font-semibold text-slate-900 dark:text-white text-sm">
                  <span>1. Pendapatan operasional</span>
                  <span className="font-mono">{formatCurrency(totalRevenue)}</span>
                </div>
                <div className="pl-4 mt-2 space-y-1.5 text-slate-600 dark:text-zinc-300">
                  <div className="flex justify-between">
                    <span>Penjualan bersih kasir POS ({completedTrx.length} transaksi)</span>
                    <span className="font-mono">{formatCurrency(totalRevenue)}</span>
                  </div>
                </div>
              </div>

              {/* Section 2: HPP */}
              <div className="py-3">
                <div className="flex justify-between items-center font-semibold text-rose-700 dark:text-rose-300 text-sm">
                  <span>2. Harga pokok penjualan (HPP)</span>
                  <span className="font-mono">({formatCurrency(totalHPP)})</span>
                </div>
                <div className="pl-4 mt-2 space-y-1.5 text-slate-600 dark:text-zinc-300">
                  <div className="flex justify-between">
                    <span>Beban pokok persediaan / modal barang terjual</span>
                    <span className="font-mono">{formatCurrency(totalHPP)}</span>
                  </div>
                </div>
              </div>

              {/* Gross Profit Subtotal */}
              <div className="py-3 px-3 bg-slate-50 dark:bg-white/[0.06] rounded-lg font-semibold flex justify-between text-sm text-slate-900 dark:text-white">
                <span>Laba kotor ({grossMarginPercent}%)</span>
                <span className="font-mono">{formatCurrency(grossProfit)}</span>
              </div>

              {/* Section 3: Beban Operasional */}
              <div className="py-3">
                <div className="flex justify-between items-center font-semibold text-rose-700 dark:text-rose-300 text-sm">
                  <span>3. Beban operasional ({filteredExpenses.length} pos)</span>
                  <span className="font-mono">({formatCurrency(totalCashOut)})</span>
                </div>
                <div className="pl-4 mt-2 space-y-1.5 text-slate-600 dark:text-zinc-300">
                  {expenseBreakdown.map((item) => (
                    <div key={item.category} className="flex justify-between">
                      <span>Beban {item.category}</span>
                      <span className="font-mono">{formatCurrency(item.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Net Profit Grand Total */}
              <div className="py-3.5 px-4 bg-slate-900 dark:bg-black/60 border border-transparent dark:border-white/[0.12] rounded-lg font-semibold flex justify-between text-sm text-white">
                <span>Laba bersih · {monthLabel}</span>
                <span className={`font-mono font-bold ${netProfit >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {formatCurrency(netProfit)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LAPORAN PENJUALAN PRODUK */}
      {reportSubTab === 'product_sales' && (
        <div className="rounded-2xl matte-surface overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-100 dark:border-white/[0.08]">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
                Penjualan produk · {monthLabel}
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-300 tabular-nums">
                {totalUnitsSold} unit terjual · kontribusi terhadap omzet bulanan
              </p>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-zinc-200 font-medium cursor-pointer select-none whitespace-nowrap">
              <input
                type="checkbox"
                checked={onlyShowSoldProducts}
                onChange={(e) => setOnlyShowSoldProducts(e.target.checked)}
                className="rounded border-slate-300 dark:border-white/[0.2] text-orange-700 focus:ring-orange-500 cursor-pointer"
              />
              <span>Hanya yang terjual ({activeSoldProductsCount})</span>
            </label>
          </div>

          {productSalesPerformance.length === 0 ? (
            <div className="m-5 text-center py-12 text-xs text-slate-500 dark:text-zinc-300 bg-slate-50 dark:bg-white/[0.04] rounded-lg border border-dashed border-slate-200 dark:border-white/[0.14] space-y-1">
              <p className="font-medium text-slate-700 dark:text-slate-100">
                Tidak ada data penjualan produk untuk {monthLabel}.
              </p>
              <p>Belum ada transaksi yang tercatat pada bulan ini.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-white/[0.04] text-slate-600 dark:text-zinc-300">
                    <th className="py-2.5 px-4 font-medium w-12">#</th>
                    <th className="py-2.5 px-4 font-medium">Produk</th>
                    <th className="py-2.5 px-4 font-medium">Kategori</th>
                    <th className="py-2.5 px-4 font-medium text-right">Harga jual</th>
                    <th className="py-2.5 px-4 font-medium text-right">Terjual</th>
                    <th className="py-2.5 px-4 font-medium text-right">Omzet</th>
                    <th className="py-2.5 px-4 font-medium text-right">Kontribusi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.07]">
                  {productSalesPerformance.map((prod, idx) => (
                    <tr key={prod.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.04]">
                      <td className="py-3 px-4 font-mono text-slate-500 dark:text-zinc-400 tabular-nums">
                        {prod.periodSoldCount > 0 ? idx + 1 : '—'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={prod.image}
                            alt={prod.name}
                            className="h-8 w-8 rounded-lg object-cover bg-slate-100 dark:bg-white/[0.08] shrink-0"
                            referrerPolicy="no-referrer"
                          />
                          <div className="min-w-0">
                            <span className="font-medium text-slate-900 dark:text-slate-50 block truncate">{prod.name}</span>
                            <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-mono">{prod.sku}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-700 dark:text-zinc-200">{prod.category}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-zinc-200">
                        {formatCurrency(prod.sellingPrice)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        <span className={prod.periodSoldCount > 0 ? 'font-semibold text-slate-900 dark:text-white' : 'text-slate-500 dark:text-zinc-400'}>
                          {prod.periodSoldCount} unit
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                        {formatCurrency(prod.periodOmzet)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2 tabular-nums">
                          <span className="font-mono text-slate-700 dark:text-zinc-200 w-9 text-right">{prod.contribution}%</span>
                          <div className="w-16 h-1.5 bg-slate-100 dark:bg-white/[0.1] rounded-full overflow-hidden">
                            <div
                              style={{ width: `${prod.contribution}%` }}
                              className="h-full bg-orange-600 dark:bg-orange-400 rounded-full"
                            ></div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Accounting CSV & Excel Export Modal with synchronized period */}
      <ExportAccountingModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        defaultReportType={getAccountingTypeForSubTab()}
        initialStartDate={startISO}
        initialEndDate={endISO}
      />

      {/* PDF Official Printable Report Modal with synchronized period */}
      <ExportPdfModal
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        initialReportType={getPdfTypeForSubTab()}
        initialStartDate={startISO}
        initialEndDate={endISO}
        initialPeriod={filterMode === 'all' ? 'Semua' : 'Kustom'}
      />
    </div>
  );
};
