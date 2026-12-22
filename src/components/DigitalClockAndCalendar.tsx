import React, { useState, useEffect } from 'react';
import {
  Clock,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  TrendingUp,
  Receipt,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const DigitalClockAndCalendar: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { transactions, formatCurrency } = useApp();

  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  const [showCalendarPopover, setShowCalendarPopover] = useState(false);
  const [calendarViewDate, setCalendarViewDate] = useState<Date>(new Date());
  const [selectedDayDetail, setSelectedDayDetail] = useState<{
    dateStr: string;
    totalSales: number;
    count: number;
    transactions: typeof transactions;
  } | null>(null);

  // Live timer tick every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Format digital time (HH:mm:ss)
  const hours = String(currentTime.getHours()).padStart(2, '0');
  const minutes = String(currentTime.getMinutes()).padStart(2, '0');
  const seconds = String(currentTime.getSeconds()).padStart(2, '0');

  // Format Date in Indonesian
  const dayNameIndo = currentTime.toLocaleDateString('id-ID', { weekday: 'long' });
  const dateFormattedIndo = currentTime.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  // Calendar calculations
  const currentYear = calendarViewDate.getFullYear();
  const currentMonth = calendarViewDate.getMonth();

  const monthNames = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];

  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay(); // 0 = Sunday
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  const prevMonth = () => {
    setCalendarViewDate(new Date(currentYear, currentMonth - 1, 1));
    setSelectedDayDetail(null);
  };

  const nextMonth = () => {
    setCalendarViewDate(new Date(currentYear, currentMonth + 1, 1));
    setSelectedDayDetail(null);
  };

  const goToToday = () => {
    const today = new Date();
    setCalendarViewDate(today);
    inspectDay(today.getDate());
  };

  // Inspect transactions on selected day
  const inspectDay = (day: number) => {
    const inspectDate = new Date(currentYear, currentMonth, day);
    const datePattern = inspectDate.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    const dayTrx = transactions.filter((t) => {
      if (t.date === datePattern) return true;
      // also check timestamp match
      const trxDate = new Date(t.timestamp);
      return (
        trxDate.getFullYear() === currentYear &&
        trxDate.getMonth() === currentMonth &&
        trxDate.getDate() === day
      );
    });

    const totalSales = dayTrx.reduce((acc, t) => acc + t.total, 0);

    setSelectedDayDetail({
      dateStr: `${day} ${monthNames[currentMonth]} ${currentYear}`,
      totalSales,
      count: dayTrx.length,
      transactions: dayTrx,
    });
  };

  // Check if a day in current calendar view has transactions
  const hasTransactionsOnDay = (day: number) => {
    const dayDate = new Date(currentYear, currentMonth, day);
    const datePattern = dayDate.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    return transactions.some((t) => {
      if (t.date === datePattern) return true;
      const trxDate = new Date(t.timestamp);
      return (
        trxDate.getFullYear() === currentYear &&
        trxDate.getMonth() === currentMonth &&
        trxDate.getDate() === day
      );
    });
  };

  const isToday = (day: number) => {
    const today = new Date();
    return (
      today.getDate() === day &&
      today.getMonth() === currentMonth &&
      today.getFullYear() === currentYear
    );
  };

  return (
    <div className="relative">
      {/* Digital Clock & Calendar Header Button */}
      <button
        id="btn-open-clock-calendar"
        onClick={() => setShowCalendarPopover(!showCalendarPopover)}
        className={`flex items-center gap-1 sm:gap-2 rounded-lg border px-1.5 sm:px-2.5 py-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          showCalendarPopover
            ? 'border-slate-400 dark:border-white/[0.25] bg-slate-100 dark:bg-white/[0.12] text-slate-900 dark:text-white'
            : 'border-slate-200 dark:border-white/[0.12] bg-white dark:bg-white/[0.06] text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.1]'
        }`}
        title="Klik untuk membuka Kalender & Rekap Transaksi"
      >
        <div className="flex items-center gap-1 sm:gap-1.5 font-mono tabular-nums">
          <Clock className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-300 shrink-0" />
          <span className="hidden min-[360px]:inline text-[11px] sm:text-xs font-semibold text-slate-900 dark:text-white">
            {hours}:{minutes}
            <span className="text-[11px] text-slate-500 dark:text-zinc-300 font-normal hidden md:inline">:{seconds}</span>
          </span>
        </div>

        <div className="h-3.5 w-px bg-slate-200 dark:bg-white/[0.14] hidden sm:block"></div>

        <div className="hidden sm:flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-zinc-200">
          <CalendarIcon className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-300 hidden md:inline shrink-0" />
          <span className="truncate max-w-[120px] md:max-w-none">
            {compact ? dateFormattedIndo : `${dayNameIndo}, ${dateFormattedIndo}`}
          </span>
        </div>

        <span className="hidden 2xl:inline text-[11px] font-medium text-slate-500 dark:text-zinc-400">
          WIB
        </span>
      </button>

      {/* Interactive Calendar & Time Popover */}
      {showCalendarPopover && (
        <>
          <div
            className="fixed inset-0 z-40 bg-slate-900/30 md:hidden"
            onClick={() => setShowCalendarPopover(false)}
          />

          <div className="fixed left-3 right-3 sm:left-auto sm:absolute sm:right-0 top-16 sm:top-full mt-2 z-50 sm:w-80 sm:max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-xl border border-slate-200 dark:border-white/[0.12] bg-white dark:bg-[#17191F] p-4 shadow-xl animate-in fade-in slide-in-from-top-1 duration-150">
            {/* Popover Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/[0.08] pb-3">
              <div>
                <div className="flex items-center gap-1.5 font-mono tabular-nums">
                  <span className="text-base font-bold text-slate-900 dark:text-white">
                    {hours}:{minutes}:{seconds}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-zinc-300">WIB</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-zinc-300 mt-0.5">
                  {dayNameIndo}, {dateFormattedIndo}
                </p>
              </div>

              <button
                id="close-calendar-popover"
                onClick={() => setShowCalendarPopover(false)}
                className="rounded-lg p-1.5 text-slate-400 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-white/[0.08] hover:text-slate-700 dark:hover:text-white transition-colors cursor-pointer"
                aria-label="Tutup kalender"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Calendar Controls */}
            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-50">
                {monthNames[currentMonth]} {currentYear}
              </span>

              <div className="flex items-center gap-1">
                <button
                  onClick={goToToday}
                  className="rounded-md bg-slate-100 dark:bg-white/[0.08] px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-white/[0.14] transition-colors cursor-pointer"
                >
                  Hari Ini
                </button>
                <button
                  onClick={prevMonth}
                  className="rounded-md p-1 text-slate-500 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.08] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  title="Bulan Sebelumnya"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={nextMonth}
                  className="rounded-md p-1 text-slate-500 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.08] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                  title="Bulan Berikutnya"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Calendar Grid */}
            <div className="mt-2.5 grid grid-cols-7 gap-1 text-center text-xs tabular-nums">
              {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d, i) => (
                <div
                  key={d}
                  className={`text-[11px] font-medium py-1 ${
                    i === 0 ? 'text-rose-600 dark:text-rose-300' : i === 5 ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-500 dark:text-zinc-400'
                  }`}
                >
                  {d}
                </div>
              ))}

              {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
                <div key={`blank-${idx}`} className="h-8 py-1"></div>
              ))}

              {Array.from({ length: daysInMonth }).map((_, idx) => {
                const dayNumber = idx + 1;
                const isCurrentToday = isToday(dayNumber);
                const hasTrx = hasTransactionsOnDay(dayNumber);

                return (
                  <button
                    key={`day-${dayNumber}`}
                    onClick={() => inspectDay(dayNumber)}
                    className={`relative flex flex-col items-center justify-center h-8 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      isCurrentToday
                        ? 'bg-orange-600 dark:bg-orange-500 text-white font-semibold shadow-xs'
                        : 'hover:bg-orange-50 dark:hover:bg-white/[0.08] text-slate-700 dark:text-slate-100'
                    }`}
                  >
                    <span>{dayNumber}</span>
                    {hasTrx && (
                      <span
                        className={`absolute bottom-1 h-1 w-1 rounded-full ${
                          isCurrentToday ? 'bg-emerald-300' : 'bg-emerald-600 dark:bg-emerald-400'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Day Inspection Box */}
            {selectedDayDetail ? (
              <div className="mt-3 rounded-lg bg-slate-50 dark:bg-white/[0.05] p-3 border border-slate-200 dark:border-white/[0.1] space-y-1 text-xs tabular-nums">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {selectedDayDetail.dateStr}
                  </span>
                  <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    {selectedDayDetail.count} transaksi
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-600 dark:text-zinc-300">
                  <span>Omset penjualan</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    {formatCurrency(selectedDayDetail.totalSales)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="mt-3 pt-2.5 border-t border-slate-100 dark:border-white/[0.08] text-[11px] text-slate-500 dark:text-zinc-300">
                Titik hijau menandakan tanggal dengan transaksi kasir.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
};
