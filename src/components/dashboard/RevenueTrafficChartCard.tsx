import React, { useMemo, useState, useEffect, useId } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, TrendingUp, Activity, Layers } from 'lucide-react';
import { ExpenseRecord, Transaction } from '../../types';
import { formatLocalDateToISO, isDateInRange } from '../../utils/dateUtils';
import { EmptyDataIllustration } from '../brand/AnimatedIllustrations';
import { AnimatedNumber } from '../ui/AnimatedNumber';

type ChartMode = 'revenue' | 'traffic' | 'combined';
type ChartRange = 7 | 14 | 30;

interface DailyDatum {
  key: string;
  label: string;
  fullLabel: string;
  revenue: number;
  expenses: number;
  net: number;
  traffic: number;
  avgTicket: number;
}

interface RevenueTrafficChartCardProps {
  transactions: Transaction[];
  expenses: ExpenseRecord[];
  formatCurrency: (amount: number) => string;
  onOpenCashflowReport: () => void;
}

function formatCompactRupiah(value: number): string {
  if (value === 0) return '0';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}${(abs / 1_000_000_000).toFixed(1).replace('.0', '')}M`;
  if (abs >= 1_000_000) return `${sign}${(abs / 1_000_000).toFixed(1).replace('.0', '')}jt`;
  if (abs >= 1_000) return `${sign}${Math.round(abs / 1_000)}rb`;
  return `${sign}${abs}`;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: DailyDatum }>;
  mode: ChartMode;
  formatCurrency: (val: number) => string;
}

const ChartTooltip: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  mode,
  formatCurrency,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;

  return (
    <div className="min-w-[208px] rounded-xl border border-slate-200/90 dark:border-white/12 bg-white/98 dark:bg-[#14151a]/95 backdrop-blur-xl p-3.5 text-xs text-slate-800 dark:text-slate-100 shadow-[0_14px_36px_-10px_rgba(15,23,42,0.16)] dark:shadow-[0_20px_42px_-12px_rgba(0,0,0,0.68)]">
      <p className="font-semibold text-slate-900 dark:text-white pb-2 mb-2 border-b border-slate-100 dark:border-white/10">
        {d.fullLabel}
      </p>

      <div className="space-y-1.5 tabular-nums">
        {(mode === 'revenue' || mode === 'combined') && (
          <div className="flex items-center justify-between gap-5">
            <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-zinc-300">
              <span className="h-2 w-2 rounded-full bg-orange-600 dark:bg-orange-400" />
              Pendapatan
            </span>
            <span className="font-semibold text-slate-900 dark:text-white">{formatCurrency(d.revenue)}</span>
          </div>
        )}

        {mode === 'revenue' && (
          <div className="flex items-center justify-between gap-5">
            <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-zinc-300">
              <span className="h-2 w-2 rounded-full bg-rose-500 dark:bg-rose-400" />
              Pengeluaran
            </span>
            <span className="font-semibold text-rose-600 dark:text-rose-300">{formatCurrency(d.expenses)}</span>
          </div>
        )}

        {(mode === 'traffic' || mode === 'combined') && (
          <div className="flex items-center justify-between gap-5">
            <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-zinc-300">
              <span className="h-2 w-2 rounded-full bg-teal-600 dark:bg-teal-400" />
              Trafik Nota
            </span>
            <span className="font-semibold text-teal-700 dark:text-teal-300">{d.traffic} transaksi</span>
          </div>
        )}

        {mode === 'traffic' && (
          <div className="flex items-center justify-between gap-5 pt-1.5 border-t border-slate-100 dark:border-white/10">
            <span className="text-slate-500 dark:text-zinc-400">Rata-rata / nota</span>
            <span className="font-semibold text-slate-900 dark:text-white">{formatCurrency(d.avgTicket)}</span>
          </div>
        )}

        {mode === 'revenue' && (
          <div className="flex items-center justify-between gap-5 pt-1.5 border-t border-slate-100 dark:border-white/10">
            <span className="text-slate-500 dark:text-zinc-400">Arus bersih</span>
            <span className={`font-semibold ${d.net >= 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-rose-600 dark:text-rose-300'}`}>
              {d.net >= 0 ? '+' : ''}
              {formatCurrency(d.net)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export const RevenueTrafficChartCard: React.FC<RevenueTrafficChartCardProps> = ({
  transactions,
  expenses,
  formatCurrency,
  onOpenCashflowReport,
}) => {
  const [mode, setMode] = useState<ChartMode>('combined');
  const [range, setRange] = useState<ChartRange>(7);
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );
  const prefersReducedMotion = useReducedMotion();
  const uid = useId().replace(/:/g, '');

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    const update = () => setIsDark(root.classList.contains('dark'));
    update();

    const observer = new MutationObserver(update);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const series = useMemo<DailyDatum[]>(() => {
    const dayLabels = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const monthShort = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const today = new Date();
    const rows: DailyDatum[] = [];

    for (let i = range - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = formatLocalDateToISO(d);

      const dayTrx = transactions.filter(
        (t) => t.status === 'Selesai' && isDateInRange(t.date, t.timestamp, iso, iso)
      );
      const revenue = dayTrx.reduce((sum, t) => sum + t.total, 0);
      const traffic = dayTrx.length;
      const dayExpenses = expenses
        .filter((e) => isDateInRange(e.date, e.timestamp, iso, iso))
        .reduce((sum, e) => sum + e.amount, 0);

      rows.push({
        key: iso,
        label:
          range === 7
            ? `${dayLabels[d.getDay()]} ${d.getDate()}`
            : `${d.getDate()} ${monthShort[d.getMonth()]}`,
        fullLabel: `${dayLabels[d.getDay()]}, ${d.getDate()} ${monthShort[d.getMonth()]} ${d.getFullYear()}`,
        revenue,
        expenses: dayExpenses,
        net: revenue - dayExpenses,
        traffic,
        avgTicket: traffic > 0 ? Math.round(revenue / traffic) : 0,
      });
    }

    return rows;
  }, [transactions, expenses, range]);

  const summary = useMemo(() => {
    const totalRevenue = series.reduce((s, d) => s + d.revenue, 0);
    const totalExpenses = series.reduce((s, d) => s + d.expenses, 0);
    const totalTraffic = series.reduce((s, d) => s + d.traffic, 0);
    const avgDailyTraffic = totalTraffic / range;
    const avgTicket = totalTraffic > 0 ? Math.round(totalRevenue / totalTraffic) : 0;
    const hasData = totalRevenue > 0 || totalExpenses > 0 || totalTraffic > 0;
    const peakRevenueDay = series.reduce<DailyDatum | null>(
      (best, cur) => (cur.revenue > (best?.revenue ?? 0) ? cur : best),
      null
    );
    const peakTrafficDay = series.reduce<DailyDatum | null>(
      (best, cur) => (cur.traffic > (best?.traffic ?? 0) ? cur : best),
      null
    );
    return {
      totalRevenue,
      totalExpenses,
      totalTraffic,
      avgDailyTraffic,
      avgTicket,
      hasData,
      peakRevenueDay,
      peakTrafficDay,
    };
  }, [series, range]);

  const axisTickColor = isDark ? '#9CA3AF' : '#64748B';
  const gridStroke = isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9';
  const revStroke = isDark ? '#FB923C' : '#EA580C';
  const expStroke = isDark ? '#FB7185' : '#E11D48';
  const trafficBarColor = isDark ? '#2DD4BF' : '#0D9488';

  const modeOptions: Array<{ id: ChartMode; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'combined', label: 'Gabungan', icon: Layers },
    { id: 'revenue', label: 'Pendapatan', icon: TrendingUp },
    { id: 'traffic', label: 'Trafik', icon: Activity },
  ];

  const revGradId = `rev-grad-${uid}`;
  const expGradId = `exp-grad-${uid}`;
  const trafGradId = `traf-grad-${uid}`;

  const chartAnimDuration = prefersReducedMotion ? 0 : 620;

  return (
    <section
      id="revenue-traffic-chart-card"
      className="lg:col-span-2 rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_10px_28px_-16px_rgba(15,23,42,0.08)] dark:bg-[#16171C] dark:border-white/[0.08] dark:shadow-none p-5 sm:p-6 flex flex-col justify-between gap-5 transition-colors duration-300"
    >
      {/* Top Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5 pb-4 border-b border-slate-100 dark:border-white/[0.08]">
        <div>
          <h2 className="text-[15px] font-semibold text-slate-900 dark:text-slate-50 tracking-tight">
            Pendapatan &amp; Trafik Penjualan
          </h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
            Penjualan dan pengeluaran {range} hari terakhir
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Chart Mode Switch */}
          <div className="inline-flex rounded-xl bg-slate-100/90 dark:bg-white/[0.06] p-1">
            {modeOptions.map((opt) => {
              const Icon = opt.icon;
              const active = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMode(opt.id)}
                  className={`relative inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-slate-900 dark:text-white font-semibold'
                      : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="chart-mode-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-white dark:bg-[#22242C] shadow-[0_1px_3px_rgba(15,23,42,0.08)]"
                    />
                  )}
                  <Icon
                    className={`relative z-10 h-3 w-3 shrink-0 transition-colors ${
                      active ? 'text-orange-600 dark:text-orange-400' : ''
                    }`}
                  />
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Range Switch */}
          <div className="inline-flex rounded-xl bg-slate-100/90 dark:bg-white/[0.06] p-1">
            {([7, 14, 30] as ChartRange[]).map((r) => {
              const active = range === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`relative rounded-lg px-2.5 py-1.5 text-[11px] font-medium tabular-nums transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-white font-semibold'
                      : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="chart-range-pill"
                      transition={{ type: 'spring', stiffness: 480, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-slate-900 dark:bg-orange-500 shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{r}H</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Inline Airy Summary Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 md:gap-x-5 gap-y-3 md:divide-x divide-slate-100 dark:divide-white/[0.08]">
        <button
          type="button"
          onClick={() => setMode('revenue')}
          className={`min-w-0 text-left transition-opacity cursor-pointer group ${
            mode === 'traffic' ? 'opacity-50 hover:opacity-100' : 'opacity-100'
          }`}
        >
          <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors truncate block">
            Pendapatan
          </span>
          <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5 truncate tracking-tight">
            <AnimatedNumber value={summary.totalRevenue} format={formatCurrency} duration={0.55} />
          </p>
        </button>

        <button
          type="button"
          onClick={() => setMode('traffic')}
          className={`min-w-0 text-left md:pl-5 transition-opacity cursor-pointer group ${
            mode === 'revenue' ? 'opacity-50 hover:opacity-100' : 'opacity-100'
          }`}
        >
          <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors truncate block">
            Total Trafik
          </span>
          <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5 tracking-tight">
            <AnimatedNumber
              value={summary.totalTraffic}
              format={(v) => `${Math.round(v)}`}
              duration={0.55}
            />{' '}
            <span className="text-[11px] font-normal text-slate-400 dark:text-zinc-400">nota</span>
          </p>
        </button>

        <button
          type="button"
          onClick={() => setMode('revenue')}
          className={`min-w-0 text-left md:pl-5 transition-opacity cursor-pointer group ${
            mode === 'traffic' ? 'opacity-50 hover:opacity-100' : 'opacity-100'
          }`}
        >
          <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors truncate block">
            Pengeluaran
          </span>
          <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5 truncate tracking-tight">
            <AnimatedNumber value={summary.totalExpenses} format={formatCurrency} duration={0.55} />
          </p>
        </button>

        <div className="min-w-0 text-left md:pl-5">
          <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 truncate block">
            Rata-rata / Nota
          </span>
          <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white tabular-nums mt-0.5 truncate tracking-tight">
            <AnimatedNumber value={summary.avgTicket} format={formatCurrency} duration={0.55} />
          </p>
        </div>
      </div>

      {/* Main Chart Viewport */}
      <div className="w-full h-[235px] sm:h-[280px] pt-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${mode}-${range}-${summary.hasData ? 'data' : 'empty'}`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -3 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="w-full h-full"
          >
            {!summary.hasData ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-500 dark:text-zinc-400">
                <EmptyDataIllustration className="h-20 w-20 mb-1" />
                <p className="font-medium text-slate-700 dark:text-slate-100">
                  Belum ada aktivitas {range} hari terakhir
                </p>
                <p className="mt-1">
                  Begitu ada transaksi atau catatan biaya, grafiknya muncul di sini.
                </p>
              </div>
            ) : mode === 'revenue' ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series} margin={{ top: 12, right: 8, left: -8, bottom: 0 }}>
                  <defs>
                    <linearGradient id={revGradId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={revStroke} stopOpacity={isDark ? 0.32 : 0.16} />
                      <stop offset="100%" stopColor={revStroke} stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id={expGradId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={expStroke} stopOpacity={isDark ? 0.26 : 0.12} />
                      <stop offset="100%" stopColor={expStroke} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: axisTickColor, fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    interval={range === 30 ? 4 : range === 14 ? 1 : 0}
                    dy={6}
                  />
                  <YAxis
                    tickFormatter={formatCompactRupiah}
                    tick={{ fill: axisTickColor, fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    width={54}
                  />
                  <Tooltip
                    cursor={{ stroke: isDark ? 'rgba(255,255,255,0.2)' : '#CBD5E1', strokeDasharray: '4 4' }}
                    content={<ChartTooltip mode="revenue" formatCurrency={formatCurrency} />}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke={revStroke}
                    strokeWidth={2.25}
                    fillOpacity={1}
                    fill={`url(#${revGradId})`}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: isDark ? '#16171C' : '#FFFFFF', fill: revStroke }}
                    animationDuration={chartAnimDuration}
                  />
                  <Area
                    type="monotone"
                    dataKey="expenses"
                    stroke={expStroke}
                    strokeWidth={1.85}
                    fillOpacity={1}
                    fill={`url(#${expGradId})`}
                    activeDot={{ r: 4.5, strokeWidth: 2, stroke: isDark ? '#16171C' : '#FFFFFF', fill: expStroke }}
                    animationDuration={chartAnimDuration}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : mode === 'traffic' ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series} margin={{ top: 12, right: 8, left: -16, bottom: 0 }} barCategoryGap="28%">
                  <defs>
                    <linearGradient id={trafGradId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={isDark ? '#2DD4BF' : '#0D9488'} stopOpacity={0.92} />
                      <stop offset="100%" stopColor={isDark ? '#0F766E' : '#14B8A6'} stopOpacity={0.62} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: axisTickColor, fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    interval={range === 30 ? 4 : range === 14 ? 1 : 0}
                    dy={6}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: axisTickColor, fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    width={42}
                  />
                  <Tooltip
                    cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : '#F8FAFC', radius: 8 }}
                    content={<ChartTooltip mode="traffic" formatCurrency={formatCurrency} />}
                  />
                  {summary.avgDailyTraffic > 0 && (
                    <ReferenceLine
                      y={summary.avgDailyTraffic}
                      stroke={revStroke}
                      strokeDasharray="4 4"
                      strokeOpacity={0.65}
                    />
                  )}
                  <Bar
                    dataKey="traffic"
                    fill={`url(#${trafGradId})`}
                    radius={[7, 7, 2, 2]}
                    maxBarSize={32}
                    animationDuration={chartAnimDuration}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={series} margin={{ top: 12, right: 6, left: -8, bottom: 0 }}>
                  <defs>
                    <linearGradient id={revGradId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={revStroke} stopOpacity={isDark ? 0.3 : 0.16} />
                      <stop offset="100%" stopColor={revStroke} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: axisTickColor, fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    interval={range === 30 ? 4 : range === 14 ? 1 : 0}
                    dy={6}
                  />
                  <YAxis
                    yAxisId="left"
                    tickFormatter={formatCompactRupiah}
                    tick={{ fill: axisTickColor, fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    width={54}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    allowDecimals={false}
                    tick={{ fill: axisTickColor, fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    width={34}
                  />
                  <Tooltip
                    cursor={{ fill: isDark ? 'rgba(255,255,255,0.035)' : '#F8FAFC' }}
                    content={<ChartTooltip mode="combined" formatCurrency={formatCurrency} />}
                  />
                  <Bar
                    yAxisId="right"
                    dataKey="traffic"
                    fill={trafficBarColor}
                    fillOpacity={isDark ? 0.42 : 0.22}
                    radius={[6, 6, 2, 2]}
                    maxBarSize={24}
                    animationDuration={chartAnimDuration}
                  />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="revenue"
                    stroke={revStroke}
                    strokeWidth={2.25}
                    fillOpacity={1}
                    fill={`url(#${revGradId})`}
                    activeDot={{ r: 5, strokeWidth: 2, stroke: isDark ? '#16171C' : '#FFFFFF', fill: revStroke }}
                    animationDuration={chartAnimDuration}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer Legend & Peak Day Metadata */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3.5 border-t border-slate-100 dark:border-white/[0.08] text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-500 dark:text-zinc-400">
          {(mode === 'revenue' || mode === 'combined') && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-orange-600 dark:bg-orange-400" />
              Pendapatan
            </span>
          )}
          {mode === 'revenue' && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-500 dark:bg-rose-400" />
              Pengeluaran
            </span>
          )}
          {(mode === 'traffic' || mode === 'combined') && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-teal-600 dark:bg-teal-400" />
              Trafik Nota
            </span>
          )}
          {mode !== 'traffic' && summary.peakRevenueDay && summary.peakRevenueDay.revenue > 0 && (
            <span className="text-[11px] tabular-nums">
              · Puncak {summary.peakRevenueDay.label}: {formatCompactRupiah(summary.peakRevenueDay.revenue)}
            </span>
          )}
          {mode === 'traffic' && summary.peakTrafficDay && summary.peakTrafficDay.traffic > 0 && (
            <span className="text-[11px] tabular-nums">
              · Puncak {summary.peakTrafficDay.label}: {summary.peakTrafficDay.traffic} nota
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenCashflowReport}
          className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-orange-600 dark:text-zinc-300 dark:hover:text-orange-400 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <span>Laporan arus kas</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
};

export default RevenueTrafficChartCard;
