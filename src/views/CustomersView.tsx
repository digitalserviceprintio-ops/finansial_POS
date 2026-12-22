import React, { useState, useMemo } from 'react';
import {
  Users,
  Search,
  Phone,
  Mail,
  MapPin,
  MessageCircle,
  CreditCard,
  ShoppingBag,
  Edit2,
  Trash2,
  Eye,
  Download,
  Coins,
  CheckCircle2,
  X,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Customer, CustomerTier, Transaction } from '../types';

export const CustomersView: React.FC = () => {
  const {
    customers,
    transactions,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    recordCustomerDebtPayment,
    adjustCustomerPoints,
    setSelectedCustomer,
    setCurrentTab,
    formatCurrency,
    showToast,
    storeProfile,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTierFilter, setSelectedTierFilter] = useState<string>('Semua');
  const [debtFilter, setDebtFilter] = useState<'all' | 'has_debt' | 'no_debt'>('all');
  const [sortBy, setSortBy] = useState<'spent' | 'orders' | 'name' | 'newest' | 'debt'>('spent');

  const [isAddEditModalOpen, setIsAddEditModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [detailCustomer, setDetailCustomer] = useState<Customer | null>(null);
  const [isDebtPayModalOpen, setIsDebtPayModalOpen] = useState(false);
  const [debtPayingCustomer, setDebtPayingCustomer] = useState<Customer | null>(null);
  const [debtPaymentAmount, setDebtPaymentAmount] = useState<number>(0);
  const [pointsAdjustModal, setPointsAdjustModal] = useState<{
    isOpen: boolean;
    customer: Customer | null;
    amount: number;
    isAdding: boolean;
  }>({
    isOpen: false,
    customer: null,
    amount: 10,
    isAdding: true,
  });

  const [formData, setFormData] = useState<{
    name: string;
    phone: string;
    email: string;
    address: string;
    notes: string;
    tier: CustomerTier;
    debt: number;
    avatarUrl: string;
  }>({
    name: '',
    phone: '',
    email: '',
    address: '',
    notes: '',
    tier: 'Reguler',
    debt: 0,
    avatarUrl: '',
  });

  const totalCustomers = customers.length;
  const vipGoldCount = customers.filter((c) => c.tier === 'VIP' || c.tier === 'Gold').length;
  const totalSpentAll = customers.reduce((acc, c) => acc + (c.totalSpent || 0), 0);
  const totalDebt = customers.reduce((acc, c) => acc + (c.debt || 0), 0);
  const avgSpendPerCustomer = totalCustomers > 0 ? Math.round(totalSpentAll / totalCustomers) : 0;
  const debtorsCount = customers.filter((c) => (c.debt || 0) > 0).length;
  const totalPoints = customers.reduce((a, c) => a + (c.points || 0), 0);

  const filteredCustomers = useMemo(() => {
    return customers
      .filter((c) => {
        const query = searchQuery.toLowerCase();
        const matchesQuery =
          c.name.toLowerCase().includes(query) ||
          (c.phone && c.phone.toLowerCase().includes(query)) ||
          (c.email && c.email.toLowerCase().includes(query)) ||
          (c.address && c.address.toLowerCase().includes(query)) ||
          (c.notes && c.notes.toLowerCase().includes(query));

        const matchesTier = selectedTierFilter === 'Semua' || c.tier === selectedTierFilter;

        let matchesDebt = true;
        if (debtFilter === 'has_debt') matchesDebt = (c.debt || 0) > 0;
        if (debtFilter === 'no_debt') matchesDebt = (c.debt || 0) === 0;

        return matchesQuery && matchesTier && matchesDebt;
      })
      .sort((a, b) => {
        if (sortBy === 'spent') return (b.totalSpent || 0) - (a.totalSpent || 0);
        if (sortBy === 'orders') return (b.totalOrders || 0) - (a.totalOrders || 0);
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'debt') return (b.debt || 0) - (a.debt || 0);
        if (sortBy === 'newest') {
          return new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime();
        }
        return 0;
      });
  }, [customers, searchQuery, selectedTierFilter, debtFilter, sortBy]);

  const handleOpenAddModal = () => {
    setEditingCustomer(null);
    setFormData({
      name: '',
      phone: '',
      email: '',
      address: '',
      notes: '',
      tier: 'Reguler',
      debt: 0,
      avatarUrl: '',
    });
    setIsAddEditModalOpen(true);
  };

  const handleOpenEditModal = (c: Customer) => {
    setEditingCustomer(c);
    setFormData({
      name: c.name,
      phone: c.phone || '',
      email: c.email || '',
      address: c.address || '',
      notes: c.notes || '',
      tier: c.tier || 'Reguler',
      debt: c.debt || 0,
      avatarUrl: c.avatarUrl || '',
    });
    setIsAddEditModalOpen(true);
  };

  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      showToast('Nama pelanggan belum diisi.', 'warning');
      return;
    }

    if (editingCustomer) {
      updateCustomer(editingCustomer.id, {
        name: formData.name.trim(),
        phone: formData.phone.trim() || undefined,
        email: formData.email.trim() || undefined,
        address: formData.address.trim() || undefined,
        notes: formData.notes.trim() || undefined,
        tier: formData.tier,
        debt: Number(formData.debt) || 0,
        avatarUrl: formData.avatarUrl.trim() || undefined,
      });
    } else {
      addCustomer({
        name: formData.name.trim(),
        phone: formData.phone.trim() || undefined,
        email: formData.email.trim() || undefined,
        address: formData.address.trim() || undefined,
        notes: formData.notes.trim() || undefined,
        tier: formData.tier,
        debt: Number(formData.debt) || 0,
        points: 0,
        totalOrders: 0,
        totalSpent: 0,
        avatarUrl: formData.avatarUrl.trim() || undefined,
      });
    }

    setIsAddEditModalOpen(false);
  };

  const handleDeleteCustomer = (c: Customer) => {
    if (window.confirm(`Hapus data pelanggan "${c.name}"?`)) {
      deleteCustomer(c.id);
      if (detailCustomer?.id === c.id) {
        setDetailCustomer(null);
      }
    }
  };

  const handleStartTransactionForCustomer = (c: Customer) => {
    setSelectedCustomer(c);
    setCurrentTab('pos');
    showToast(`Pelanggan "${c.name}" dipilih di kasir.`, 'info');
  };

  const handleOpenWhatsApp = (phone?: string, name?: string) => {
    if (!phone) {
      showToast('Pelanggan ini belum punya nomor telepon.', 'warning');
      return;
    }
    let cleanPhone = phone.replace(/[^0-9]/g, '');
    if (cleanPhone.startsWith('0')) {
      cleanPhone = '62' + cleanPhone.slice(1);
    }
    const message = encodeURIComponent(
      `Halo Kak ${name || ''}, terima kasih sudah berbelanja di ${storeProfile.name}. Ada yang bisa kami bantu hari ini?`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${message}`, '_blank');
  };

  const getCustomerTransactions = (customerId: string): Transaction[] => {
    return transactions.filter(
      (t) => t.customer?.id === customerId || t.customer?.name === detailCustomer?.name
    );
  };

  const getTierTextClass = (tier?: CustomerTier) => {
    switch (tier) {
      case 'VIP':
        return 'text-orange-700 font-semibold';
      case 'Gold':
        return 'text-amber-700 font-semibold';
      case 'Silver':
        return 'text-slate-700 font-medium';
      default:
        return 'text-slate-500 font-medium';
    }
  };

  const handleExportCSV = () => {
    if (customers.length === 0) {
      showToast('Belum ada data pelanggan untuk diekspor.', 'warning');
      return;
    }
    const headers = [
      'No',
      'ID Pelanggan',
      'Nama Lengkap',
      'No. WhatsApp / Telepon',
      'Email',
      'Alamat',
      'Level',
      'Total Pesanan',
      'Total Belanja (Rp)',
      'Poin',
      'Sisa Piutang (Rp)',
      'Catatan',
      'Tanggal Terdaftar',
    ];

    const escapeCell = (val: any) => {
      if (val === undefined || val === null) return '';
      const str = String(val);
      if (str.includes(';') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const rows = customers.map((c, i) => [
      i + 1,
      c.id,
      escapeCell(c.name),
      escapeCell(c.phone || '-'),
      escapeCell(c.email || '-'),
      escapeCell(c.address || '-'),
      c.tier || 'Reguler',
      c.totalOrders || 0,
      c.totalSpent || 0,
      c.points || 0,
      c.debt || 0,
      escapeCell(c.notes || '-'),
      c.createdAt || '-',
    ]);

    const titleRow = `DAFTAR PELANGGAN - ${storeProfile.name.toUpperCase()}`;
    const dateRow = `Tanggal Cetak: ${new Date().toLocaleString('id-ID')}`;
    const csvContent =
      '\uFEFF' +
      [titleRow, dateRow, '', headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `Data_Pelanggan_${storeProfile.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Daftar pelanggan berhasil diunduh sebagai CSV.', 'success');
  };

  return (
    <div id="customers-view" className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Pelanggan
          </h1>
          <p className="text-xs text-slate-600 dark:text-zinc-300 mt-1">
            Simpan kontak pelanggan, pantau total belanja, poin, dan catatan bon atau piutang.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="btn-export-customers"
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#15171C] px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Unduh CSV daftar pelanggan"
          >
            <Download className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
            <span>Unduh CSV</span>
          </button>

          <button
            id="btn-add-customer"
            type="button"
            onClick={handleOpenAddModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-600 dark:hover:bg-orange-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Tambah Pelanggan</span>
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-[#15171C] rounded-xl p-4 border border-slate-200 dark:border-zinc-800">
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-300">Jumlah pelanggan</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white tabular-nums">{totalCustomers}</p>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 tabular-nums">
            {vipGoldCount} level VIP / Gold
          </p>
        </div>

        <div className="bg-white dark:bg-[#15171C] rounded-xl p-4 border border-slate-200 dark:border-zinc-800">
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-300">Total belanja</p>
          <p className="mt-1.5 text-xl font-bold text-slate-900 dark:text-white tabular-nums truncate">
            {formatCurrency(totalSpentAll)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 tabular-nums">
            Rata-rata {formatCurrency(avgSpendPerCustomer)} / orang
          </p>
        </div>

        <div className="bg-white dark:bg-[#15171C] rounded-xl p-4 border border-slate-200 dark:border-zinc-800">
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-300">Poin beredar</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-white tabular-nums">{totalPoints}</p>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">1 poin tiap belanja Rp 10.000</p>
        </div>

        <div
          className={`rounded-xl p-4 border ${
            totalDebt > 0
              ? 'bg-red-50/40 dark:bg-red-950/30 border-red-200 dark:border-red-500/40'
              : 'bg-white dark:bg-[#15171C] border-slate-200 dark:border-zinc-800'
          }`}
        >
          <p className="text-xs font-medium text-slate-600 dark:text-zinc-300">Total piutang</p>
          <p
            className={`mt-1.5 text-xl font-bold tabular-nums truncate ${
              totalDebt > 0 ? 'text-red-700 dark:text-red-400' : 'text-slate-900 dark:text-white'
            }`}
          >
            {formatCurrency(totalDebt)}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 tabular-nums">
            {debtorsCount} pelanggan belum lunas
          </p>
        </div>
      </div>

      {/* Main List Card */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-200 space-y-3">
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="search-customer-input"
                type="text"
                placeholder="Cari nama, nomor WhatsApp, email, atau alamat..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-orange-600 focus:outline-none focus:ring-1 focus:ring-orange-600"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Hapus pencarian"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <select
                id="filter-customer-debt"
                value={debtFilter}
                onChange={(e) => setDebtFilter(e.target.value as 'all' | 'has_debt' | 'no_debt')}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-orange-600 focus:outline-none focus:ring-1 focus:ring-orange-600"
              >
                <option value="all">Semua status bon</option>
                <option value="has_debt">Ada piutang</option>
                <option value="no_debt">Lunas</option>
              </select>

              <select
                id="sort-customer-by"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'spent' | 'orders' | 'name' | 'newest' | 'debt')
                }
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-orange-600 focus:outline-none focus:ring-1 focus:ring-orange-600"
              >
                <option value="spent">Belanja terbanyak</option>
                <option value="orders">Pesanan terbanyak</option>
                <option value="name">Nama (A - Z)</option>
                <option value="debt">Piutang terbesar</option>
                <option value="newest">Terbaru terdaftar</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200 max-w-full overflow-x-auto no-scrollbar">
              {['Semua', 'VIP', 'Gold', 'Silver', 'Reguler'].map((tier) => {
                const isSelected = selectedTierFilter === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setSelectedTierFilter(tier)}
                    className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tier}
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] text-slate-500 tabular-nums">
              {filteredCustomers.length} dari {customers.length} pelanggan
            </span>
          </div>
        </div>

        {/* Empty State */}
        {filteredCustomers.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <Users className="h-8 w-8 text-slate-300 mb-2" />
            <h3 className="text-sm font-semibold text-slate-800">Pelanggan tidak ditemukan</h3>
            <p className="text-xs text-slate-500 max-w-sm mt-1">
              Belum ada data yang cocok dengan pencarian atau filter yang dipilih.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedTierFilter('Semua');
                setDebtFilter('all');
              }}
              className="mt-4 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Atur ulang filter
            </button>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-900">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-500">
                  <tr>
                    <th className="py-3 px-4">Pelanggan</th>
                    <th className="py-3 px-4">Kontak</th>
                    <th className="py-3 px-4">Level & poin</th>
                    <th className="py-3 px-4 text-right">Pesanan</th>
                    <th className="py-3 px-4 text-right">Total belanja</th>
                    <th className="py-3 px-4 text-right">Piutang</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCustomers.map((c) => {
                    const hasDebt = (c.debt || 0) > 0;
                    return (
                      <tr
                        key={c.id}
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                        onClick={() => setDetailCustomer(c)}
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 shrink-0 rounded-full overflow-hidden bg-slate-800 text-white flex items-center justify-center font-semibold text-xs">
                              {c.avatarUrl ? (
                                <img
                                  src={c.avatarUrl}
                                  alt={c.name}
                                  className="h-full w-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <span>{c.name.slice(0, 2).toUpperCase()}</span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate">{c.name}</p>
                              <span className="text-[11px] text-slate-400 font-mono">{c.id}</span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 max-w-[220px]">
                          <div className="space-y-0.5">
                            <p className="text-slate-700 tabular-nums">
                              {c.phone || <span className="text-slate-400">Belum ada nomor</span>}
                            </p>
                            {c.address && (
                              <p className="text-[11px] text-slate-500 truncate">{c.address}</p>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <p className={`text-xs ${getTierTextClass(c.tier)}`}>
                            {c.tier || 'Reguler'}
                          </p>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            {c.points || 0} poin
                          </p>
                        </td>

                        <td className="py-3.5 px-4 text-right tabular-nums">
                          <p className="font-medium text-slate-900">{c.totalOrders || 0}x</p>
                          {c.lastOrderDate && (
                            <span className="text-[10px] text-slate-400 block">
                              {c.lastOrderDate}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(c.totalSpent || 0)}
                        </td>

                        <td className="py-3.5 px-4 text-right tabular-nums">
                          {hasDebt ? (
                            <div className="flex flex-col items-end gap-1">
                              <span className="font-semibold text-red-700">
                                {formatCurrency(c.debt || 0)}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDebtPayingCustomer(c);
                                  setDebtPaymentAmount(c.debt || 0);
                                  setIsDebtPayModalOpen(true);
                                }}
                                className="text-[11px] font-medium text-red-700 hover:underline cursor-pointer"
                              >
                                Catat bayar
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] font-medium text-emerald-700">Lunas</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-1">
                            <button
                              id={`btn-wa-${c.id}`}
                              type="button"
                              onClick={() => handleOpenWhatsApp(c.phone, c.name)}
                              className="p-1.5 rounded-md text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 transition-colors cursor-pointer"
                              title="Kirim WhatsApp"
                            >
                              <MessageCircle className="h-4 w-4" />
                            </button>
                            <button
                              id={`btn-pos-${c.id}`}
                              type="button"
                              onClick={() => handleStartTransactionForCustomer(c)}
                              className="p-1.5 rounded-md text-slate-500 hover:bg-orange-50 hover:text-orange-700 transition-colors cursor-pointer"
                              title="Pilih di kasir"
                            >
                              <ShoppingBag className="h-4 w-4" />
                            </button>
                            <button
                              id={`btn-edit-${c.id}`}
                              type="button"
                              onClick={() => handleOpenEditModal(c)}
                              className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                              title="Ubah data"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              id={`btn-detail-${c.id}`}
                              type="button"
                              onClick={() => setDetailCustomer(c)}
                              className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                              title="Lihat rincian"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              id={`btn-del-${c.id}`}
                              type="button"
                              onClick={() => handleDeleteCustomer(c)}
                              className="p-1.5 rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                              title="Hapus"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile List */}
            <div className="lg:hidden divide-y divide-slate-100">
              {filteredCustomers.map((c) => {
                const hasDebt = (c.debt || 0) > 0;
                return (
                  <div
                    key={c.id}
                    className="p-4 space-y-3 hover:bg-slate-50 transition-colors"
                    onClick={() => setDetailCustomer(c)}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-9 w-9 shrink-0 rounded-full overflow-hidden bg-slate-800 text-white flex items-center justify-center font-semibold text-xs">
                          {c.avatarUrl ? (
                            <img
                              src={c.avatarUrl}
                              alt={c.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span>{c.name.slice(0, 2).toUpperCase()}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-semibold text-sm text-slate-900 truncate">{c.name}</h4>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            {c.phone || 'Belum ada nomor'} · {c.tier || 'Reguler'}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-medium text-slate-500 tabular-nums shrink-0">
                        {c.points || 0} poin
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs pt-2 border-t border-slate-100 tabular-nums">
                      <div className="min-w-0">
                        <span className="text-[10px] text-slate-500 block">Pesanan</span>
                        <span className="font-medium text-slate-900">{c.totalOrders || 0}x</span>
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] text-slate-500 block">Belanja</span>
                        <span className="font-semibold text-slate-900 truncate block">
                          {formatCurrency(c.totalSpent || 0)}
                        </span>
                      </div>
                      <div className="col-span-2 sm:col-span-1 sm:text-right min-w-0 flex sm:block items-center justify-between">
                        <span className="text-[10px] text-slate-500 block">Piutang</span>
                        <span
                          className={`font-semibold truncate block ${
                            hasDebt ? 'text-red-700' : 'text-emerald-700'
                          }`}
                        >
                          {hasDebt ? formatCurrency(c.debt || 0) : 'Lunas'}
                        </span>
                      </div>
                    </div>

                    <div
                      className="flex items-center justify-between pt-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenWhatsApp(c.phone, c.name)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                          <span>WhatsApp</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartTransactionForCustomer(c)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <ShoppingBag className="h-3.5 w-3.5 text-orange-700" />
                          <span>Kasir</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(c)}
                          className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomer(c)}
                          className="p-1.5 rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Add / Edit Modal */}
      {isAddEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingCustomer ? 'Ubah data pelanggan' : 'Tambah pelanggan'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {editingCustomer
                    ? `ID: ${editingCustomer.id}`
                    : 'Catat kontak pelanggan supaya mudah dipilih di kasir.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddEditModalOpen(false)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Nama lengkap <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Siti Rahmawati"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-slate-900 focus:border-orange-600 focus:outline-none focus:ring-1 focus:ring-orange-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    No. WhatsApp / Telepon
                  </label>
                  <input
                    type="tel"
                    placeholder="08123456789"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-slate-900 tabular-nums focus:border-orange-600 focus:outline-none focus:ring-1 focus:ring-orange-600"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Email (opsional)</label>
                  <input
                    type="email"
                    placeholder="email@domain.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-slate-900 focus:border-orange-600 focus:outline-none focus:ring-1 focus:ring-orange-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Level pelanggan</label>
                  <select
                    value={formData.tier}
                    onChange={(e) =>
                      setFormData({ ...formData, tier: e.target.value as CustomerTier })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-slate-900 focus:border-orange-600 focus:outline-none focus:ring-1 focus:ring-orange-600"
                  >
                    <option value="Reguler">Reguler</option>
                    <option value="Silver">Silver</option>
                    <option value="Gold">Gold</option>
                    <option value="VIP">VIP</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Piutang awal (Rp)</label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    placeholder="0"
                    value={formData.debt || ''}
                    onChange={(e) =>
                      setFormData({ ...formData, debt: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-slate-900 tabular-nums focus:border-orange-600 focus:outline-none focus:ring-1 focus:ring-orange-600"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Alamat</label>
                <input
                  type="text"
                  placeholder="Jl. Mawar No. 10"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-slate-900 focus:border-orange-600 focus:outline-none focus:ring-1 focus:ring-orange-600"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Catatan</label>
                <textarea
                  rows={2}
                  placeholder="Misalnya: biasa pesan kopi tanpa gula"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-slate-900 focus:border-orange-600 focus:outline-none focus:ring-1 focus:ring-orange-600"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Tautan foto (opsional)
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={formData.avatarUrl}
                  onChange={(e) => setFormData({ ...formData, avatarUrl: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-slate-900 font-mono text-[11px] focus:border-orange-600 focus:outline-none focus:ring-1 focus:ring-orange-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddEditModalOpen(false)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-orange-700 px-4 py-2 font-semibold text-white hover:bg-orange-800 cursor-pointer"
                >
                  {editingCustomer ? 'Simpan' : 'Tambah Pelanggan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {detailCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full overflow-hidden bg-slate-800 text-white flex items-center justify-center font-semibold text-base shrink-0">
                  {detailCustomer.avatarUrl ? (
                    <img
                      src={detailCustomer.avatarUrl}
                      alt={detailCustomer.name}
                      className="h-full w-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span>{detailCustomer.name.slice(0, 2).toUpperCase()}</span>
                  )}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">{detailCustomer.name}</h3>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {detailCustomer.tier || 'Reguler'} · {detailCustomer.id} · sejak{' '}
                    {detailCustomer.createdAt || 'awal'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailCustomer(null)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-2">
                <span className="font-semibold text-slate-900 block">Kontak</span>
                <div className="flex items-center gap-2 text-slate-700 tabular-nums">
                  <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>{detailCustomer.phone || '-'}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>{detailCustomer.email || '-'}</span>
                </div>
                <div className="flex items-start gap-2 text-slate-700">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>{detailCustomer.address || 'Alamat belum diisi'}</span>
                </div>
                {detailCustomer.notes && (
                  <p className="pt-2 border-t border-slate-200 text-slate-600">
                    Catatan: {detailCustomer.notes}
                  </p>
                )}
              </div>

              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 space-y-3 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <span className="font-semibold text-slate-900 block">Ringkasan</span>
                  <div className="grid grid-cols-2 gap-2 tabular-nums">
                    <div>
                      <span className="text-[11px] text-slate-500 block">Total belanja</span>
                      <span className="font-bold text-sm text-slate-900">
                        {formatCurrency(detailCustomer.totalSpent || 0)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 block">Pesanan</span>
                      <span className="font-bold text-sm text-slate-900">
                        {detailCustomer.totalOrders || 0} kali
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                    <span className="inline-flex items-center gap-1.5 text-slate-700 tabular-nums">
                      <Coins className="h-3.5 w-3.5 text-amber-600" />
                      <strong className="font-semibold text-slate-900">
                        {detailCustomer.points || 0} poin
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPointsAdjustModal({
                          isOpen: true,
                          customer: detailCustomer,
                          amount: 10,
                          isAdding: true,
                        })
                      }
                      className="text-xs font-medium text-orange-700 hover:underline cursor-pointer"
                    >
                      Ubah poin
                    </button>
                  </div>

                  {(detailCustomer.debt || 0) > 0 && (
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                      <span className="font-semibold text-red-700 tabular-nums">
                        Piutang {formatCurrency(detailCustomer.debt || 0)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setDebtPayingCustomer(detailCustomer);
                          setDebtPaymentAmount(detailCustomer.debt || 0);
                          setIsDebtPayModalOpen(true);
                        }}
                        className="text-xs font-medium text-red-700 hover:underline cursor-pointer"
                      >
                        Catat bayar
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleOpenWhatsApp(detailCustomer.phone, detailCustomer.name)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 py-2 font-medium hover:bg-slate-100 cursor-pointer"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                    <span>WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDetailCustomer(null);
                      handleStartTransactionForCustomer(detailCustomer);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-700 text-white py-2 font-semibold hover:bg-orange-800 cursor-pointer"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    <span>Buka Kasir</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <h4 className="font-semibold text-sm text-slate-900">Riwayat belanja</h4>
              {getCustomerTransactions(detailCustomer.id).length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                  Belum ada transaksi dari pelanggan ini.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg max-h-56 overflow-y-auto">
                  {getCustomerTransactions(detailCustomer.id).map((trx) => (
                    <div
                      key={trx.id}
                      className="flex items-start justify-between gap-3 p-3 text-xs hover:bg-slate-50"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <p className="font-semibold text-slate-900 tabular-nums">
                          {trx.orderNumber}{' '}
                          <span className="font-normal text-slate-400">·</span>{' '}
                          <span className="font-medium text-emerald-700">{trx.status}</span>
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          {trx.date} · {trx.time} · Kasir {trx.cashierName}
                        </p>
                        <p className="text-[11px] text-slate-600">
                          {trx.items.map((i) => `${i.productName} (${i.quantity}x)`).join(', ')}
                        </p>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <span className="font-semibold text-slate-900 block">
                          {formatCurrency(trx.total)}
                        </span>
                        <span className="text-[11px] text-slate-500">{trx.paymentMethod}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  const target = detailCustomer;
                  setDetailCustomer(null);
                  handleOpenEditModal(target);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-orange-700 hover:underline cursor-pointer"
              >
                <Edit2 className="h-3.5 w-3.5" />
                Ubah data
              </button>
              <button
                type="button"
                onClick={() => setDetailCustomer(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pay Debt Modal */}
      {isDebtPayModalOpen && debtPayingCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-slate-500" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Catat pembayaran piutang</h3>
                  <p className="text-[11px] text-slate-500">{debtPayingCustomer.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDebtPayModalOpen(false)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="bg-red-50/60 border border-red-200 p-3 rounded-lg text-xs">
              <span className="text-red-700">Sisa piutang saat ini</span>
              <p className="text-lg font-bold text-red-700 tabular-nums mt-0.5">
                {formatCurrency(debtPayingCustomer.debt || 0)}
              </p>
            </div>

            <div>
              <label className="block font-medium text-xs text-slate-700 mb-1">
                Jumlah diterima (Rp)
              </label>
              <input
                type="number"
                min="1000"
                max={debtPayingCustomer.debt || 0}
                value={debtPaymentAmount || ''}
                onChange={(e) => setDebtPaymentAmount(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 tabular-nums focus:border-orange-600 focus:outline-none focus:ring-1 focus:ring-orange-600"
              />
              <button
                type="button"
                onClick={() => setDebtPaymentAmount(debtPayingCustomer.debt || 0)}
                className="mt-2 text-xs font-medium text-orange-700 hover:underline cursor-pointer tabular-nums"
              >
                Isi lunas ({formatCurrency(debtPayingCustomer.debt || 0)})
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsDebtPayModalOpen(false)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  if (debtPaymentAmount <= 0) {
                    showToast('Masukkan nominal pembayaran terlebih dulu.', 'warning');
                    return;
                  }
                  recordCustomerDebtPayment(debtPayingCustomer.id, debtPaymentAmount);
                  setIsDebtPayModalOpen(false);
                  if (detailCustomer?.id === debtPayingCustomer.id) {
                    setDetailCustomer((prev) =>
                      prev
                        ? { ...prev, debt: Math.max(0, (prev.debt || 0) - debtPaymentAmount) }
                        : null
                    );
                  }
                }}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Simpan Pembayaran
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Adjust Points Modal */}
      {pointsAdjustModal.isOpen && pointsAdjustModal.customer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900">Ubah poin pelanggan</h3>
              <button
                type="button"
                onClick={() => setPointsAdjustModal({ ...pointsAdjustModal, isOpen: false })}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs tabular-nums">
              <span className="text-slate-600 block">{pointsAdjustModal.customer.name}</span>
              <strong className="text-slate-900 font-semibold mt-0.5 block">
                Saldo sekarang: {pointsAdjustModal.customer.points || 0} poin
              </strong>
            </div>

            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setPointsAdjustModal({ ...pointsAdjustModal, isAdding: true })}
                  className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    pointsAdjustModal.isAdding
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tambah
                </button>
                <button
                  type="button"
                  onClick={() => setPointsAdjustModal({ ...pointsAdjustModal, isAdding: false })}
                  className={`py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                    !pointsAdjustModal.isAdding
                      ? 'bg-white text-red-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Kurangi
                </button>
              </div>

              <input
                type="number"
                min="1"
                value={pointsAdjustModal.amount || ''}
                onChange={(e) =>
                  setPointsAdjustModal({
                    ...pointsAdjustModal,
                    amount: Math.max(1, Number(e.target.value) || 0),
                  })
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 tabular-nums focus:border-orange-600 focus:outline-none focus:ring-1 focus:ring-orange-600"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPointsAdjustModal({ ...pointsAdjustModal, isOpen: false })}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const delta = pointsAdjustModal.isAdding
                    ? pointsAdjustModal.amount
                    : -pointsAdjustModal.amount;
                  adjustCustomerPoints(pointsAdjustModal.customer!.id, delta);
                  if (detailCustomer?.id === pointsAdjustModal.customer!.id) {
                    setDetailCustomer((prev) =>
                      prev ? { ...prev, points: Math.max(0, (prev.points || 0) + delta) } : null
                    );
                  }
                  setPointsAdjustModal({ ...pointsAdjustModal, isOpen: false });
                }}
                className="rounded-lg bg-orange-700 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-800 cursor-pointer"
              >
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
