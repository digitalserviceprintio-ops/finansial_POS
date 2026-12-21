import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  TrendingUp,
  ShoppingBag,
  Users,
  AlertTriangle,
  Printer,
  Banknote,
  CreditCard,
  Building,
  Plus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Transaction } from '../types';
import { isDateInRange, formatLocalDateToISO } from '../utils/dateUtils';
import { EmptyDataIllustration } from '../components/brand/AnimatedIllustrations';
import { RevenueTrafficChartCard } from '../components/dashboard/RevenueTrafficChartCard';
import { InteractivePos3DScene } from '../components/dashboard/InteractivePos3DScene';
import { MagneticButton } from '../components/ui/MagneticButton';
import { Tilt3DCard } from '../components/ui/Tilt3DCard';

export const DashboardView: React.FC = () => {
  const {
    transactions,
    expenses,
    products,
    customers,
    formatCurrency,
    setCurrentTab,
    setReportSubTab,
    setCompletedTransaction,
    setIsReceiptModalOpen,
  } = useApp();

  const [timeframe, setTimeframe] = useState<'Hari Ini' | '7 Hari' | 'Bulan Ini'>('Bulan Ini');

  // Date range derived from timeframe
  const { startISO, endISO } = useMemo(() => {
    const today = new Date();
    const end = formatLocalDateToISO(today);
    if (timeframe === 'Hari Ini') {
      return { startISO: end, endISO: end };
    }
    if (timeframe === '7 Hari') {
      const d = new Date(today);
      d.setDate(today.getDate() - 6);
      return { startISO: formatLocalDateToISO(d), endISO: end };
    }
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    return { startISO: formatLocalDateToISO(startOfMonth), endISO: end };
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

  const periodExpenses = useMemo(
    () =>
      expenses.filter((e) =>
        isDateInRange(e.date, e.timestamp, startISO, endISO)
      ),
    [expenses, startISO, endISO]
  );

  const totalSalesAmount = completedTrx.reduce((acc, t) => acc + t.total, 0);
  const totalExpenseAmount = periodExpenses.reduce((acc, e) => acc + e.amount, 0);
  const totalTransactionCount = completedTrx.length;
  const avgOrderValue =
    totalTransactionCount > 0 ? Math.round(totalSalesAmount / totalTransactionCount) : 0;
  const lowStockProducts = products.filter((p) => p.stock <= (p.minStockAlert ?? 5));

  // Best sellers sorted by sold count
  const bestSellers = useMemo(
    () =>
      [...products]
        .sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0))
        .slice(0, 5),
    [products]
  );

  const todayFormatted = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const handleOpenReceipt = (trx: Transaction) => {
    setCompletedTransaction(trx);
    setIsReceiptModalOpen(true);
  };

  return (
    <div id="dashboard-view" className="space-y-7 sm:space-y-8">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Ringkasan Toko
          </h1>
          <p className="text-xs sm:text-[13px] text-slate-600 dark:text-zinc-300 mt-1.5">
            {todayFormatted}
            <span aria-hidden="true" className="mx-2 text-slate-300 dark:text-zinc-600">·</span>
            <span>Periode: {timeframe}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Interactive Period Segmented Control */}
          <div className="inline-flex max-w-full overflow-x-auto no-scrollbar rounded-xl bg-[#EAE5DD] dark:bg-white/[0.08] p-1 border border-transparent dark:border-white/[0.08]">
            {(['Hari Ini', '7 Hari', 'Bulan Ini'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTimeframe(t)}
                className={`relative rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  timeframe === t
                    ? 'text-slate-900 dark:text-white font-semibold'
                    : 'text-slate-600 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white'
                }`}
              >
                {timeframe === t && (
                  <motion.span
                    layoutId="dash-period-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-white dark:bg-[#1E2027] shadow-xs"
                  />
                )}
                <span className="relative z-10">{t}</span>
              </button>
            ))}
          </div>

          <MagneticButton
            id="dash-open-pos-btn"
            type="button"
            onClick={() => setCurrentTab('pos')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 px-4 py-2.5 text-xs font-semibold text-white shadow-[0_8px_20px_-8px_rgba(234,88,12,0.55),inset_0_1px_0_rgba(255,255,255,0.28)] hover:brightness-105 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Transaksi Baru</span>
          </MagneticButton>
        </div>
      </motion.div>

      {/* 4 KPI Strip (Orange Kulit Jeruk tactile 3D tilt cards with parallax depth) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        <Tilt3DCard
          id="kpi-total-sales"
          staggerIndex={0}
          onClick={() => {
            setCurrentTab('reports');
            setReportSubTab('cashflow');
          }}
          className="text-left rounded-2xl p-5 cursor-pointer flex flex-col justify-between"
        >
          <span aria-hidden="true" className="orange-peel-sheen" />
          <div className="orange-layer-top flex items-center justify-between gap-2 text-orange-50/95">
            <span className="text-xs font-medium tracking-[0.01em]">Total Penjualan</span>
            <span className="orange-icon-chip flex h-7 w-7 items-center justify-center rounded-lg bg-white/18 border border-white/28 text-white shrink-0">
              <TrendingUp className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="orange-layer-value text-2xl font-bold text-white tracking-tight tabular-nums mt-3">
            {formatCurrency(totalSalesAmount)}
          </p>
          <p className="orange-layer-sub text-xs text-orange-50/88 mt-2 tabular-nums">
            Pengeluaran: {formatCurrency(totalExpenseAmount)}
          </p>
        </Tilt3DCard>

        <Tilt3DCard
          id="kpi-total-transactions"
          staggerIndex={1}
          onClick={() => setCurrentTab('transactions')}
          className="text-left rounded-2xl p-5 cursor-pointer flex flex-col justify-between"
        >
          <span aria-hidden="true" className="orange-peel-sheen" />
          <div className="orange-layer-top flex items-center justify-between gap-2 text-orange-50/95">
            <span className="text-xs font-medium tracking-[0.01em]">Transaksi Selesai</span>
            <span className="orange-icon-chip flex h-7 w-7 items-center justify-center rounded-lg bg-white/18 border border-white/28 text-white shrink-0">
              <ShoppingBag className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="orange-layer-value text-2xl font-bold text-white tracking-tight tabular-nums mt-3">
            {totalTransactionCount}
          </p>
          <p className="orange-layer-sub text-xs text-orange-50/88 mt-2 tabular-nums">
            Rata-rata {formatCurrency(avgOrderValue)} / nota
          </p>
        </Tilt3DCard>

        <Tilt3DCard
          id="kpi-customers"
          staggerIndex={2}
          onClick={() => setCurrentTab('customers')}
          className="text-left rounded-2xl p-5 cursor-pointer flex flex-col justify-between"
        >
          <span aria-hidden="true" className="orange-peel-sheen" />
          <div className="orange-layer-top flex items-center justify-between gap-2 text-orange-50/95">
            <span className="text-xs font-medium tracking-[0.01em]">Pelanggan Terdaftar</span>
            <span className="orange-icon-chip flex h-7 w-7 items-center justify-center rounded-lg bg-white/18 border border-white/28 text-white shrink-0">
              <Users className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="orange-layer-value text-2xl font-bold text-white tracking-tight tabular-nums mt-3">
            {customers.length}
          </p>
          <p className="orange-layer-sub text-xs text-orange-50/88 mt-2">
            Total member aktif toko
          </p>
        </Tilt3DCard>

        <Tilt3DCard
          id="kpi-low-stock"
          staggerIndex={3}
          onClick={() => setCurrentTab('products')}
          className="text-left rounded-2xl p-5 cursor-pointer flex flex-col justify-between"
        >
          <span aria-hidden="true" className="orange-peel-sheen" />
          <div className="orange-layer-top flex items-center justify-between gap-2 text-orange-50/95">
            <span className="text-xs font-medium tracking-[0.01em]">Stok Menipis</span>
            <span
              className={`orange-icon-chip flex h-7 w-7 items-center justify-center rounded-lg shrink-0 ${
                lowStockProducts.length > 0
                  ? 'bg-white text-orange-600 border border-white/80'
                  : 'bg-white/18 border border-white/28 text-white'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="orange-layer-value text-2xl font-bold text-white tracking-tight tabular-nums mt-3">
            {lowStockProducts.length}
          </p>
          <p className="orange-layer-sub text-xs text-orange-50/90 mt-2 font-medium">
            {lowStockProducts.length > 0 ? 'Perlu restok segera' : 'Seluruh stok aman'}
          </p>
        </Tilt3DCard>
      </div>

      {/* Main Split: Revenue & Traffic Charts & Best Sellers */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
        className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-7 items-stretch"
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
        <section className="rounded-2xl matte-surface p-5 sm:p-6 flex flex-col">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-white/[0.08]">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">Produk Terlaris</h2>
              <p className="text-xs text-slate-500 dark:text-zinc-300 mt-0.5">Berdasarkan jumlah terjual</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setCurrentTab('reports');
                setReportSubTab('product_sales');
              }}
              className="text-xs font-semibold text-orange-700 hover:text-orange-900 dark:text-orange-300 dark:hover:text-orange-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              Semua
            </button>
          </div>

          <div className="flex-1 divide-y divide-slate-100 dark:divide-white/[0.08] mt-1">
            {bestSellers.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-500 dark:text-zinc-300">Belum ada produk terdaftar.</p>
            ) : (
              bestSellers.map((prod, index) => {
                const maxSold = bestSellers[0]?.soldCount || 1;
                const percent = Math.round(((prod.soldCount || 0) / maxSold) * 100);
                return (
                  <div key={prod.id} className="flex items-center gap-3 py-3.5">
                    <span className="text-xs font-medium text-slate-500 dark:text-zinc-400 tabular-nums w-4 shrink-0">
                      {index + 1}.
                    </span>
                    <img
                      src={prod.image}
                      alt={prod.name}
                      className="h-9 w-9 rounded-lg object-cover bg-slate-100 dark:bg-white/[0.08] shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-50 truncate">{prod.name}</h3>
                        <span className="text-xs font-medium text-slate-600 dark:text-zinc-300 tabular-nums shrink-0">
                          {prod.soldCount || 0} unit
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full rounded-full bg-orange-100/80 dark:bg-white/[0.08] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${percent}%` }}
                          transition={{ duration: 0.65, delay: 0.15 + index * 0.06, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full rounded-full bg-gradient-to-r from-orange-500 to-orange-600"
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </motion.div>

      {/* Recent Transactions Table */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, delay: 0.26, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-2xl matte-surface overflow-hidden"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-100 dark:border-white/[0.08]">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">Transaksi Terakhir</h2>
            <p className="text-xs text-slate-500 dark:text-zinc-300 mt-0.5">Lima transaksi terbaru di kasir</p>
          </div>
          <div className="flex items-center gap-2">
            <MagneticButton
              type="button"
              strength={0.22}
              maxOffset={6}
              onClick={() => setCurrentTab('transactions')}
              className="rounded-lg border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.12] transition-colors cursor-pointer whitespace-nowrap"
            >
              Lihat semua
            </MagneticButton>
          </div>
        </div>

        {transactions.length === 0 ? (
          <div className="px-5 py-10 text-center space-y-2 flex flex-col items-center">
            <EmptyDataIllustration className="h-20 w-20" />
            <p className="text-sm font-medium text-slate-800 dark:text-slate-100">Belum ada transaksi tercatat</p>
            <p className="text-xs text-slate-500 dark:text-zinc-300">Mulai penjualan pertama Anda dari layar Kasir POS.</p>
            <MagneticButton
              type="button"
              onClick={() => setCurrentTab('pos')}
              className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 px-4 py-2 text-xs font-semibold text-white hover:brightness-105 transition-all cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Buka Kasir</span>
            </MagneticButton>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/[0.1] bg-slate-50/70 dark:bg-white/[0.04] text-slate-600 dark:text-zinc-300">
                  <th className="py-2.5 px-5 font-medium">No. Nota</th>
                  <th className="py-2.5 px-4 font-medium">Pelanggan</th>
                  <th className="py-2.5 px-4 font-medium">Waktu</th>
                  <th className="py-2.5 px-4 font-medium">Metode</th>
                  <th className="py-2.5 px-4 font-medium">Status</th>
                  <th className="py-2.5 px-4 font-medium text-right">Total</th>
                  <th className="py-2.5 px-5 font-medium text-right">Struk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.07]">
                {transactions.slice(0, 5).map((trx) => (
                  <tr key={trx.id} className="hover:bg-orange-50/45 dark:hover:bg-white/[0.04] transition-colors">
                    <td className="py-3 px-5 font-mono font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {trx.orderNumber}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800 dark:text-slate-100">
                      {trx.customer ? trx.customer.name : 'Umum'}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-zinc-300 tabular-nums whitespace-nowrap">
                      {trx.date} · {trx.time}
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-zinc-200 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        {trx.paymentMethod === 'Tunai' ? (
                          <Banknote className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-400" />
                        ) : trx.paymentMethod === 'Transfer Bank' ? (
                          <Building className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-400" />
                        ) : (
                          <CreditCard className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-400" />
                        )}
                        {trx.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`font-medium ${
                          trx.status === 'Selesai'
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : trx.status === 'Tertunda'
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {trx.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white text-right tabular-nums whitespace-nowrap">
                      {formatCurrency(trx.total)}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleOpenReceipt(trx)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-white/[0.06] px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-100 hover:border-orange-300 hover:text-orange-700 dark:hover:bg-white/[0.12] dark:hover:text-orange-300 transition-colors cursor-pointer"
                        title="Lihat & Cetak Struk"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Cetak</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.section>

      {/* Interactive 3D GLTF Counter Showcase */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
      >
        <InteractivePos3DScene />
      </motion.div>
    </div>
  );
};
