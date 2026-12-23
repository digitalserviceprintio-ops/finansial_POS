import React, { useState, useMemo } from 'react';
import {
  Receipt,
  Search,
  Filter,
  Calendar,
  CreditCard,
  Banknote,
  QrCode,
  Building,
  Printer,
  Eye,
  ArrowUpDown,
  Download,
  CheckCircle2,
  XCircle,
  Clock,
  User,
  ShoppingBag,
  TrendingUp,
  RotateCcw,
  Sparkles,
  ChevronRight,
  Send,
  Trash2,
  AlertCircle,
  PlusCircle,
  X,
  Smartphone,
  Share2,
  BarChart3,
  Mail,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Transaction, PaymentMethod } from '../types';
import { DetailedSalesReport } from '../components/transactions/DetailedSalesReport';

export const TransactionsView: React.FC = () => {
  const {
    transactions,
    products,
    setCurrentTab,
    formatCurrency,
    reprintReceipt,
    deleteTransaction,
    updateTransactionStatus,
    showToast,
    storeProfile,
  } = useApp();

  // View Mode: List of receipts vs Detailed Sales Report
  const [viewMode, setViewMode] = useState<'list' | 'detail_report'>('list');

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState<
    'all' | 'today' | 'yesterday' | 'week' | 'month' | 'this_month' | 'custom'
  >('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [selectedPayment, setSelectedPayment] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<
    'newest' | 'oldest' | 'highest' | 'lowest'
  >('newest');

  // Selected Transaction for Detail Modal
  const [detailTransaction, setDetailTransaction] = useState<Transaction | null>(
    null
  );
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Date formatting helpers
  const formatToLocalDateInput = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const formatIndonesianDateLabel = (dateStr: string): string => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);
    if (!year || !month || !day) return dateStr;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return `${day} ${months[month - 1]} ${year}`;
  };

  const getTrxLocalDate = (trx: Transaction): string => {
    if (trx.timestamp) {
      const d = new Date(trx.timestamp);
      if (!isNaN(d.getTime())) {
        return formatToLocalDateInput(d);
      }
    }
    if (trx.date && /^\d{4}-\d{2}-\d{2}$/.test(trx.date)) {
      return trx.date;
    }
    return '';
  };

  // Preset Period Selection Handler
  const handleSelectPeriodPreset = (
    preset: 'all' | 'today' | 'yesterday' | 'week' | 'month' | 'this_month'
  ) => {
    const today = new Date();
    const todayStr = formatToLocalDateInput(today);

    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
      setSelectedPeriod('all');
    } else if (preset === 'today') {
      setStartDate(todayStr);
      setEndDate(todayStr);
      setSelectedPeriod('today');
    } else if (preset === 'yesterday') {
      const yest = new Date();
      yest.setDate(yest.getDate() - 1);
      const yestStr = formatToLocalDateInput(yest);
      setStartDate(yestStr);
      setEndDate(yestStr);
      setSelectedPeriod('yesterday');
    } else if (preset === 'week') {
      const past7 = new Date();
      past7.setDate(past7.getDate() - 6);
      setStartDate(formatToLocalDateInput(past7));
      setEndDate(todayStr);
      setSelectedPeriod('week');
    } else if (preset === 'this_month') {
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      setStartDate(formatToLocalDateInput(startOfMonth));
      setEndDate(todayStr);
      setSelectedPeriod('this_month');
    } else if (preset === 'month') {
      const past30 = new Date();
      past30.setDate(past30.getDate() - 29);
      setStartDate(formatToLocalDateInput(past30));
      setEndDate(todayStr);
      setSelectedPeriod('month');
    }
  };

  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    setSelectedPeriod('custom');
  };

  const handleEndDateChange = (val: string) => {
    setEndDate(val);
    setSelectedPeriod('custom');
  };

  const handleClearDateRange = () => {
    setStartDate('');
    setEndDate('');
    setSelectedPeriod('all');
  };

  // Active Period Human Readable Label
  const activePeriodLabel = useMemo(() => {
    if (startDate && endDate) {
      if (startDate === endDate) {
        const todayStr = formatToLocalDateInput(new Date());
        const yest = new Date();
        yest.setDate(yest.getDate() - 1);
        const yestStr = formatToLocalDateInput(yest);

        if (startDate === todayStr) {
          return `Hari Ini (${formatIndonesianDateLabel(startDate)})`;
        }
        if (startDate === yestStr) {
          return `Kemarin (${formatIndonesianDateLabel(startDate)})`;
        }
        return formatIndonesianDateLabel(startDate);
      }
      return `${formatIndonesianDateLabel(startDate)} s/d ${formatIndonesianDateLabel(endDate)}`;
    }
    if (startDate) {
      return `Mulai ${formatIndonesianDateLabel(startDate)}`;
    }
    if (endDate) {
      return `Sampai ${formatIndonesianDateLabel(endDate)}`;
    }
    return 'Semua Waktu';
  }, [startDate, endDate]);

  // Filtered & Sorted Transactions
  const filteredTransactions = useMemo(() => {
    return transactions
      .filter((trx) => {
        // Text Search
        const q = searchQuery.toLowerCase().trim();
        const matchesSearch =
          !q ||
          trx.orderNumber.toLowerCase().includes(q) ||
          trx.cashierName.toLowerCase().includes(q) ||
          (trx.customer?.name && trx.customer.name.toLowerCase().includes(q)) ||
          trx.items.some((it) => it.productName.toLowerCase().includes(q));

        // Payment Filter
        const matchesPayment =
          selectedPayment === 'all' || trx.paymentMethod === selectedPayment;

        // Status Filter
        const matchesStatus =
          selectedStatus === 'all' || trx.status === selectedStatus;

        // Period & Date Range Filter
        let matchesPeriod = true;
        const trxDate = getTrxLocalDate(trx);

        if (startDate) {
          if (trxDate) {
            if (trxDate < startDate) matchesPeriod = false;
          } else if (trx.timestamp) {
            const startMs = new Date(`${startDate}T00:00:00`).getTime();
            if (trx.timestamp < startMs) matchesPeriod = false;
          }
        }

        if (matchesPeriod && endDate) {
          if (trxDate) {
            if (trxDate > endDate) matchesPeriod = false;
          } else if (trx.timestamp) {
            const endMs = new Date(`${endDate}T23:59:59.999`).getTime();
            if (trx.timestamp > endMs) matchesPeriod = false;
          }
        }

        // Fallback for period preset if dates not explicitly populated
        if (!startDate && !endDate && selectedPeriod !== 'all') {
          const trxTime = trx.timestamp || 0;
          const now = Date.now();
          const oneDayMs = 24 * 60 * 60 * 1000;

          if (selectedPeriod === 'today') {
            matchesPeriod = now - trxTime <= oneDayMs;
          } else if (selectedPeriod === 'yesterday') {
            matchesPeriod =
              now - trxTime > oneDayMs && now - trxTime <= 2 * oneDayMs;
          } else if (selectedPeriod === 'week') {
            matchesPeriod = now - trxTime <= 7 * oneDayMs;
          } else if (selectedPeriod === 'month') {
            matchesPeriod = now - trxTime <= 30 * oneDayMs;
          }
        }

        return matchesSearch && matchesPayment && matchesStatus && matchesPeriod;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') return (b.timestamp || 0) - (a.timestamp || 0);
        if (sortBy === 'oldest') return (a.timestamp || 0) - (b.timestamp || 0);
        if (sortBy === 'highest') return b.total - a.total;
        if (sortBy === 'lowest') return a.total - b.total;
        return 0;
      });
  }, [
    transactions,
    searchQuery,
    selectedPeriod,
    startDate,
    endDate,
    selectedPayment,
    selectedStatus,
    sortBy,
  ]);

  // Statistics calculation for the current filtered scope
  const stats = useMemo(() => {
    const completedTrx = filteredTransactions.filter((t) => t.status === 'Selesai');
    const totalRev = completedTrx.reduce((sum, t) => sum + t.total, 0);
    const count = completedTrx.length;
    const aov = count > 0 ? totalRev / count : 0;

    // Most popular payment method
    const paymentCounts: Record<string, number> = {};
    completedTrx.forEach((t) => {
      paymentCounts[t.paymentMethod] =
        (paymentCounts[t.paymentMethod] || 0) + 1;
    });
    let topMethod = 'Tunai';
    let maxCount = 0;
    Object.entries(paymentCounts).forEach(([method, c]) => {
      if (c > maxCount) {
        maxCount = c;
        topMethod = method;
      }
    });

    return {
      totalRev,
      count,
      aov,
      topMethod,
      topMethodCount: maxCount,
    };
  }, [filteredTransactions]);

  // Handle Export CSV
  const handleExportCSV = () => {
    if (filteredTransactions.length === 0) {
      showToast('Tidak ada data transaksi untuk diekspor', 'warning');
      return;
    }

    const headers = [
      'No. Nota',
      'Tanggal',
      'Waktu',
      'Kasir',
      'Pelanggan',
      'Metode Bayar',
      'Status',
      'Subtotal (Rp)',
      'Pajak (Rp)',
      'Diskon (Rp)',
      'Total (Rp)',
      'Item Terjual',
    ];

    const rows = filteredTransactions.map((t) => {
      const itemsList = t.items
        .map((it) => `${it.productName} (${it.quantity}x)`)
        .join('; ');
      return [
        `"${t.orderNumber}"`,
        `"${t.date}"`,
        `"${t.time}"`,
        `"${t.cashierName}"`,
        `"${t.customer?.name || 'Umum'}"`,
        `"${t.paymentMethod}"`,
        `"${t.status}"`,
        t.subtotal,
        t.tax,
        t.discount,
        t.total,
        `"${itemsList}"`,
      ];
    });

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `riwayat_transaksi_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast('File CSV riwayat transaksi berhasil diunduh!', 'success');
  };

  // Helper for Payment Icon
  const getPaymentIcon = (method: PaymentMethod) => {
    switch (method as string) {
      case 'Tunai':
        return <Banknote className="h-3.5 w-3.5 text-emerald-700 shrink-0" />;
      case 'Transfer Bank':
        return <Building className="h-3.5 w-3.5 text-orange-700 shrink-0" />;
      case 'Kartu Debit':
        return <CreditCard className="h-3.5 w-3.5 text-slate-600 shrink-0" />;
      case 'QRIS':
        return <QrCode className="h-3.5 w-3.5 text-orange-600 shrink-0" />;
      default:
        return <Banknote className="h-3.5 w-3.5 text-slate-500 shrink-0" />;
    }
  };

  // WhatsApp share message
  const handleShareWhatsApp = (trx: Transaction) => {
    const itemsText = trx.items
      .map(
        (it) =>
          `• ${it.productName} x${it.quantity} = Rp ${(
            it.price * it.quantity
          ).toLocaleString()}`
      )
      .join('\n');

    const message = `*STRUK PENJUALAN - ${storeProfile.name}*
${storeProfile.branch}
${storeProfile.address}
Telp: ${storeProfile.phone}
--------------------------------
No. Nota : ${trx.orderNumber}
Tanggal  : ${trx.date} ${trx.time}
Kasir    : ${trx.cashierName}
Pelanggan: ${trx.customer?.name || 'Pelanggan Umum'}
--------------------------------
*RINCIAN ITEM:*
${itemsText}
--------------------------------
Subtotal : Rp ${trx.subtotal.toLocaleString()}
${trx.discount > 0 ? `Diskon   : -Rp ${trx.discount.toLocaleString()}\n` : ''}${
      trx.tax > 0 ? `Pajak    : Rp ${trx.tax.toLocaleString()}\n` : ''
    }*TOTAL    : Rp ${trx.total.toLocaleString()}*
Metode   : ${trx.paymentMethod}
Status   : ${trx.status}
--------------------------------
Terima kasih atas kunjungan Anda!`;

    const phone = trx.customer?.phone
      ? trx.customer.phone.replace(/[^0-9]/g, '')
      : '';
    const formattedPhone = phone.startsWith('0')
      ? '62' + phone.substring(1)
      : phone;
    const url = formattedPhone
      ? `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;

    window.open(url, '_blank');
    showToast('Membuka WhatsApp untuk mengirim struk...', 'info');
  };

  const hasActiveFilters =
    Boolean(
      searchQuery ||
      startDate ||
      endDate ||
      selectedPeriod !== 'all' ||
      selectedPayment !== 'all' ||
      selectedStatus !== 'all' ||
      sortBy !== 'newest'
    );

  const handleResetFilters = () => {
    setSearchQuery('');
    setStartDate('');
    setEndDate('');
    setSelectedPeriod('all');
    setSelectedPayment('all');
    setSelectedStatus('all');
    setSortBy('newest');
  };

  return (
    <div id="transactions-view" className="space-y-5 animate-in fade-in duration-150">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <h1 className="text-xl font-semibold text-slate-900 dark:text-white tracking-tight">
              Riwayat Transaksi
            </h1>
            <span className="text-xs text-slate-600 dark:text-zinc-300 font-mono tabular-nums">
              {transactions.length} nota
            </span>
          </div>
          <p className="text-sm text-slate-600 dark:text-zinc-300 mt-0.5">
            Daftar nota kasir, laporan penjualan detail, dan cetak ulang struk.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          {viewMode === 'list' && (
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#15171C] px-3 py-2 text-xs font-medium text-slate-800 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Unduh Data Riwayat Format CSV"
            >
              <Download className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
              <span>Ekspor CSV</span>
            </button>
          )}

          <button
            onClick={() => setCurrentTab('pos')}
            className="flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-600 dark:hover:bg-orange-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Transaksi Baru</span>
          </button>
        </div>
      </div>

      {/* Segmented Sub-View Tabs */}
      <div className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 p-1 max-w-full overflow-x-auto no-scrollbar">
        <button
          id="tab-transactions-list"
          onClick={() => setViewMode('list')}
          className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            viewMode === 'list'
              ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-2xs'
              : 'text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Receipt className="h-3.5 w-3.5" />
          <span>Daftar Nota</span>
          <span className="text-[11px] text-slate-500 dark:text-zinc-400 font-mono tabular-nums">
            {filteredTransactions.length}
          </span>
        </button>

        <button
          id="tab-transactions-detail-report"
          onClick={() => setViewMode('detail_report')}
          className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            viewMode === 'detail_report'
              ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-2xs'
              : 'text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <BarChart3 className="h-3.5 w-3.5" />
          <span>Laporan Detail</span>
        </button>
      </div>

      {viewMode === 'detail_report' ? (
        <DetailedSalesReport
          transactions={filteredTransactions}
          products={products}
          storeProfile={storeProfile}
          formatCurrency={formatCurrency}
          selectedPeriod={selectedPeriod}
          setSelectedPeriod={setSelectedPeriod}
          startDate={startDate}
          endDate={endDate}
          onStartDateChange={handleStartDateChange}
          onEndDateChange={handleEndDateChange}
          onClearDateRange={handleClearDateRange}
          onSelectPeriodPreset={handleSelectPeriodPreset}
          activePeriodLabel={activePeriodLabel}
          onBackToTransactions={() => setViewMode('list')}
          showToast={showToast}
        />
      ) : (
        <>
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-200 dark:bg-zinc-800 overflow-hidden">
            <div className="min-w-0 bg-white dark:bg-[#15171C] p-3.5 sm:px-5 sm:py-4 space-y-1">
              <p className="text-xs font-medium text-slate-600 dark:text-zinc-300 truncate">Total omset selesai</p>
              <p className="text-base sm:text-xl font-semibold text-slate-900 dark:text-white font-mono tabular-nums truncate">
                {formatCurrency(stats.totalRev)}
              </p>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 truncate" title={activePeriodLabel}>
                {activePeriodLabel}
              </p>
            </div>

            <div className="min-w-0 bg-white dark:bg-[#15171C] p-3.5 sm:px-5 sm:py-4 space-y-1">
              <p className="text-xs font-medium text-slate-600 dark:text-zinc-300 truncate">Transaksi selesai</p>
              <p className="text-base sm:text-xl font-semibold text-slate-900 dark:text-white font-mono tabular-nums truncate">
                {stats.count}
                <span className="text-xs font-sans font-normal text-slate-500 dark:text-zinc-400 ml-1">nota</span>
              </p>
              <p className="text-[11px] sm:text-xs text-emerald-700 dark:text-emerald-400 truncate">Sudah masuk kas</p>
            </div>

            <div className="min-w-0 bg-white dark:bg-[#15171C] p-3.5 sm:px-5 sm:py-4 space-y-1">
              <p className="text-xs font-medium text-slate-600 dark:text-zinc-300 truncate">Rata-rata per nota</p>
              <p className="text-base sm:text-xl font-semibold text-slate-900 dark:text-white font-mono tabular-nums truncate">
                {formatCurrency(Math.round(stats.aov))}
              </p>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 truncate">Rata-rata nilai belanja</p>
            </div>

            <div className="min-w-0 bg-white dark:bg-[#15171C] p-3.5 sm:px-5 sm:py-4 space-y-1">
              <p className="text-xs font-medium text-slate-600 dark:text-zinc-300 truncate">Metode terbanyak</p>
              <p className="text-base sm:text-xl font-semibold text-slate-900 dark:text-white truncate">
                {stats.topMethod}
              </p>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 font-mono tabular-nums truncate">
                {stats.topMethodCount} transaksi
              </p>
            </div>
          </div>

          {/* Filter & Search Toolbar */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            {/* Search row & Quick Period Presets */}
            <div className="flex flex-col lg:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  id="input-search-transactions"
                  type="text"
                  placeholder="Cari no. nota, pelanggan, kasir, atau nama produk..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-8 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-orange-600 focus:bg-white focus:outline-hidden transition-colors"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label="Hapus pencarian"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Quick Period Segmented Bar */}
              <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 overflow-x-auto no-scrollbar self-start lg:self-auto max-w-full">
                {[
                  { id: 'all', label: 'Semua' },
                  { id: 'today', label: 'Hari ini' },
                  { id: 'yesterday', label: 'Kemarin' },
                  { id: 'week', label: '7 hari' },
                  { id: 'this_month', label: 'Bulan ini' },
                  { id: 'month', label: '30 hari' },
                ].map((p) => (
                  <button
                    key={p.id}
                    id={`filter-period-${p.id}`}
                    onClick={() => handleSelectPeriodPreset(p.id as any)}
                    className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      selectedPeriod === p.id
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Secondary Controls: Date Range, Payment, Status, Sort */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 pt-3 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {/* Date Range Inputs */}
                <div className="flex flex-1 sm:flex-none min-w-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <label htmlFor="filter-start-date" className="text-slate-500 whitespace-nowrap cursor-pointer">
                    Mulai
                  </label>
                  <input
                    id="filter-start-date"
                    type="date"
                    value={startDate}
                    max={endDate || undefined}
                    onChange={(e) => handleStartDateChange(e.target.value)}
                    className="w-full min-w-0 text-xs font-medium text-slate-900 bg-transparent focus:outline-hidden cursor-pointer font-mono"
                    title="Pilih Tanggal Mulai"
                  />
                </div>

                <span className="text-slate-300 text-xs hidden sm:inline">–</span>

                <div className="flex flex-1 sm:flex-none min-w-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                  <label htmlFor="filter-end-date" className="text-slate-500 whitespace-nowrap cursor-pointer">
                    Akhir
                  </label>
                  <input
                    id="filter-end-date"
                    type="date"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(e) => handleEndDateChange(e.target.value)}
                    className="w-full min-w-0 text-xs font-medium text-slate-900 bg-transparent focus:outline-hidden cursor-pointer font-mono"
                    title="Pilih Tanggal Akhir"
                  />
                </div>

                {(startDate || endDate) && (
                  <button
                    id="btn-clear-date-range"
                    onClick={handleClearDateRange}
                    className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    title="Hapus Filter Rentang Tanggal"
                  >
                    <X className="h-3 w-3" />
                    <span>Hapus tanggal</span>
                  </button>
                )}

                {/* Filter Payment Method */}
                <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                  <span className="text-slate-500">Bayar</span>
                  <select
                    id="filter-payment-method"
                    value={selectedPayment}
                    onChange={(e) => setSelectedPayment(e.target.value)}
                    className="bg-transparent font-medium text-slate-900 focus:outline-hidden text-xs cursor-pointer"
                  >
                    <option value="all">Semua</option>
                    <option value="Tunai">Tunai</option>
                    <option value="Transfer Bank">Transfer Bank</option>
                    <option value="Kartu Debit">Kartu Debit</option>
                  </select>
                </div>

                {/* Filter Status */}
                <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                  <span className="text-slate-500">Status</span>
                  <select
                    id="filter-status"
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="bg-transparent font-medium text-slate-900 focus:outline-hidden text-xs cursor-pointer"
                  >
                    <option value="all">Semua</option>
                    <option value="Selesai">Selesai</option>
                    <option value="Tertunda">Tertunda</option>
                    <option value="Dibatalkan">Dibatalkan</option>
                  </select>
                </div>

                {/* Sort Dropdown */}
                <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                  <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  <select
                    id="sort-transactions"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="bg-transparent font-medium text-slate-900 focus:outline-hidden text-xs cursor-pointer"
                  >
                    <option value="newest">Terbaru</option>
                    <option value="oldest">Terlama</option>
                    <option value="highest">Nominal tertinggi</option>
                    <option value="lowest">Nominal terendah</option>
                  </select>
                </div>

                {hasActiveFilters && (
                  <button
                    id="btn-reset-filters"
                    onClick={handleResetFilters}
                    className="flex items-center gap-1 text-xs font-medium text-rose-700 hover:text-rose-800 px-1.5 py-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-3 text-xs text-slate-500 shrink-0">
                {stats.totalRev > 0 && (
                  <span className="font-mono tabular-nums text-emerald-700 font-medium">
                    Omset {formatCurrency(stats.totalRev)}
                  </span>
                )}
                <span className="tabular-nums">
                  {filteredTransactions.length} dari {transactions.length} nota
                </span>
              </div>
            </div>
          </div>

          {/* Main Transactions List / Table */}
          {filteredTransactions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 sm:p-12 text-center space-y-3">
              <Receipt className="h-8 w-8 text-slate-300 mx-auto" />
              <div className="max-w-sm mx-auto space-y-1">
                <h3 className="text-sm font-semibold text-slate-900">
                  Tidak ada transaksi ditemukan
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {hasActiveFilters
                    ? 'Tidak ada data transaksi yang cocok dengan filter pencarian Anda.'
                    : 'Belum ada riwayat transaksi penjualan kasir yang tercatat.'}
                </p>
              </div>
              <div className="pt-1">
                {hasActiveFilters ? (
                  <button
                    onClick={handleResetFilters}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Reset filter
                  </button>
                ) : (
                  <button
                    onClick={() => setCurrentTab('pos')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    <span>Buka kasir POS</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                        <th className="py-2.5 px-4 font-medium">Nota & waktu</th>
                        <th className="py-2.5 px-4 font-medium">Pelanggan</th>
                        <th className="py-2.5 px-4 font-medium">Item terjual</th>
                        <th className="py-2.5 px-4 font-medium">Kasir</th>
                        <th className="py-2.5 px-4 font-medium">Metode</th>
                        <th className="py-2.5 px-4 font-medium">Status</th>
                        <th className="py-2.5 px-4 font-medium text-right">Total</th>
                        <th className="py-2.5 px-4 font-medium text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredTransactions.map((trx) => (
                        <tr
                          key={trx.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3 px-4 whitespace-nowrap">
                            <div className="font-mono font-medium text-slate-900 tabular-nums">
                              {trx.orderNumber}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                              {trx.date} · {trx.time}
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-900">
                              {trx.customer ? trx.customer.name : 'Pelanggan Umum'}
                            </div>
                            {trx.customer?.tier && (
                              <span className="text-[11px] text-slate-500">
                                {trx.customer.tier}
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-4 max-w-[220px]">
                            <p className="text-slate-900 truncate">
                              {trx.items.map((i) => `${i.productName} (${i.quantity}x)`).join(', ')}
                            </p>
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              {trx.items.reduce((s, i) => s + i.quantity, 0)} item
                            </p>
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap text-slate-700">
                            {trx.cashierName || storeProfile.owner}
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 text-slate-700">
                              {getPaymentIcon(trx.paymentMethod)}
                              <span>{trx.paymentMethod}</span>
                            </span>
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`text-xs font-medium ${
                                trx.status === 'Selesai'
                                  ? 'text-emerald-700'
                                  : trx.status === 'Tertunda'
                                  ? 'text-amber-700'
                                  : 'text-rose-700'
                              }`}
                            >
                              {trx.status}
                            </span>
                          </td>

                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <span className="font-mono font-semibold text-sm text-slate-900 tabular-nums">
                              {formatCurrency(trx.total)}
                            </span>
                          </td>

                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => reprintReceipt(trx)}
                                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 hover:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                title="Cetak Ulang Struk (Bluetooth / Printer)"
                              >
                                <Printer className="h-3.5 w-3.5" />
                                <span>Reprint</span>
                              </button>

                              <button
                                onClick={() => setDetailTransaction(trx)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                title="Lihat Rincian Lengkap"
                              >
                                <Eye className="h-3.5 w-3.5 text-slate-500" />
                                <span>Detail</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile Cards */}
              <div className="grid grid-cols-1 gap-3 md:hidden">
                {filteredTransactions.map((trx) => (
                  <div
                    key={trx.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
                      <div className="min-w-0">
                        <span className="font-mono font-semibold text-sm text-slate-900 tabular-nums">
                          {trx.orderNumber}
                        </span>
                        <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                          {trx.date} · {trx.time}
                        </div>
                      </div>

                      <span
                        className={`text-xs font-medium shrink-0 ${
                          trx.status === 'Selesai'
                            ? 'text-emerald-700'
                            : trx.status === 'Tertunda'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                        }`}
                      >
                        {trx.status}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">Pelanggan</span>
                        <span className="font-medium text-slate-900 truncate">
                          {trx.customer ? trx.customer.name : 'Pelanggan Umum'}
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-3">
                        <span className="text-slate-500 shrink-0">Item</span>
                        <p className="text-right text-slate-900 line-clamp-1">
                          {trx.items.map((i) => `${i.productName} (${i.quantity}x)`).join(', ')}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">Metode bayar</span>
                        <span className="inline-flex items-center gap-1 font-medium text-slate-900">
                          {getPaymentIcon(trx.paymentMethod)}
                          <span>{trx.paymentMethod}</span>
                        </span>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] text-slate-500 block">Total</span>
                        <span className="font-mono font-semibold text-base text-slate-900 tabular-nums">
                          {formatCurrency(trx.total)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setDetailTransaction(trx)}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Detail
                        </button>

                        <button
                          onClick={() => reprintReceipt(trx)}
                          className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>Reprint</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {/* Detail Modal */}
      {detailTransaction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xl space-y-4 max-h-[92vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-slate-900">
                  Rincian Nota Penjualan
                </h3>
                <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                  {detailTransaction.orderNumber} · {detailTransaction.date}{' '}
                  {detailTransaction.time}
                </p>
              </div>
              <button
                onClick={() => setDetailTransaction(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
                aria-label="Tutup rincian"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Metadata Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 py-3 border-b border-slate-100 text-xs">
              <div className="min-w-0">
                <span className="text-slate-500 block">Kasir</span>
                <span className="font-medium text-slate-900 truncate block">
                  {detailTransaction.cashierName || storeProfile.owner}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-slate-500 block">Metode bayar</span>
                <span className="inline-flex items-center gap-1 font-medium text-slate-900 max-w-full">
                  {getPaymentIcon(detailTransaction.paymentMethod)}
                  <span className="truncate">{detailTransaction.paymentMethod}</span>
                </span>
              </div>
              <div className="col-span-2 sm:col-span-1 min-w-0">
                <span className="text-slate-500 block">Status</span>
                <span
                  className={`inline-block font-semibold ${
                    detailTransaction.status === 'Selesai'
                      ? 'text-emerald-700'
                      : detailTransaction.status === 'Tertunda'
                      ? 'text-amber-700'
                      : 'text-rose-700'
                  }`}
                >
                  {detailTransaction.status}
                </span>
              </div>
            </div>

            {/* Customer Info */}
            {detailTransaction.customer && (
              <div className="flex items-center justify-between gap-3 py-2.5 px-3 rounded-lg bg-slate-50 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 truncate">
                    {detailTransaction.customer.name}
                  </p>
                  <p className="text-slate-500 font-mono">
                    {detailTransaction.customer.phone || 'Tanpa no. telepon'}
                  </p>
                </div>
                {detailTransaction.customer.phone && (
                  <button
                    onClick={() => handleShareWhatsApp(detailTransaction)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-700 text-white font-medium text-xs hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Share2 className="h-3 w-3" />
                    <span>Kirim WA</span>
                  </button>
                )}
              </div>
            )}

            {/* Product Items */}
            <div className="space-y-2">
              <h4 className="text-xs font-medium text-slate-500">
                Produk yang dibeli
              </h4>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden bg-white">
                {detailTransaction.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={item.image}
                        alt={item.productName}
                        className="h-9 w-9 rounded-md object-cover bg-slate-100 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 truncate">
                          {item.productName}
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono tabular-nums">
                          {item.quantity} × {formatCurrency(item.price)}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Financial Summary */}
            <div className="rounded-lg bg-slate-50 p-3.5 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {formatCurrency(detailTransaction.subtotal)}
                </span>
              </div>
              {detailTransaction.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Diskon promo</span>
                  <span className="font-mono font-medium tabular-nums">
                    -{formatCurrency(detailTransaction.discount)}
                  </span>
                </div>
              )}
              {detailTransaction.tax > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>
                    Pajak (
                    {Number.isFinite(storeProfile.taxRate)
                      ? Math.round(storeProfile.taxRate * 100)
                      : 0}
                    %)
                  </span>
                  <span className="font-mono font-medium text-slate-900 tabular-nums">
                    {formatCurrency(detailTransaction.tax)}
                  </span>
                </div>
              )}
              <div className="pt-2 mt-1 border-t border-slate-200 flex justify-between items-baseline text-sm font-semibold text-slate-900">
                <span>Total pembayaran</span>
                <span className="font-mono text-base text-slate-900 tabular-nums">
                  {formatCurrency(detailTransaction.total)}
                </span>
              </div>
              {detailTransaction.cashGiven !== undefined && (
                <div className="pt-1 flex justify-between text-[11px] text-slate-500">
                  <span>Uang tunai diterima</span>
                  <span className="font-mono tabular-nums">{formatCurrency(detailTransaction.cashGiven)}</span>
                </div>
              )}
              {detailTransaction.change !== undefined && (
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Kembalian</span>
                  <span className="font-mono tabular-nums">{formatCurrency(detailTransaction.change)}</span>
                </div>
              )}
              {detailTransaction.paymentMethod === 'Transfer Bank' && detailTransaction.bankName && (
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Bank tujuan</span>
                  <span className="font-medium text-slate-900">{detailTransaction.bankName}</span>
                </div>
              )}
              {detailTransaction.paymentMethod === 'Transfer Bank' && detailTransaction.bankRefNumber && (
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>No. ref transfer</span>
                  <span className="font-mono text-slate-900">{detailTransaction.bankRefNumber}</span>
                </div>
              )}
              {detailTransaction.paymentMethod === 'Kartu Debit' && detailTransaction.cardLastDigits && (
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Ref / kartu EDC</span>
                  <span className="font-mono text-slate-900">{detailTransaction.cardLastDigits}</span>
                </div>
              )}
              {detailTransaction.paymentMethod === 'QRIS' && detailTransaction.qrisRefNumber && (
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Ref QRIS</span>
                  <span className="font-mono text-slate-900">{detailTransaction.qrisRefNumber}</span>
                </div>
              )}
            </div>

            {/* Modal Bottom Actions */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => {
                  reprintReceipt(detailTransaction);
                  setDetailTransaction(null);
                }}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Cetak Ulang Struk</span>
              </button>

              <button
                onClick={() => handleShareWhatsApp(detailTransaction)}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Send className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </button>

              <button
                onClick={() => {
                  setCurrentTab('gmail');
                  setDetailTransaction(null);
                }}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Buka Gmail untuk Kirim Struk"
              >
                <Mail className="h-3.5 w-3.5 text-slate-500" />
                <span>Gmail</span>
              </button>

              <button
                onClick={() => setDetailTransaction(null)}
                className="rounded-lg bg-slate-100 px-4 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
