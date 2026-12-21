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
import { motion } from 'motion/react';
import { ArrowRight, TrendingUp, Activity, Layers } from 'lucide-react';
import { ExpenseRecord, Transaction } from '../../types';
import { formatLocalDateToISO, isDateInRange } from '../../utils/dateUtils';
import { EmptyDataIllustration } from '../brand/AnimatedIllustrations';
import { MagneticButton } from '../ui/MagneticButton';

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
    <div className="min-w-[190px] rounded-xl border border-white/12 bg-[#14161b]/95 backdrop-blur-xl p-3 text-xs text-slate-100 shadow-[0_18px_38px_-12px_rgba(0,0,0,0.65)]">
      <p className="font-semibold text-white pb-2 mb-2 border-b border-white/10">
        {d.fullLabel}
      </p>

      <div className="space-y-1.5 tabular-nums">
        {(mode === 'revenue' || mode === 'combined') && (
          <div className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-zinc-300">
              <span className="h-2 w-2 rounded-full bg-[#00A2FF]" />
              Pendapatan
            </span>
            <span className="font-semibold text-white">{formatCurrency(d.revenue)}</span>
          </div>
        )}

        {mode === 'revenue' && (
          <div className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-zinc-300">
              <span className="h-2 w-2 rounded-full bg-rose-400" />
              Pengeluaran
            </span>
            <span className="font-semibold text-rose-300">{formatCurrency(d.expenses)}</span>
          </div>
        )}

        {(mode === 'traffic' || mode === 'combined') && (
          <div className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-zinc-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Trafik Nota
            </span>
            <span className="font-semibold text-emerald-300">{d.traffic} transaksi</span>
          </div>
        )}

        {mode === 'traffic' && (
          <div className="flex items-center justify-between gap-4 pt-1 border-t border-white/10">
            <span className="text-zinc-400">Rata-rata / nota</span>
            <span className="font-semibold text-white">{formatCurrency(d.avgTicket)}</span>
          </div>
        )}

        {mode === 'revenue' && (
          <div className="flex items-center justify-between gap-4 pt-1 border-t border-white/10">
            <span className="text-zinc-400">Arus bersih</span>
            <span className={`font-semibold ${d.net >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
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
  const uid = useId().replace(/:/g, '');

  // Keep Recharts grid/tick colors synced instantaneously with Light/Dark theme switch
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
    return { totalRevenue, totalExpenses, totalTraffic, avgDailyTraffic, avgTicket, hasData };
  }, [series, range]);

  const axisTickColor = isDark ? '#A1A1AA' : '#64748B';
  const gridStroke = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
  const revStroke = isDark ? '#38BDF8' : '#0066FF';
  const expStroke = isDark ? '#FB7185' : '#F43F5E';
  const trafficBarColor = isDark ? '#34D399' : '#10B981';

  const modeOptions: Array<{ id: ChartMode; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'combined', label: 'Gabungan', icon: Layers },
    { id: 'revenue', label: 'Pendapatan', icon: TrendingUp },
    { id: 'traffic', label: 'Trafik', icon: Activity },
  ];

  const revGradId = `rev-grad-${uid}`;
  const expGradId = `exp-grad-${uid}`;
  const trafGradId = `traf-grad-${uid}`;

  return (
    <section
      id="revenue-traffic-chart-card"
      className="lg:col-span-2 rounded-2xl matte-surface p-5 flex flex-col justify-between gap-4"
    >
      {/* Top Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-white/[0.08]">
        <div>
          <h2 className="text-sm sm:text-[15px] font-semibold text-slate-900 dark:text-slate-50 tracking-tight">
            Grafik Pendapatan &amp; Trafik
          </h2>
          <p className="text-xs text-slate-500 dark:text-zinc-300 mt-0.5">
            Pantau arus kas penjualan dan jumlah transaksi pelanggan dalam {range} hari terakhir
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Chart Mode Segmented Switch */}
          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-white/[0.07] p-0.5 border border-slate-200/70 dark:border-white/[0.08]">
            {modeOptions.map((opt) => {
              const Icon = opt.icon;
              const active = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMode(opt.id)}
                  className={`relative inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'text-slate-900 dark:text-white font-semibold'
                      : 'text-slate-600 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="chart-mode-pill"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      className="absolute inset-0 rounded-md bg-white dark:bg-[#1E222B] shadow-2xs border border-slate-200/70 dark:border-white/[0.1]"
                    />
                  )}
                  <Icon className="relative z-10 h-3 w-3 shrink-0" />
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Range Switch */}
          <div className="inline-flex rounded-lg bg-slate-100 dark:bg-white/[0.07] p-0.5 border border-slate-200/70 dark:border-white/[0.08]">
            {([7, 14, 30] as ChartRange[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-md px-2 py-1.5 text-[11px] font-medium tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                  range === r
                    ? 'bg-slate-900 text-white dark:bg-indigo-500 dark:text-white font-semibold'
                    : 'text-slate-600 hover:text-slate-900 dark:text-zinc-300 dark:hover:text-white'
                }`}
              >
                {r}H
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Inline KPI Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl bg-slate-50/90 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.07] px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
            <span className="h-2 w-2 rounded-full bg-[#0066FF] dark:bg-[#38BDF8]" />
            <span>Pendapatan</span>
          </div>
          <p className="text-sm font-bold text-slate-900 dark:text-white tabular-nums mt-1 truncate">
            {formatCurrency(summary.totalRevenue)}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50/90 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.07] px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
            <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400" />
            <span>Total Trafik</span>
          </div>
          <p className="text-sm font-bold text-slate-900 dark:text-white tabular-nums mt-1">
            {summary.totalTraffic}{' '}
            <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">nota</span>
          </p>
        </div>

        <div className="rounded-xl bg-slate-50/90 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.07] px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
            <span className="h-2 w-2 rounded-full bg-rose-500 dark:bg-rose-400" />
            <span>Pengeluaran</span>
          </div>
          <p className="text-sm font-bold text-slate-900 dark:text-white tabular-nums mt-1 truncate">
            {formatCurrency(summary.totalExpenses)}
          </p>
        </div>

        <div className="rounded-xl bg-slate-50/90 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/[0.07] px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
            <span className="h-2 w-2 rounded-full bg-indigo-500 dark:bg-indigo-400" />
            <span>Rata-rata / Nota</span>
          </div>
          <p className="text-sm font-bold text-slate-900 dark:text-white tabular-nums mt-1 truncate">
            {formatCurrency(summary.avgTicket)}
          </p>
        </div>
      </div>

      {/* Main Chart Viewport */}
      <div className="w-full h-[240px] sm:h-[265px] pt-1">
        {!summary.hasData ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-xs text-slate-500 dark:text-zinc-300">
            <EmptyDataIllustration className="h-20 w-20 mb-1" />
            <p className="font-medium text-slate-700 dark:text-slate-100">
              Belum ada aktivitas {range} hari terakhir
            </p>
            <p className="mt-1">
              Transaksi penjualan dan pengeluaran baru akan otomatis muncul di grafik ini.
            </p>
          </div>
        ) : mode === 'revenue' ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ top: 10, right: 8, left: -8, bottom: 0 }}>
              <defs>
                <linearGradient id={revGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={revStroke} stopOpacity={isDark ? 0.36 : 0.28} />
                  <stop offset="95%" stopColor={revStroke} stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id={expGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={expStroke} stopOpacity={isDark ? 0.32 : 0.24} />
                  <stop offset="95%" stopColor={expStroke} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: axisTickColor, fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                interval={range === 30 ? 4 : range === 14 ? 1 : 0}
              />
              <YAxis
                tickFormatter={formatCompactRupiah}
                tick={{ fill: axisTickColor, fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={54}
              />
              <Tooltip
                cursor={{ stroke: isDark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.18)', strokeDasharray: '3 3' }}
                content={<ChartTooltip mode="revenue" formatCurrency={formatCurrency} />}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke={revStroke}
                strokeWidth={2.4}
                fillOpacity={1}
                fill={`url(#${revGradId})`}
                activeDot={{ r: 5, strokeWidth: 2, stroke: isDark ? '#14161b' : '#ffffff', fill: revStroke }}
                animationDuration={550}
              />
              <Area
                type="monotone"
                dataKey="expenses"
                stroke={expStroke}
                strokeWidth={2}
                fillOpacity={1}
                fill={`url(#${expGradId})`}
                activeDot={{ r: 4.5, strokeWidth: 2, stroke: isDark ? '#14161b' : '#ffffff', fill: expStroke }}
                animationDuration={620}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : mode === 'traffic' ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={series} margin={{ top: 10, right: 8, left: -16, bottom: 0 }} barCategoryGap="22%">
              <defs>
                <linearGradient id={trafGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00A2FF" stopOpacity={0.95} />
                  <stop offset="100%" stopColor="#0066FF" stopOpacity={0.78} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: axisTickColor, fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                interval={range === 30 ? 4 : range === 14 ? 1 : 0}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: axisTickColor, fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                width={42}
              />
              <Tooltip
                cursor={{ fill: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.04)', radius: 8 }}
                content={<ChartTooltip mode="traffic" formatCurrency={formatCurrency} />}
              />
              {summary.avgDailyTraffic > 0 && (
                <ReferenceLine
                  y={summary.avgDailyTraffic}
                  stroke={isDark ? '#34D399' : '#10B981'}
                  strokeDasharray="4 4"
                  strokeOpacity={0.7}
                />
              )}
              <Bar
                dataKey="traffic"
                fill={`url(#${trafGradId})`}
                radius={[8, 8, 2, 2]}
                maxBarSize={36}
                animationDuration={520}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={series} margin={{ top: 10, right: 6, left: -8, bottom: 0 }}>
              <defs>
                <linearGradient id={revGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={revStroke} stopOpacity={isDark ? 0.34 : 0.25} />
                  <stop offset="95%" stopColor={revStroke} stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: axisTickColor, fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                interval={range === 30 ? 4 : range === 14 ? 1 : 0}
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
                cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.03)' }}
                content={<ChartTooltip mode="combined" formatCurrency={formatCurrency} />}
              />
              <Bar
                yAxisId="right"
                dataKey="traffic"
                fill={trafficBarColor}
                fillOpacity={isDark ? 0.55 : 0.42}
                radius={[6, 6, 2, 2]}
                maxBarSize={26}
                animationDuration={500}
              />
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="revenue"
                stroke={revStroke}
                strokeWidth={2.5}
                fillOpacity={1}
                fill={`url(#${revGradId})`}
                activeDot={{ r: 5, strokeWidth: 2, stroke: isDark ? '#14161b' : '#ffffff', fill: revStroke }}
                animationDuration={620}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Footer Legend & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-3 border-t border-slate-100 dark:border-white/[0.08] text-xs">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-600 dark:text-zinc-300">
          {(mode === 'revenue' || mode === 'combined') && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#0066FF] dark:bg-[#38BDF8]" />
              Pendapatan
            </span>
          )}
          {mode === 'revenue' && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-rose-500 dark:bg-rose-400" />
              Pengeluaran
            </span>
          )}
          {(mode === 'traffic' || mode === 'combined') && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-2.5 w-2.5 rounded-xs ${
                  mode === 'traffic' ? 'bg-[#0066FF]' : 'bg-emerald-500 dark:bg-emerald-400'
                }`}
              />
              Trafik Nota
            </span>
          )}
          {mode === 'traffic' && summary.avgDailyTraffic > 0 && (
            <span className="text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
              · Rata-rata {summary.avgDailyTraffic.toFixed(1)} nota/hari
            </span>
          )}
        </div>

        <MagneticButton
          type="button"
          strength={0.22}
          maxOffset={6}
          onClick={onOpenCashflowReport}
          className="inline-flex items-center gap-1 font-semibold text-indigo-700 hover:text-indigo-900 dark:text-indigo-300 dark:hover:text-indigo-200 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <span>Laporan arus kas</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </MagneticButton>
      </div>
    </section>
  );
};

export default RevenueTrafficChartCard;
