import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  Users,
  AlertTriangle,
  Printer,
  Banknote,
  CreditCard,
  Building,
  Plus,
  QrCode,
  ArrowUpRight,
  ChevronDown,
  Package,
  Wallet,
  ClipboardList,
  CheckCircle2,
  Clock,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PaymentMethod, Transaction } from '../types';
import { isDateInRange, formatLocalDateToISO } from '../utils/dateUtils';
import { EmptyDataIllustration } from '../components/brand/AnimatedIllustrations';
import { RevenueTrafficChartCard } from '../components/dashboard/RevenueTrafficChartCard';
import { KpiSparkline } from '../components/dashboard/KpiSparkline';
import { AnimatedNumber } from '../components/ui/AnimatedNumber';

type TimeframeOption = 'Hari Ini' | '7 Hari' | 'Bulan Ini';
type MethodFilter = 'Semua' | PaymentMethod;

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

interface DeltaInfo {
  label: string;
  direction: 'up' | 'down' | 'flat';
}

function calcDelta(current: number, previous: number, unitLabel: string): DeltaInfo | null {
  if (previous <= 0) return null;
  const pct = Math.round(((current - previous) / previous) * 100);
  const sign = pct > 0 ? '+' : '';
  return {
    label: `${sign}${pct}% vs ${unitLabel}`,
    direction: pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat',
  };
}

const WHITE_CARD_CLASS =
  'rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_10px_28px_-16px_rgba(15,23,42,0.08)] dark:bg-[#16171C] dark:border-white/[0.08] dark:shadow-none';

export const DashboardView: React.FC = () => {
  const {
    transactions,
    expenses,
    products,
    customers,
    customerOrders,
    formatCurrency,
    setCurrentTab,
    setReportSubTab,
    setCompletedTransaction,
    setIsReceiptModalOpen,
  } = useApp();

  const prefersReducedMotion = useReducedMotion();
  const [timeframe, setTimeframe] = useState<TimeframeOption>('Bulan Ini');
  const [methodFilter, setMethodFilter] = useState<MethodFilter>('Semua');
  const [expandedTrxId, setExpandedTrxId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // Current & previous equal date ranges for real period comparisons
  const { startISO, endISO, prevStartISO, prevEndISO, prevLabel } = useMemo(() => {
    const today = new Date();
    const end = formatLocalDateToISO(today);

    if (timeframe === 'Hari Ini') {
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      const yISO = formatLocalDateToISO(yesterday);
      return {
        startISO: end,
        endISO: end,
        prevStartISO: yISO,
        prevEndISO: yISO,
        prevLabel: 'kemarin',
      };
    }

    if (timeframe === '7 Hari') {
      const start = new Date(today);
      start.setDate(today.getDate() - 6);
      const pEnd = new Date(start);
      pEnd.setDate(start.getDate() - 1);
      const pStart = new Date(pEnd);
      pStart.setDate(pEnd.getDate() - 6);
      return {
        startISO: formatLocalDateToISO(start),
        endISO: end,
        prevStartISO: formatLocalDateToISO(pStart),
        prevEndISO: formatLocalDateToISO(pEnd),
        prevLabel: '7 hari lalu',
      };
    }

    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const prevMonthStart = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const prevMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);
    return {
      startISO: formatLocalDateToISO(startOfMonth),
      endISO: end,
      prevStartISO: formatLocalDateToISO(prevMonthStart),
      prevEndISO: formatLocalDateToISO(prevMonthEnd),
      prevLabel: 'bln lalu',
    };
  }, [timeframe]);

  // Real filtered calculations
  const completedTrx = useMemo(
    () =>
      transactions.filter(
        (t) =>
          t.status === 'Selesai' &&
          isDateInRange(t.date, t.timestamp, startISO, endISO)
      ),
    [transactions, startISO, endISO]
  );

  const prevCompletedTrx = useMemo(
    () =>
      transactions.filter(
        (t) =>
          t.status === 'Selesai' &&
          isDateInRange(t.date, t.timestamp, prevStartISO, prevEndISO)
      ),
    [transactions, prevStartISO, prevEndISO]
  );

  const periodExpenses = useMemo(
    () =>
      expenses.filter((e) =>
        isDateInRange(e.date, e.timestamp, startISO, endISO)
      ),
    [expenses, startISO, endISO]
  );

  // Real 7-day sparkline arrays
  const sparklines = useMemo(() => {
    const today = new Date();
    const sales7: number[] = [];
    const trx7: number[] = [];
    const net7: number[] = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = formatLocalDateToISO(d);

      const dayTrx = transactions.filter(
        (t) => t.status === 'Selesai' && isDateInRange(t.date, t.timestamp, iso, iso)
      );
      const daySales = dayTrx.reduce((s, t) => s + t.total, 0);
      const dayExp = expenses
        .filter((e) => isDateInRange(e.date, e.timestamp, iso, iso))
        .reduce((s, e) => s + e.amount, 0);

      sales7.push(daySales);
      trx7.push(dayTrx.length);
      net7.push(Math.max(0, daySales - dayExp));
    }

    return { sales7, trx7, net7 };
  }, [transactions, expenses]);

  const totalSalesAmount = completedTrx.reduce((acc, t) => acc + t.total, 0);
  const prevSalesAmount = prevCompletedTrx.reduce((acc, t) => acc + t.total, 0);
  const totalExpenseAmount = periodExpenses.reduce((acc, e) => acc + e.amount, 0);
  const totalTransactionCount = completedTrx.length;
  const prevTransactionCount = prevCompletedTrx.length;
  const avgOrderValue =
    totalTransactionCount > 0 ? Math.round(totalSalesAmount / totalTransactionCount) : 0;

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock <= (p.minStockAlert ?? 5)),
    [products]
  );
  const healthyStockRatio = useMemo(
    () =>
      products.length > 0
        ? Math.round(((products.length - lowStockProducts.length) / products.length) * 100)
        : 100,
    [products.length, lowStockProducts.length]
  );

  const pendingOrdersCount = useMemo(
    () =>
      customerOrders.filter((o) => o.status === 'MENUNGGU' || o.status === 'DIPROSES').length,
    [customerOrders]
  );

  const salesDelta = calcDelta(totalSalesAmount, prevSalesAmount, prevLabel);
  const trxDelta = calcDelta(totalTransactionCount, prevTransactionCount, prevLabel);

  const bestSellers = useMemo(
    () =>
      [...products]
        .sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0))
        .slice(0, 5),
    [products]
  );

  const recentTransactions = useMemo(() => {
    const base =
      methodFilter === 'Semua'
        ? transactions
        : transactions.filter((t) => t.paymentMethod === methodFilter);
    return base.slice(0, 6);
  }, [transactions, methodFilter]);

  const todayFormatted = useMemo(
    () =>
      new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date()),
    []
  );

  const handleOpenReceipt = (trx: Transaction, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCompletedTransaction(trx);
    setIsReceiptModalOpen(true);
  };

  const quickActions = [
    {
      id: 'qa-pos',
      label: 'Kasir POS',
      icon: ShoppingBag,
      onClick: () => setCurrentTab('pos'),
    },
    {
      id: 'qa-products',
      label: 'Produk & Stok',
      icon: Package,
      onClick: () => setCurrentTab('products'),
    },
    {
      id: 'qa-cashflow',
      label: 'Arus Kas',
      icon: Wallet,
      onClick: () => setCurrentTab('cashflow'),
    },
    {
      id: 'qa-orders',
      label: pendingOrdersCount > 0 ? `Antrean (${pendingOrdersCount})` : 'Antrean Pesanan',
      icon: ClipboardList,
      onClick: () => setCurrentTab('orders'),
    },
  ];

  const filterTabs: Array<{ id: MethodFilter; label: string }> = [
    { id: 'Semua', label: 'Semua' },
    { id: 'Tunai', label: 'Tunai' },
    { id: 'QRIS', label: 'QRIS' },
    { id: 'Transfer Bank', label: 'Transfer' },
    { id: 'Kartu Debit', label: 'Kartu' },
  ];

  return (
    <div id="dashboard-view" className="space-y-6 sm:space-y-7">
      {/* Page Header */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, ease: EASE_OUT }}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1"
      >
        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-[-0.02em] text-slate-900 dark:text-slate-50 leading-tight">
            Ringkasan Toko
          </h1>
          <p className="text-xs sm:text-[13px] text-slate-500 dark:text-zinc-400 mt-1 tabular-nums">
            {todayFormatted}
            <span aria-hidden="true" className="mx-2 text-slate-300 dark:text-zinc-600">·</span>
            <span>Periode {timeframe}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Crisp Light Period Segmented Control */}
          <div
            role="tablist"
            aria-label="Pilih periode ringkasan"
            className="inline-flex max-w-full overflow-x-auto no-scrollbar rounded-xl bg-slate-100/90 dark:bg-white/[0.07] p-1 border border-slate-200/60 dark:border-white/[0.08]"
          >
            {(['Hari Ini', '7 Hari', 'Bulan Ini'] as const).map((t) => {
              const active = timeframe === t;
              return (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTimeframe(t)}
                  className={`relative rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-slate-900 dark:text-white font-semibold'
                      : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="dash-period-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-white dark:bg-[#22242C] shadow-[0_1px_3px_rgba(15,23,42,0.08)]"
                    />
                  )}
                  <span className="relative z-10">{t}</span>
                </button>
              );
            })}
          </div>

          <motion.button
            id="dash-open-pos-btn"
            type="button"
            whileHover={prefersReducedMotion ? undefined : { y: -1 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setCurrentTab('pos')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-orange-500 px-4 py-2 text-xs font-semibold text-white shadow-[0_4px_14px_-4px_rgba(15,23,42,0.28)] dark:shadow-[0_6px_18px_-6px_rgba(249,115,22,0.5)] hover:bg-orange-600 dark:hover:bg-orange-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Transaksi Baru</span>
          </motion.button>
        </div>
      </motion.div>

      {/* 4 Clean White Analytics KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {/* Card 1: Total Penjualan */}
        <motion.button
          id="kpi-total-sales"
          type="button"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.04, ease: EASE_OUT }}
          whileHover={prefersReducedMotion ? undefined : { y: -2 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => {
            setCurrentTab('reports');
            setReportSubTab('cashflow');
          }}
          className={`group ${WHITE_CARD_CLASS} p-5 text-left flex flex-col justify-between gap-4 hover:border-slate-300 dark:hover:border-white/[0.16] hover:shadow-[0_14px_34px_-16px_rgba(15,23,42,0.14)] transition-[border-color,box-shadow] duration-200 cursor-pointer`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
              Total Penjualan
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-50 text-orange-600 dark:bg-orange-500/15 dark:text-orange-400 shrink-0 transition-transform duration-200 group-hover:scale-105">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>

          <div className="space-y-3">
            <p className="text-2xl font-semibold tracking-[-0.02em] text-slate-900 dark:text-white tabular-nums leading-none">
              <AnimatedNumber value={totalSalesAmount} format={formatCurrency} duration={0.6} />
            </p>
            <KpiSparkline data={sparklines.sales7} strokeColor="#EA580C" height={28} delay={0.1} />
          </div>

          <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
            {salesDelta ? (
              <span
                className={`inline-flex items-center gap-1 font-medium truncate ${
                  salesDelta.direction === 'up'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : salesDelta.direction === 'down'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-500 dark:text-zinc-400'
                }`}
              >
                {salesDelta.direction === 'down' ? (
                  <TrendingDown className="h-3 w-3 shrink-0" />
                ) : (
                  <TrendingUp className="h-3 w-3 shrink-0" />
                )}
                {salesDelta.label}
              </span>
            ) : (
              <span className="text-slate-500 dark:text-zinc-400 truncate">
                Pengeluaran {formatCurrency(totalExpenseAmount)}
              </span>
            )}
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-300 dark:text-zinc-500 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
        </motion.button>

        {/* Card 2: Transaksi Selesai */}
        <motion.button
          id="kpi-total-transactions"
          type="button"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.09, ease: EASE_OUT }}
          whileHover={prefersReducedMotion ? undefined : { y: -2 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => setCurrentTab('transactions')}
          className={`group ${WHITE_CARD_CLASS} p-5 text-left flex flex-col justify-between gap-4 hover:border-slate-300 dark:hover:border-white/[0.16] hover:shadow-[0_14px_34px_-16px_rgba(15,23,42,0.14)] transition-[border-color,box-shadow] duration-200 cursor-pointer`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
              Transaksi Selesai
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-400 shrink-0 transition-transform duration-200 group-hover:scale-105">
              <ShoppingBag className="h-4 w-4" />
            </span>
          </div>

          <div className="space-y-3">
            <p className="text-2xl font-semibold tracking-[-0.02em] text-slate-900 dark:text-white tabular-nums leading-none">
              <AnimatedNumber
                value={totalTransactionCount}
                format={(v) => `${Math.round(v).toLocaleString('id-ID')}`}
                duration={0.56}
              />
            </p>
            <KpiSparkline data={sparklines.trx7} strokeColor="#0D9488" height={28} delay={0.16} />
          </div>

          <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
            {trxDelta ? (
              <span
                className={`inline-flex items-center gap-1 font-medium truncate ${
                  trxDelta.direction === 'up'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : trxDelta.direction === 'down'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-500 dark:text-zinc-400'
                }`}
              >
                {trxDelta.direction === 'down' ? (
                  <TrendingDown className="h-3 w-3 shrink-0" />
                ) : (
                  <TrendingUp className="h-3 w-3 shrink-0" />
                )}
                {trxDelta.label}
              </span>
            ) : (
              <span className="text-slate-500 dark:text-zinc-400 truncate">
                Rata-rata {formatCurrency(avgOrderValue)} / nota
              </span>
            )}
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-300 dark:text-zinc-500 group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
        </motion.button>

        {/* Card 3: Pelanggan Terdaftar */}
        <motion.button
          id="kpi-customers"
          type="button"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.14, ease: EASE_OUT }}
          whileHover={prefersReducedMotion ? undefined : { y: -2 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => setCurrentTab('customers')}
          className={`group ${WHITE_CARD_CLASS} p-5 text-left flex flex-col justify-between gap-4 hover:border-slate-300 dark:hover:border-white/[0.16] hover:shadow-[0_14px_34px_-16px_rgba(15,23,42,0.14)] transition-[border-color,box-shadow] duration-200 cursor-pointer`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
              Pelanggan Terdaftar
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700 dark:bg-white/[0.08] dark:text-zinc-200 shrink-0 transition-transform duration-200 group-hover:scale-105">
              <Users className="h-4 w-4" />
            </span>
          </div>

          <div className="space-y-3">
            <p className="text-2xl font-semibold tracking-[-0.02em] text-slate-900 dark:text-white tabular-nums leading-none">
              <AnimatedNumber
                value={customers.length}
                format={(v) => `${Math.round(v).toLocaleString('id-ID')}`}
                duration={0.52}
              />
            </p>
            <KpiSparkline data={sparklines.net7} strokeColor="#475569" fillOpacity={0.1} height={28} delay={0.22} />
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-zinc-400">
            <span className="truncate">Total member aktif toko</span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-300 dark:text-zinc-500 group-hover:text-slate-900 dark:group-hover:text-white transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
        </motion.button>

        {/* Card 4: Stok Menipis */}
        <motion.button
          id="kpi-low-stock"
          type="button"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, delay: 0.19, ease: EASE_OUT }}
          whileHover={prefersReducedMotion ? undefined : { y: -2 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => setCurrentTab('products')}
          className={`group ${WHITE_CARD_CLASS} p-5 text-left flex flex-col justify-between gap-4 hover:border-slate-300 dark:hover:border-white/[0.16] hover:shadow-[0_14px_34px_-16px_rgba(15,23,42,0.14)] transition-[border-color,box-shadow] duration-200 cursor-pointer`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
              Stok Menipis
            </span>
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-xl shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                lowStockProducts.length > 0
                  ? 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400'
                  : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
              }`}
            >
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>

          <div className="space-y-3">
            <p className="text-2xl font-semibold tracking-[-0.02em] text-slate-900 dark:text-white tabular-nums leading-none">
              <AnimatedNumber
                value={lowStockProducts.length}
                format={(v) => `${Math.round(v).toLocaleString('id-ID')}`}
                duration={0.5}
              />
            </p>
            <div className="space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-white/[0.08] overflow-hidden">
                <motion.div
                  initial={prefersReducedMotion ? false : { scaleX: 0 }}
                  animate={{ scaleX: healthyStockRatio / 100 }}
                  transition={{ duration: 0.72, delay: 0.28, ease: EASE_OUT }}
                  style={{ transformOrigin: 'left center' }}
                  className={`h-full w-full rounded-full ${
                    lowStockProducts.length > 0 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                {healthyStockRatio}% produk stok aman
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <span
              className={`truncate font-medium ${
                lowStockProducts.length > 0
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-emerald-700 dark:text-emerald-400'
              }`}
            >
              {lowStockProducts.length > 0 ? 'Perlu restok segera' : 'Seluruh stok aman'}
            </span>
            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-slate-300 dark:text-zinc-500 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
        </motion.button>
      </div>

      {/* Subtle Minimalist Quick Actions Row */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, delay: 0.2, ease: EASE_OUT }}
        className="flex items-center gap-2 overflow-x-auto no-scrollbar"
      >
        <span className="text-xs text-slate-400 dark:text-zinc-500 pr-1.5 shrink-0 whitespace-nowrap">
          Pintasan
        </span>
        {quickActions.map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.id}
              id={act.id}
              type="button"
              onClick={act.onClick}
              className="group inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 dark:border-white/[0.1] bg-white dark:bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-zinc-300 hover:border-slate-300 dark:hover:border-white/[0.2] hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/[0.07] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Icon className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-500 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors" />
              <span>{act.label}</span>
            </button>
          );
        })}
      </motion.div>

      {/* Main Split: Revenue & Traffic Charts & Best Sellers */}
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, delay: 0.22, ease: EASE_OUT }}
        className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch"
      >
        <RevenueTrafficChartCard
          transactions={transactions}
          expenses={expenses}
          formatCurrency={formatCurrency}
          onOpenCashflowReport={() => {
            setCurrentTab('reports');
            setReportSubTab('cashflow');
          }}
        />

        {/* Right Col: Produk Terlaris */}
        <section className={`${WHITE_CARD_CLASS} p-5 sm:p-6 flex flex-col transition-colors duration-300`}>
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-white/[0.08]">
            <div>
              <h2 className="text-[15px] font-semibold text-slate-900 dark:text-slate-50 tracking-tight">
                Produk Terlaris
              </h2>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                Peringkat penjualan tertinggi
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setCurrentTab('reports');
                setReportSubTab('product_sales');
              }}
              className="text-xs font-medium text-slate-600 hover:text-orange-600 dark:text-zinc-300 dark:hover:text-orange-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Semua
            </button>
          </div>

          <div className="flex-1 divide-y divide-slate-100 dark:divide-white/[0.07] mt-1">
            {bestSellers.length === 0 ? (
              <div className="py-12 text-center flex flex-col items-center gap-2">
                <EmptyDataIllustration className="h-16 w-16" />
                <p className="text-xs font-medium text-slate-600 dark:text-zinc-300">
                  Belum ada produk terdaftar.
                </p>
                <button
                  type="button"
                  onClick={() => setCurrentTab('products')}
                  className="text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
                >
                  Tambah produk pertama
                </button>
              </div>
            ) : (
              bestSellers.map((prod, index) => {
                const maxSold = bestSellers[0]?.soldCount || 1;
                const percent = Math.max(0.03, (prod.soldCount || 0) / maxSold);
                const isLowStock = prod.stock <= (prod.minStockAlert ?? 5);
                const imgBroken = brokenImages[prod.id];

                return (
                  <motion.button
                    key={prod.id}
                    type="button"
                    onClick={() => setCurrentTab('products')}
                    initial={prefersReducedMotion ? false : { opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.34,
                      delay: 0.26 + index * 0.05,
                      ease: EASE_OUT,
                    }}
                    className="group w-full text-left flex items-center gap-3 py-3.5 rounded-lg transition-colors hover:bg-slate-50/90 dark:hover:bg-white/[0.04] px-2 -mx-2 cursor-pointer"
                  >
                    <span className="text-xs font-medium text-slate-400 dark:text-zinc-500 tabular-nums w-4 shrink-0">
                      {index + 1}.
                    </span>

                    {prod.image && !imgBroken ? (
                      <img
                        src={prod.image}
                        alt={prod.name}
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [prod.id]: true }))
                        }
                        className="h-10 w-10 rounded-xl object-cover bg-slate-100 dark:bg-white/[0.08] border border-slate-100 dark:border-white/[0.06] shrink-0 transition-transform duration-300 group-hover:scale-105"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-white/[0.08] flex items-center justify-center text-slate-400 dark:text-zinc-400 shrink-0">
                        <Package className="h-4 w-4" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-50 truncate group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                          {prod.name}
                        </h3>
                        <span className="text-xs font-semibold text-slate-700 dark:text-zinc-200 tabular-nums shrink-0">
                          {prod.soldCount || 0} unit
                        </span>
                      </div>

                      <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-100 dark:bg-white/[0.08] overflow-hidden">
                        <motion.div
                          initial={prefersReducedMotion ? false : { scaleX: 0 }}
                          animate={{ scaleX: percent }}
                          transition={{
                            duration: 0.65,
                            delay: 0.3 + index * 0.055,
                            ease: EASE_OUT,
                          }}
                          style={{ transformOrigin: 'left center' }}
                          className={`h-full w-full rounded-full ${
                            index === 0 ? 'bg-orange-600 dark:bg-orange-400' : 'bg-slate-800 dark:bg-zinc-300'
                          }`}
                        />
                      </div>

                      <div className="mt-1 flex items-center gap-1.5 text-[11px] tabular-nums text-slate-500 dark:text-zinc-400">
                        <span>{formatCurrency(prod.sellingPrice)}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            isLowStock
                              ? 'text-amber-700 dark:text-amber-400 font-medium'
                              : ''
                          }
                        >
                          Stok {prod.stock}
                        </span>
                      </div>
                    </div>
                  </motion.button>
                );
              })
            )}
          </div>
        </section>
      </motion.div>

      {/* Recent Transactions Table */}
      <motion.section
        initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, delay: 0.3, ease: EASE_OUT }}
        className={`${WHITE_CARD_CLASS} overflow-hidden transition-colors duration-300`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-white/[0.08]">
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900 dark:text-slate-50 tracking-tight">
              Transaksi Terakhir
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
              Klik baris nota untuk melihat rincian item secara langsung
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {transactions.length > 0 && (
              <div
                role="tablist"
                aria-label="Filter metode pembayaran"
                className="inline-flex max-w-full overflow-x-auto no-scrollbar rounded-xl bg-slate-100/90 dark:bg-white/[0.06] p-1"
              >
                {filterTabs.map((tab) => {
                  const active = methodFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setMethodFilter(tab.id);
                        setExpandedTrxId(null);
                      }}
                      className={`relative rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'text-slate-900 dark:text-white font-semibold'
                          : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="trx-method-pill"
                          transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                          className="absolute inset-0 rounded-lg bg-white dark:bg-[#22242C] shadow-[0_1px_3px_rgba(15,23,42,0.08)]"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => setCurrentTab('transactions')}
              className="rounded-lg border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-100 hover:border-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.12] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Lihat semua
            </button>
          </div>
        </div>

        {transactions.length === 0 ? (
          <div className="px-5 py-12 text-center space-y-2 flex flex-col items-center">
            <EmptyDataIllustration className="h-20 w-20" />
            <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
              Belum ada transaksi tercatat
            </p>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Mulai penjualan pertama Anda dari layar Kasir POS.
            </p>
            <button
              type="button"
              onClick={() => setCurrentTab('pos')}
              className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600 dark:hover:bg-orange-400 transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Buka Kasir</span>
            </button>
          </div>
        ) : recentTransactions.length === 0 ? (
          <div className="px-5 py-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Tidak ada transaksi dengan metode {methodFilter}
            </p>
            <button
              type="button"
              onClick={() => setMethodFilter('Semua')}
              className="text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline cursor-pointer"
            >
              Tampilkan semua transaksi
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.03] text-slate-500 dark:text-zinc-400">
                  <th className="py-2.5 pl-5 pr-2 font-medium w-8" aria-label="Rincian" />
                  <th className="py-2.5 px-4 font-medium">No. Nota</th>
                  <th className="py-2.5 px-4 font-medium">Pelanggan</th>
                  <th className="py-2.5 px-4 font-medium">Waktu</th>
                  <th className="py-2.5 px-4 font-medium">Metode</th>
                  <th className="py-2.5 px-4 font-medium">Status</th>
                  <th className="py-2.5 px-4 font-medium text-right">Total</th>
                  <th className="py-2.5 px-5 font-medium text-right">Struk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.07]">
                <AnimatePresence initial={false}>
                  {recentTransactions.map((trx) => {
                    const isExpanded = expandedTrxId === trx.id;
                    return (
                      <React.Fragment key={trx.id}>
                        <motion.tr
                          layout="position"
                          initial={prefersReducedMotion ? false : { opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={prefersReducedMotion ? undefined : { opacity: 0, y: -3 }}
                          transition={{ duration: 0.2, ease: EASE_OUT }}
                          onClick={() =>
                            setExpandedTrxId((prev) => (prev === trx.id ? null : trx.id))
                          }
                          className={`cursor-pointer transition-colors ${
                            isExpanded
                              ? 'bg-slate-50/90 dark:bg-white/[0.05]'
                              : 'hover:bg-slate-50/70 dark:hover:bg-white/[0.03]'
                          }`}
                        >
                          <td className="py-3 pl-5 pr-2">
                            <ChevronDown
                              className={`h-3.5 w-3.5 text-slate-400 dark:text-zinc-500 transition-transform duration-200 ${
                                isExpanded ? 'rotate-180 text-slate-900 dark:text-white' : ''
                              }`}
                            />
                          </td>
                          <td className="py-3 px-4 font-mono font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                            {trx.orderNumber}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-800 dark:text-slate-100 whitespace-nowrap">
                            {trx.customer ? trx.customer.name : 'Umum'}
                          </td>
                          <td className="py-3 px-4 text-slate-500 dark:text-zinc-300 tabular-nums whitespace-nowrap">
                            {trx.date} · {trx.time}
                          </td>
                          <td className="py-3 px-4 text-slate-700 dark:text-zinc-200 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5">
                              {trx.paymentMethod === 'Tunai' ? (
                                <Banknote className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-400" />
                              ) : trx.paymentMethod === 'Transfer Bank' ? (
                                <Building className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-400" />
                              ) : trx.paymentMethod === 'QRIS' ? (
                                <QrCode className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />
                              ) : (
                                <CreditCard className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-400" />
                              )}
                              {trx.paymentMethod}
                            </span>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 font-medium ${
                                trx.status === 'Selesai'
                                  ? 'text-emerald-700 dark:text-emerald-300'
                                  : trx.status === 'Tertunda'
                                  ? 'text-amber-700 dark:text-amber-300'
                                  : 'text-rose-700 dark:text-rose-300'
                              }`}
                            >
                              {trx.status === 'Selesai' ? (
                                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                              ) : trx.status === 'Tertunda' ? (
                                <Clock className="h-3.5 w-3.5 shrink-0" />
                              ) : (
                                <XCircle className="h-3.5 w-3.5 shrink-0" />
                              )}
                              {trx.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white text-right tabular-nums whitespace-nowrap">
                            {formatCurrency(trx.total)}
                          </td>
                          <td className="py-3 px-5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={(e) => handleOpenReceipt(trx, e)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-white/[0.06] px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-100 hover:border-slate-300 hover:bg-slate-50 dark:hover:bg-white/[0.12] transition-colors cursor-pointer"
                              title="Lihat & Cetak Struk"
                            >
                              <Printer className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-300" />
                              <span className="hidden sm:inline">Cetak</span>
                            </button>
                          </td>
                        </motion.tr>

                        {/* Animated Expandable Detail Preview */}
                        {isExpanded && (
                          <tr className="bg-slate-50/75 dark:bg-white/[0.025]">
                            <td colSpan={8} className="p-0">
                              <motion.div
                                initial={prefersReducedMotion ? false : { opacity: 0, y: -5 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.2, ease: EASE_OUT }}
                                className="px-6 sm:px-11 py-4 flex flex-col md:flex-row md:items-start justify-between gap-5 border-t border-slate-200/60 dark:border-white/[0.06]"
                              >
                                <div className="flex-1 min-w-0 space-y-2">
                                  <p className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                                    Rincian Item ({trx.items.length}) · Kasir: {trx.cashierName}
                                  </p>
                                  <div className="divide-y divide-slate-200/60 dark:divide-white/[0.06]">
                                    {trx.items.map((item, idx) => (
                                      <div
                                        key={`${trx.id}-${item.productId}-${idx}`}
                                        className="flex items-center justify-between gap-4 py-1.5 text-xs"
                                      >
                                        <span className="text-slate-700 dark:text-slate-100 truncate">
                                          {item.productName}{' '}
                                          <span className="text-slate-400 dark:text-zinc-400 tabular-nums">
                                            ×{item.quantity}
                                          </span>
                                        </span>
                                        <span className="font-medium text-slate-900 dark:text-white tabular-nums shrink-0">
                                          {formatCurrency(item.price * item.quantity)}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>

                                <div className="w-full md:w-60 shrink-0 md:border-l md:border-slate-200/80 md:dark:border-white/[0.08] md:pl-5 space-y-1.5 text-xs tabular-nums">
                                  <div className="flex justify-between text-slate-500 dark:text-zinc-400">
                                    <span>Subtotal</span>
                                    <span>{formatCurrency(trx.subtotal)}</span>
                                  </div>
                                  {trx.discount > 0 && (
                                    <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                                      <span>Diskon</span>
                                      <span>-{formatCurrency(trx.discount)}</span>
                                    </div>
                                  )}
                                  {trx.tax > 0 && (
                                    <div className="flex justify-between text-slate-500 dark:text-zinc-400">
                                      <span>Pajak</span>
                                      <span>{formatCurrency(trx.tax)}</span>
                                    </div>
                                  )}
                                  <div className="flex justify-between font-semibold text-slate-900 dark:text-white pt-1.5 border-t border-slate-200/70 dark:border-white/[0.08]">
                                    <span>Total Bayar</span>
                                    <span>{formatCurrency(trx.total)}</span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={(e) => handleOpenReceipt(trx, e)}
                                    className="mt-2 w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 dark:bg-orange-500 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600 dark:hover:bg-orange-400 transition-colors cursor-pointer"
                                  >
                                    <Printer className="h-3.5 w-3.5" />
                                    <span>Cetak Struk Lengkap</span>
                                  </button>
                                </div>
                              </motion.div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </motion.section>
    </div>
  );
};
