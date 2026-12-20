import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  ShoppingBag,
  Users,
  AlertTriangle,
  ArrowRight,
  Printer,
  Banknote,
  CreditCard,
  Building,
  Plus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Transaction } from '../types';
import { isDateInRange, formatLocalDateToISO } from '../utils/dateUtils';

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

  // Real 7-day rolling cashflow series
  const dailySeries = useMemo(() => {
    const dayLabels = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const today = new Date();
    const rows = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = formatLocalDateToISO(d);

      const inVal = transactions
        .filter(
          (t) =>
            t.status === 'Selesai' &&
            isDateInRange(t.date, t.timestamp, iso, iso)
        )
        .reduce((sum, t) => sum + t.total, 0);

      const outVal = expenses
        .filter((e) => isDateInRange(e.date, e.timestamp, iso, iso))
        .reduce((sum, e) => sum + e.amount, 0);

      rows.push({
        label: dayLabels[d.getDay()],
        dateNum: d.getDate(),
        inVal,
        outVal,
      });
    }
    return rows;
  }, [transactions, expenses]);

  const maxChartVal = useMemo(() => {
    const peak = Math.max(
      ...dailySeries.flatMap((d) => [d.inVal, d.outVal]),
      0
    );
    return peak > 0 ? peak : 1;
  }, [dailySeries]);

  const weeklyCashInTotal = dailySeries.reduce((s, d) => s + d.inVal, 0);
  const weeklyCashOutTotal = dailySeries.reduce((s, d) => s + d.outVal, 0);
  const hasChartData = weeklyCashInTotal > 0 || weeklyCashOutTotal > 0;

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
    <div id="dashboard-view" className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Ringkasan Toko
          </h1>
          <p className="text-xs text-slate-600 dark:text-zinc-300 mt-1">
            {todayFormatted}
            <span aria-hidden="true" className="mx-1.5 text-slate-300 dark:text-zinc-600">·</span>
            <span>Periode: {timeframe}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Interactive Period Segmented Control */}
          <div className="inline-flex max-w-full overflow-x-auto no-scrollbar rounded-lg bg-slate-200/80 dark:bg-white/[0.08] p-0.5 border border-transparent dark:border-white/[0.08]">
            {(['Hari Ini', '7 Hari', 'Bulan Ini'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTimeframe(t)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  timeframe === t
                    ? 'bg-white text-slate-900 dark:bg-[#1B1E25] dark:text-white font-semibold shadow-2xs'
                    : 'text-slate-700 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <button
            id="dash-open-pos-btn"
            type="button"
            onClick={() => setCurrentTab('pos')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-indigo-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Transaksi Baru</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Strip (matte black / hitam doff cards with smooth hover lift) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          id="kpi-total-sales"
          type="button"
          onClick={() => {
            setCurrentTab('reports');
            setReportSubTab('cashflow');
          }}
          className="text-left rounded-2xl matte-card p-5 cursor-pointer"
        >
          <div className="flex items-center justify-between text-zinc-200">
            <span className="text-xs font-medium">Total Penjualan</span>
            <TrendingUp className="h-4 w-4 text-zinc-300" />
          </div>
          <p className="text-2xl font-bold text-white tracking-tight tabular-nums mt-2.5">
            {formatCurrency(totalSalesAmount)}
          </p>
          <p className="text-xs text-zinc-300 mt-2 tabular-nums">
            Pengeluaran: {formatCurrency(totalExpenseAmount)}
          </p>
        </button>

        <button
          id="kpi-total-transactions"
          type="button"
          onClick={() => setCurrentTab('transactions')}
          className="text-left rounded-2xl matte-card p-5 cursor-pointer"
        >
          <div className="flex items-center justify-between text-zinc-200">
            <span className="text-xs font-medium">Transaksi Selesai</span>
            <ShoppingBag className="h-4 w-4 text-zinc-300" />
          </div>
          <p className="text-2xl font-bold text-white tracking-tight tabular-nums mt-2.5">
            {totalTransactionCount}
          </p>
          <p className="text-xs text-zinc-300 mt-2 tabular-nums">
            Rata-rata {formatCurrency(avgOrderValue)} / nota
          </p>
        </button>

        <button
          id="kpi-customers"
          type="button"
          onClick={() => setCurrentTab('customers')}
          className="text-left rounded-2xl matte-card p-5 cursor-pointer"
        >
          <div className="flex items-center justify-between text-zinc-200">
            <span className="text-xs font-medium">Pelanggan Terdaftar</span>
            <Users className="h-4 w-4 text-zinc-300" />
          </div>
          <p className="text-2xl font-bold text-white tracking-tight tabular-nums mt-2.5">
            {customers.length}
          </p>
          <p className="text-xs text-zinc-300 mt-2">
            Total member aktif toko
          </p>
        </button>

        <button
          id="kpi-low-stock"
          type="button"
          onClick={() => setCurrentTab('products')}
          className="text-left rounded-2xl matte-card p-5 cursor-pointer"
        >
          <div className="flex items-center justify-between text-zinc-200">
            <span className="text-xs font-medium">Stok Menipis</span>
            <AlertTriangle className={`h-4 w-4 ${lowStockProducts.length > 0 ? 'text-amber-300' : 'text-zinc-300'}`} />
          </div>
          <p className={`text-2xl font-bold tracking-tight tabular-nums mt-2.5 ${lowStockProducts.length > 0 ? 'text-amber-300' : 'text-white'}`}>
            {lowStockProducts.length}
          </p>
          <p className="text-xs text-zinc-300 mt-2">
            {lowStockProducts.length > 0 ? 'Perlu restok segera' : 'Seluruh stok aman'}
          </p>
        </button>
      </div>

      {/* Main Split: 7-Day Cashflow Chart & Best Sellers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {/* Left 2 Cols: 7-Day Cashflow */}
        <section className="lg:col-span-2 rounded-2xl matte-surface p-5 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-white/[0.08]">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">Arus Kas 7 Hari Terakhir</h2>
              <p className="text-xs text-slate-500 dark:text-zinc-300 mt-0.5">
                Perbandingan pemasukan penjualan dan pengeluaran operasional
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-zinc-300 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-indigo-600 dark:bg-indigo-400" aria-hidden="true" />
                Pemasukan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-rose-400" aria-hidden="true" />
                Pengeluaran
              </span>
            </div>
          </div>

          <div className="py-6 flex-1 flex flex-col justify-end">
            {hasChartData ? (
              <div className="flex items-end justify-between gap-1 sm:gap-2.5 md:gap-3 h-48 pt-6">
                {dailySeries.map((item, idx) => {
                  const inHeight = item.inVal > 0 ? Math.max(4, Math.round((item.inVal / maxChartVal) * 100)) : 0;
                  const outHeight = item.outVal > 0 ? Math.max(4, Math.round((item.outVal / maxChartVal) * 100)) : 0;
                  return (
                    <div key={idx} className="flex-1 min-w-0 flex flex-col items-center gap-2 h-full justify-end group">
                      <div className="relative flex items-end justify-center gap-0.5 sm:gap-1.5 w-full h-full">
                        <div
                          style={{ height: `${inHeight}%` }}
                          className="w-full max-w-[20px] rounded-t-sm bg-indigo-600 dark:bg-indigo-400 group-hover:bg-indigo-700 dark:group-hover:bg-indigo-300 transition-colors relative"
                          title={`Pemasukan: ${formatCurrency(item.inVal)}`}
                        />
                        <div
                          style={{ height: `${outHeight}%` }}
                          className="w-full max-w-[20px] rounded-t-sm bg-rose-400 group-hover:bg-rose-500 dark:group-hover:bg-rose-300 transition-colors relative"
                          title={`Pengeluaran: ${formatCurrency(item.outVal)}`}
                        />
                      </div>
                      <span className="text-[10px] sm:text-[11px] font-medium text-slate-600 dark:text-zinc-300 tabular-nums text-center leading-tight whitespace-nowrap">
                        <span className="block sm:inline">{item.label}</span>
                        <span className="hidden sm:inline"> </span>
                        <span className="block sm:inline">{item.dateNum}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="h-48 flex flex-col items-center justify-center text-center text-xs text-slate-500 dark:text-zinc-300">
                <p className="font-medium text-slate-700 dark:text-slate-100">Belum ada aktivitas 7 hari terakhir</p>
                <p className="mt-1">Transaksi penjualan dan pengeluaran baru akan otomatis muncul di grafik ini.</p>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-4 border-t border-slate-100 dark:border-white/[0.08] text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600 dark:text-zinc-300 tabular-nums">
              <span>
                Masuk <strong className="font-semibold text-slate-900 dark:text-white">{formatCurrency(weeklyCashInTotal)}</strong>
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600 hidden sm:inline">·</span>
              <span>
                Keluar <strong className="font-semibold text-slate-900 dark:text-white">{formatCurrency(weeklyCashOutTotal)}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setCurrentTab('reports');
                setReportSubTab('cashflow');
              }}
              className="inline-flex items-center gap-1 font-semibold text-indigo-700 hover:text-indigo-900 dark:text-indigo-300 dark:hover:text-indigo-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Laporan arus kas</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>

        {/* Right Col: Produk Terlaris */}
        <section className="rounded-2xl matte-surface p-5 flex flex-col">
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
              className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 dark:text-indigo-300 dark:hover:text-indigo-200 cursor-pointer whitespace-nowrap"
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
                  <div key={prod.id} className="flex items-center gap-3 py-3">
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
                      <div className="mt-1.5 h-1 w-full rounded-full bg-slate-100 dark:bg-white/[0.1] overflow-hidden">
                        <div
                          style={{ width: `${percent}%` }}
                          className="h-full rounded-full bg-indigo-600 dark:bg-indigo-400"
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Recent Transactions Table */}
      <section className="rounded-2xl matte-surface overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-white/[0.08]">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">Transaksi Terakhir</h2>
            <p className="text-xs text-slate-500 dark:text-zinc-300 mt-0.5">Lima transaksi terbaru di kasir</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentTab('transactions')}
              className="rounded-lg border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.12] transition-colors cursor-pointer whitespace-nowrap"
            >
              Lihat semua
            </button>
          </div>
        </div>

        {transactions.length === 0 ? (
          <div className="px-5 py-12 text-center space-y-2">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-100">Belum ada transaksi tercatat</p>
            <p className="text-xs text-slate-500 dark:text-zinc-300">Mulai penjualan pertama Anda dari layar Kasir POS.</p>
            <button
              type="button"
              onClick={() => setCurrentTab('pos')}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-indigo-500 transition-colors cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Buka Kasir</span>
            </button>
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
                  <tr key={trx.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.04] transition-colors">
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
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-white/[0.06] px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-100 hover:border-slate-300 hover:text-slate-900 dark:hover:bg-white/[0.12] dark:hover:text-white transition-colors cursor-pointer"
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
      </section>
    </div>
  );
};
