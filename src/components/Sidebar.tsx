import React, { useState, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Receipt,
  Package,
  Layers,
  Users,
  Wallet,
  BarChart3,
  HardDrive,
  Settings,
  HelpCircle,
  LogOut,
  ChevronRight,
  ChefHat,
  QrCode,
  FileSpreadsheet,
  Mail,
  X,
  Smartphone,
  Pin,
  PanelLeft,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MainTab } from '../types';
import { DelPOSLogo } from './brand/DelPOSLogo';

export const Sidebar: React.FC = () => {
  const {
    currentTab,
    setCurrentTab,
    isSidebarOpen,
    setIsSidebarOpen,
    cart,
    products,
    categories,
    customers,
    transactions,
    customerOrders,
    logoutUser,
    storeProfile,
    setIsPwaInstallModalOpen,
  } = useApp();

  const cartQty = cart.reduce((a, c) => a + c.quantity, 0);
  const lowStockCount = products.filter((p) => p.stock <= (p.minStockAlert ?? 5)).length;
  const activeOrdersCount = customerOrders.filter(
    (o) => o.status === 'MENUNGGU' || o.status === 'DIPROSES'
  ).length;

  const primaryNav: {
    id: MainTab;
    label: string;
    icon: React.FC<{ className?: string }>;
    count?: number;
    alert?: boolean;
  }[] = [
    { id: 'dashboard', label: 'Ringkasan', icon: LayoutDashboard },
    { id: 'pos', label: 'Kasir POS', icon: ShoppingCart, count: cartQty > 0 ? cartQty : undefined },
    { id: 'orders', label: 'Antrian Pesanan', icon: ChefHat, count: activeOrdersCount > 0 ? activeOrdersCount : undefined, alert: activeOrdersCount > 0 },
    { id: 'transactions', label: 'Riwayat Transaksi', icon: Receipt, count: transactions.length > 0 ? transactions.length : undefined },
    { id: 'products', label: 'Produk & Stok', icon: Package, count: lowStockCount > 0 ? lowStockCount : undefined, alert: lowStockCount > 0 },
    { id: 'categories', label: 'Kategori', icon: Layers, count: categories.length > 0 ? categories.length : undefined },
    { id: 'customers', label: 'Pelanggan', icon: Users, count: customers.length > 0 ? customers.length : undefined },
  ];

  const financeNav: {
    id: MainTab;
    label: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'cashflow', label: 'Arus Kas', icon: Wallet },
    { id: 'reports', label: 'Laporan Finansial', icon: BarChart3 },
    { id: 'customer_catalog', label: 'Katalog QR', icon: QrCode },
  ];

  const utilityNav: {
    id: MainTab;
    label: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'google_apps_script', label: 'Spreadsheet', icon: FileSpreadsheet },
    { id: 'gmail', label: 'Gmail', icon: Mail },
    { id: 'backup', label: 'Cadangan Data', icon: HardDrive },
  ];

  const bottomNavItems: { id: MainTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'settings', label: 'Pengaturan Toko', icon: Settings },
    { id: 'about', label: 'Bantuan & Info', icon: HelpCircle },
  ];

  const [isHovered, setIsHovered] = useState(false);
  const leaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (leaveTimerRef.current) {
        clearTimeout(leaveTimerRef.current);
      }
    };
  }, []);

  const handleMouseEnter = () => {
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    if (leaveTimerRef.current) {
      clearTimeout(leaveTimerRef.current);
    }
    leaveTimerRef.current = setTimeout(() => {
      setIsHovered(false);
    }, 240);
  };

  const effectiveOpen = isSidebarOpen || isHovered;

  const handleNavClick = (tab: MainTab) => {
    setCurrentTab(tab);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsSidebarOpen(false);
      setIsHovered(false);
    } else if (!isSidebarOpen) {
      setIsHovered(false);
    }
  };

  const renderNavButton = (item: {
    id: MainTab;
    label: string;
    icon: React.FC<{ className?: string }>;
    count?: number;
    alert?: boolean;
  }) => {
    const Icon = item.icon;
    const isActive = currentTab === item.id;
    return (
      <button
        key={item.id}
        id={`sidebar-nav-${item.id}`}
        onClick={() => handleNavClick(item.id)}
        className={`group flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
          isActive
            ? 'bg-slate-100 text-slate-900 font-semibold'
            : 'text-slate-600 font-medium hover:bg-slate-50 hover:text-slate-900'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Icon
            className={`h-4 w-4 shrink-0 transition-colors ${
              isActive ? 'text-indigo-700' : 'text-slate-400 group-hover:text-slate-700'
            }`}
          />
          <span className="truncate">{item.label}</span>
        </div>
        {item.count !== undefined && (
          <span
            className={`text-xs tabular-nums shrink-0 pl-2 ${
              item.alert
                ? 'font-semibold text-amber-700'
                : isActive
                ? 'font-semibold text-slate-700'
                : 'text-slate-400'
            }`}
          >
            {item.count}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      {/* Mobile Backdrop */}
      <div
        className={`fixed inset-0 z-40 bg-slate-950/40 transition-opacity duration-200 lg:hidden ${
          effectiveOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => {
          setIsSidebarOpen(false);
          setIsHovered(false);
        }}
        aria-hidden="true"
      />

      {/* Desktop Left-Edge Hover Trigger */}
      {!effectiveOpen && (
        <div
          onMouseEnter={handleMouseEnter}
          className="hidden lg:flex fixed left-0 top-16 bottom-0 w-2.5 hover:w-4 z-40 cursor-pointer items-center justify-center group transition-all duration-150"
          title="Arahkan kursor ke tepi kiri untuk membuka menu"
        >
          <div className="h-14 w-1 rounded-r-full bg-slate-300/70 group-hover:bg-indigo-600 transition-colors" />
        </div>
      )}

      <aside
        id="main-sidebar"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`fixed inset-y-0 left-0 z-50 flex flex-col justify-between border-r bg-white transition-all duration-200 ease-out no-scrollbar lg:static lg:z-auto lg:h-[calc(100vh-4rem)] ${
          effectiveOpen
            ? 'w-72 max-w-[85vw] translate-x-0 shadow-xl border-slate-200 lg:w-60 lg:translate-x-0 lg:opacity-100 lg:shadow-none'
            : '-translate-x-full pointer-events-none border-transparent lg:w-0 lg:translate-x-0 lg:opacity-0 lg:border-r-0 lg:overflow-hidden lg:pointer-events-none'
        }`}
      >
        <div className="w-72 max-w-[85vw] lg:w-60 shrink-0 flex flex-col justify-between h-full overflow-hidden">
          {/* Mobile Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-4 h-16 lg:hidden">
            <div className="flex items-center gap-2 min-w-0">
              <DelPOSLogo variant="compact" size="sm" showPoweredBy={false} />
              <span className="text-xs font-semibold text-slate-900 truncate">{storeProfile.name}</span>
            </div>
            <button
              onClick={() => {
                setIsSidebarOpen(false);
                setIsHovered(false);
              }}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Tutup Menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Primary Action & Navigation Groups */}
          <div className="flex-1 overflow-y-auto p-3 space-y-5 no-scrollbar">
            {/* Clean Flat Primary Action */}
            <button
              id="open-pos-quick-btn"
              onClick={() => handleNavClick('pos')}
              className="flex w-full items-center justify-between rounded-lg bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-slate-300" />
                <span>Buka Kasir</span>
              </span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {/* Group 1: Operasional */}
            <div className="space-y-1">
              <div className="flex items-center justify-between px-2.5 pb-1">
                <span className="text-[11px] font-medium text-slate-400">Operasional</span>
                <button
                  type="button"
                  onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                  className="hidden lg:inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
                  title={isSidebarOpen ? 'Menu disematkan' : 'Mode buka otomatis aktif'}
                >
                  {isSidebarOpen ? <Pin className="h-3 w-3" /> : <PanelLeft className="h-3 w-3" />}
                  <span>{isSidebarOpen ? 'Semat' : 'Auto'}</span>
                </button>
              </div>
              <nav className="space-y-0.5">
                {primaryNav.map(renderNavButton)}
              </nav>
            </div>

            {/* Group 2: Keuangan & Katalog */}
            <div className="space-y-1 pt-3 border-t border-slate-100">
              <div className="px-2.5 pb-1">
                <span className="text-[11px] font-medium text-slate-400">Keuangan & Katalog</span>
              </div>
              <nav className="space-y-0.5">
                {financeNav.map(renderNavButton)}
              </nav>
            </div>

            {/* Group 3: Integrasi & Data */}
            <div className="space-y-1 pt-3 border-t border-slate-100">
              <div className="px-2.5 pb-1">
                <span className="text-[11px] font-medium text-slate-400">Integrasi & Data</span>
              </div>
              <nav className="space-y-0.5">
                {utilityNav.map(renderNavButton)}
              </nav>
            </div>
          </div>

          {/* Bottom Utility Controls */}
          <div className="border-t border-slate-200 p-3 bg-white space-y-0.5">
            <button
              id="sidebar-pwa-install-btn"
              onClick={() => {
                setIsPwaInstallModalOpen(true);
                if (window.innerWidth < 1024) {
                  setIsSidebarOpen(false);
                  setIsHovered(false);
                }
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <Smartphone className="h-4 w-4 text-slate-400 shrink-0" />
              <span>Pasang Aplikasi</span>
            </button>

            {bottomNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`sidebar-bottom-${item.id}`}
                  onClick={() => handleNavClick(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-slate-100 text-slate-900 font-semibold'
                      : 'text-slate-600 font-medium hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-indigo-700' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}

            <button
              id="sidebar-logout-btn"
              type="button"
              onClick={() => {
                setIsSidebarOpen(false);
                setIsHovered(false);
                logoutUser();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
              title="Keluar dari akun saat ini"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
