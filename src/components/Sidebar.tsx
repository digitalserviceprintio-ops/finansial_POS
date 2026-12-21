import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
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
  ChevronDown,
  ChefHat,
  QrCode,
  FileSpreadsheet,
  Mail,
  X,
  Smartphone,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Boxes,
  FolderKanban,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MainTab } from '../types';
import { DelPOSLogo } from './brand/DelPOSLogo';

interface NavSubItem {
  id: MainTab;
  label: string;
  icon: React.FC<{ className?: string }>;
  count?: number;
  alert?: boolean;
}

interface NavEntry {
  id: string;
  tab?: MainTab;
  label: string;
  icon: React.FC<{ className?: string }>;
  count?: number;
  alert?: boolean;
  children?: NavSubItem[];
}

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

  // Theme state synced with <html class="dark"> and localStorage
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      localStorage.getItem('delpos_theme') === 'dark' ||
      document.documentElement.classList.contains('dark')
    );
  });

  const applyTheme = (dark: boolean) => {
    setIsDark(dark);
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', dark);
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', dark ? '#020617' : '#0F172A');
      }
    }
    try {
      localStorage.setItem('delpos_theme', dark ? 'dark' : 'light');
    } catch {}
  };

  // Collapsible submenus & collapsed hover tooltip/flyout state
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({
    catalog: true,
    finance: true,
  });
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null);
  const [hoveredFlyoutId, setHoveredFlyoutId] = useState<string | null>(null);
  const flyoutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (flyoutTimerRef.current) clearTimeout(flyoutTimerRef.current);
    };
  }, []);

  const navEntries: NavEntry[] = [
    { id: 'dashboard', tab: 'dashboard', label: 'Ringkasan', icon: LayoutDashboard },
    {
      id: 'pos',
      tab: 'pos',
      label: 'Kasir POS',
      icon: ShoppingCart,
      count: cartQty > 0 ? cartQty : undefined,
    },
    {
      id: 'orders',
      tab: 'orders',
      label: 'Antrian Pesanan',
      icon: ChefHat,
      count: activeOrdersCount > 0 ? activeOrdersCount : undefined,
      alert: activeOrdersCount > 0,
    },
    {
      id: 'catalog',
      label: 'Katalog & Stok',
      icon: Boxes,
      count: lowStockCount > 0 ? lowStockCount : undefined,
      alert: lowStockCount > 0,
      children: [
        {
          id: 'products',
          label: 'Produk & Stok',
          icon: Package,
          count: lowStockCount > 0 ? lowStockCount : undefined,
          alert: lowStockCount > 0,
        },
        {
          id: 'categories',
          label: 'Kategori',
          icon: Layers,
          count: categories.length > 0 ? categories.length : undefined,
        },
        {
          id: 'customer_catalog',
          label: 'Katalog QR',
          icon: QrCode,
        },
      ],
    },
    {
      id: 'transactions',
      tab: 'transactions',
      label: 'Riwayat Transaksi',
      icon: Receipt,
      count: transactions.length > 0 ? transactions.length : undefined,
    },
    {
      id: 'customers',
      tab: 'customers',
      label: 'Pelanggan',
      icon: Users,
      count: customers.length > 0 ? customers.length : undefined,
    },
    {
      id: 'finance',
      label: 'Keuangan',
      icon: Wallet,
      children: [
        { id: 'cashflow', label: 'Arus Kas', icon: Wallet },
        { id: 'reports', label: 'Laporan Finansial', icon: BarChart3 },
      ],
    },
    {
      id: 'integrations',
      label: 'Integrasi & Data',
      icon: FolderKanban,
      children: [
        { id: 'google_apps_script', label: 'Spreadsheet', icon: FileSpreadsheet },
        { id: 'gmail', label: 'Gmail', icon: Mail },
        { id: 'backup', label: 'Cadangan Data', icon: HardDrive },
      ],
    },
  ];

  const bottomNavItems: { id: MainTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'settings', label: 'Pengaturan Toko', icon: Settings },
    { id: 'about', label: 'Bantuan & Info', icon: HelpCircle },
  ];

  // Auto-open submenu containing active tab
  useEffect(() => {
    navEntries.forEach((entry) => {
      if (entry.children?.some((child) => child.id === currentTab)) {
        setOpenMenus((prev) => (prev[entry.id] ? prev : { ...prev, [entry.id]: true }));
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTab]);

  const isCollapsed = !isSidebarOpen;

  const handleNavClick = (tab: MainTab) => {
    setCurrentTab(tab);
    setHoveredFlyoutId(null);
    setHoveredItemId(null);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setIsSidebarOpen(false);
    }
  };

  const toggleSubmenu = (id: string) => {
    setOpenMenus((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleFlyoutEnter = (id: string) => {
    if (flyoutTimerRef.current) {
      clearTimeout(flyoutTimerRef.current);
      flyoutTimerRef.current = null;
    }
    setHoveredItemId(id);
    setHoveredFlyoutId(id);
  };

  const handleFlyoutLeave = () => {
    flyoutTimerRef.current = setTimeout(() => {
      setHoveredItemId(null);
      setHoveredFlyoutId(null);
    }, 120);
  };
  // Use a clean absolute tooltip anchored to its relative wrapper
  const renderLocalTooltip = (label: string, count?: number, alert?: boolean) => (
    <motion.div
      initial={{ opacity: 0, x: -6, scale: 0.96 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: -6, scale: 0.96 }}
      transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-none hidden lg:flex items-center gap-2 absolute left-full top-1/2 -translate-y-1/2 ml-3 z-[70] rounded-xl px-3 py-1.5 text-xs font-medium whitespace-nowrap bg-slate-900/92 text-white border border-slate-700/80 shadow-lg backdrop-blur-md dark:bg-white/95 dark:text-slate-900 dark:border-white"
    >
      <span>{label}</span>
      {count !== undefined && (
        <span
          className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
            alert
              ? 'bg-amber-500/25 text-amber-300 dark:bg-amber-100 dark:text-amber-800'
              : 'bg-white/15 text-slate-200 dark:bg-slate-200 dark:text-slate-700'
          }`}
        >
          {count}
        </span>
      )}
    </motion.div>
  );
  return (
    <>
      {/* Mobile Backdrop */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[45] bg-slate-950/45 backdrop-blur-xs lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <aside
        id="main-sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col justify-between shrink-0 backdrop-blur-2xl
          transition-[width,transform,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[width,transform]
          border-r lg:relative lg:inset-auto lg:z-30 lg:h-full lg:rounded-2xl lg:border
          bg-white/88 border-white/90 shadow-[0_18px_45px_-18px_rgba(15,23,42,0.22)]
          lg:bg-white/80 lg:border-white/90 lg:shadow-[0_10px_30px_-16px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.95)]
          dark:bg-[#13151A]/94 dark:border-white/[0.08] dark:shadow-[0_18px_45px_-18px_rgba(0,0,0,0.8)]
          lg:dark:bg-[#14161B]/88 lg:dark:border-white/[0.085] lg:dark:shadow-[0_14px_34px_-16px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.06)]
          ${
            isSidebarOpen
              ? 'w-[264px] max-w-[85vw] translate-x-0 lg:w-[252px]'
              : 'w-[264px] max-w-[85vw] -translate-x-full pointer-events-none lg:translate-x-0 lg:pointer-events-auto lg:w-[72px]'
          }`}
      >
        {/* Mobile Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-slate-800/80 px-4 h-16 lg:hidden shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <DelPOSLogo variant="compact" size="sm" showPoweredBy={false} />
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {storeProfile.name}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setIsSidebarOpen(false)}
            aria-label="Tutup menu"
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-900/5 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Desktop Collapse/Expand Header Strip */}
        <div
          className={`hidden lg:flex items-center h-12 px-3 border-b border-slate-200/60 dark:border-slate-800/70 shrink-0 ${
            isCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          {!isCollapsed && (
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 pl-1.5 truncate">
              Menu utama
            </span>
          )}
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={() => {
              setIsSidebarOpen(!isSidebarOpen);
              setHoveredItemId(null);
              setHoveredFlyoutId(null);
            }}
            aria-label={isCollapsed ? 'Lebarkan menu samping' : 'Ciutkan menu samping'}
            title={isCollapsed ? 'Lebarkan menu' : 'Ciutkan menu'}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-900/5 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            {isCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </motion.button>
        </div>

        {/* Scrollable Navigation Content */}
        <div
          className={`flex-1 min-h-0 p-3 space-y-1.5 ${
            isCollapsed ? 'lg:p-2.5 lg:space-y-1 lg:overflow-visible overflow-y-auto no-scrollbar' : 'overflow-y-auto no-scrollbar'
          }`}
        >
          {/* Primary Quick Action: Buka Kasir */}
          <div
            className="relative mb-3"
            onMouseEnter={() => isCollapsed && setHoveredItemId('__quick_pos__')}
            onMouseLeave={() => setHoveredItemId(null)}
          >
            <motion.button
              id="open-pos-quick-btn"
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => handleNavClick('pos')}
              className={`group flex w-full items-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-[0_8px_18px_-8px_rgba(234,88,12,0.62),inset_0_1px_0_rgba(255,255,255,0.3)] hover:brightness-105 transition-all cursor-pointer ${
                isCollapsed ? 'lg:justify-center lg:h-11 lg:px-0 px-3.5 py-2.5 justify-between' : 'justify-between px-3.5 py-2.5'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <ShoppingCart className="h-4 w-4 shrink-0 text-orange-50" />
                <span className={`text-xs font-semibold whitespace-nowrap ${isCollapsed ? 'lg:hidden' : ''}`}>
                  Buka Kasir
                </span>
              </span>
              <ChevronRight
                className={`h-3.5 w-3.5 shrink-0 text-orange-100 transition-transform duration-200 group-hover:translate-x-0.5 ${
                  isCollapsed ? 'lg:hidden' : ''
                }`}
              />
            </motion.button>
            <AnimatePresence>
              {isCollapsed && hoveredItemId === '__quick_pos__' && renderLocalTooltip('Buka Kasir', cartQty > 0 ? cartQty : undefined)}
            </AnimatePresence>
          </div>

          {/* Nav Entries & Submenus */}
          <nav aria-label="Menu navigasi samping" className="space-y-1">
            {navEntries.map((entry) => {
              const Icon = entry.icon;
              const hasChildren = Boolean(entry.children && entry.children.length > 0);
              const isChildActive = Boolean(entry.children?.some((c) => c.id === currentTab));
              const isDirectActive = entry.tab === currentTab;
              const isActive = isDirectActive || isChildActive;
              const isOpen = Boolean(openMenus[entry.id]);

              if (hasChildren && entry.children) {
                return (
                  <div
                    key={entry.id}
                    className="relative"
                    onMouseEnter={() => isCollapsed && handleFlyoutEnter(entry.id)}
                    onMouseLeave={() => isCollapsed && handleFlyoutLeave()}
                  >
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        if (isCollapsed && typeof window !== 'undefined' && window.innerWidth >= 1024) {
                          setHoveredFlyoutId((prev) => (prev === entry.id ? null : entry.id));
                        } else {
                          toggleSubmenu(entry.id);
                        }
                      }}
                      className={`group relative flex w-full items-center rounded-xl py-2.5 text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                        isCollapsed
                          ? 'lg:justify-center lg:px-0 px-3 justify-between'
                          : 'justify-between px-3'
                      } ${
                        isChildActive
                          ? 'text-orange-800 dark:text-orange-200 font-semibold'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white font-medium'
                      }`}
                    >
                      {/* Sliding background highlight when child active & rail collapsed */}
                      {isChildActive && isCollapsed && (
                        <motion.span
                          layoutId="sidebar-active-indicator"
                          aria-hidden="true"
                          transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                          className="hidden lg:block absolute inset-0 rounded-xl bg-orange-500/12 border border-orange-500/28 dark:bg-orange-400/18 dark:border-orange-400/32"
                        />
                      )}

                      {!isChildActive && (
                        <span className="absolute inset-0 rounded-xl bg-slate-900/0 group-hover:bg-slate-900/[0.045] dark:group-hover:bg-white/[0.06] transition-colors" />
                      )}

                      <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`svg-icon-live h-4 w-4 shrink-0 transition-colors ${
                            isChildActive
                              ? 'text-orange-600 dark:text-orange-300'
                              : 'text-slate-400 group-hover:text-slate-700 dark:text-slate-400 dark:group-hover:text-slate-100'
                          }`}
                        />
                        <span className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                          {entry.label}
                        </span>
                      </div>

                      <div className={`relative z-10 flex items-center gap-1.5 shrink-0 ${isCollapsed ? 'lg:hidden' : ''}`}>
                        {entry.count !== undefined && (
                          <span
                            className={`text-[11px] tabular-nums font-semibold ${
                              entry.alert ? 'text-amber-700 dark:text-amber-400' : 'text-slate-400'
                            }`}
                          >
                            {entry.count}
                          </span>
                        )}
                        <ChevronDown
                          className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </div>

                      {/* Collapsed alert indicator dot */}
                      {isCollapsed && entry.alert && entry.count !== undefined && (
                        <span
                          aria-hidden="true"
                          className="hidden lg:block absolute top-1.5 right-2 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white dark:ring-slate-900"
                        />
                      )}
                    </motion.button>

                    {/* Expanded Submenu Accordion */}
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                          className={`overflow-hidden ${isCollapsed ? 'lg:hidden' : ''}`}
                        >
                          <div className="mt-1 ml-4 pl-2.5 border-l border-slate-200/80 dark:border-slate-700/80 space-y-0.5 py-0.5">
                            {entry.children.map((sub) => {
                              const SubIcon = sub.icon;
                              const isSubActive = currentTab === sub.id;
                              return (
                                <button
                                  key={sub.id}
                                  id={`sidebar-nav-${sub.id}`}
                                  type="button"
                                  onClick={() => handleNavClick(sub.id)}
                                  className={`group relative flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[12.5px] transition-colors cursor-pointer whitespace-nowrap ${
                                    isSubActive
                                      ? 'text-orange-800 dark:text-white font-semibold'
                                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 font-medium'
                                  }`}
                                >
                                  {isSubActive ? (
                                    <motion.span
                                      layoutId={isCollapsed ? undefined : 'sidebar-active-indicator'}
                                      aria-hidden="true"
                                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                                      className="absolute inset-0 rounded-lg bg-white/95 border border-orange-200/90 shadow-[0_4px_12px_-6px_rgba(234,88,12,0.28)] dark:bg-orange-500/20 dark:border-orange-400/35"
                                    />
                                  ) : (
                                    <span className="absolute inset-0 rounded-lg bg-slate-900/0 group-hover:bg-slate-900/[0.04] dark:group-hover:bg-white/[0.06] transition-colors" />
                                  )}

                                  <div className="relative z-10 flex items-center gap-2 min-w-0">
                                    <SubIcon
                                      className={`svg-icon-live h-3.5 w-3.5 shrink-0 transition-colors ${
                                        isSubActive
                                          ? 'text-orange-600 dark:text-orange-300'
                                          : 'text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200'
                                      }`}
                                    />
                                    <span className="truncate">{sub.label}</span>
                                  </div>

                                  {sub.count !== undefined && (
                                    <span
                                      className={`relative z-10 text-[11px] tabular-nums shrink-0 pl-2 ${
                                        sub.alert
                                          ? 'font-semibold text-amber-700 dark:text-amber-400'
                                          : isSubActive
                                          ? 'font-semibold text-orange-700 dark:text-orange-200'
                                          : 'text-slate-400'
                                      }`}
                                    >
                                      {sub.count}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Collapsed Desktop Glass Flyout Submenu */}
                    <AnimatePresence>
                      {isCollapsed && hoveredFlyoutId === entry.id && (
                        <motion.div
                          initial={{ opacity: 0, x: -8, scale: 0.96 }}
                          animate={{ opacity: 1, x: 0, scale: 1 }}
                          exit={{ opacity: 0, x: -8, scale: 0.96 }}
                          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                          onMouseEnter={() => handleFlyoutEnter(entry.id)}
                          onMouseLeave={handleFlyoutLeave}
                          className={`hidden lg:block absolute left-full ml-3 z-[70] w-52 rounded-2xl p-2 border backdrop-blur-2xl bg-white/92 border-white/90 shadow-[0_20px_44px_-16px_rgba(15,23,42,0.24)] dark:bg-slate-900/94 dark:border-slate-700/80 dark:shadow-[0_20px_44px_-16px_rgba(0,0,0,0.7)] ${
                            entry.id === 'integrations' ? 'bottom-0' : 'top-0'
                          }`}
                        >
                          <div className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-400 border-b border-slate-200/70 dark:border-slate-800 mb-1">
                            {entry.label}
                          </div>
                          <div className="space-y-0.5">
                            {entry.children.map((sub) => {
                              const SubIcon = sub.icon;
                              const isSubActive = currentTab === sub.id;
                              return (
                                <button
                                  key={sub.id}
                                  type="button"
                                  onClick={() => handleNavClick(sub.id)}
                                  className={`group flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs transition-colors cursor-pointer ${
                                    isSubActive
                                      ? 'bg-orange-50 text-orange-700 font-semibold dark:bg-orange-500/20 dark:text-orange-200'
                                      : 'text-slate-700 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:bg-white/10 font-medium'
                                  }`}
                                >
                                  <span className="flex items-center gap-2 min-w-0">
                                    <SubIcon className="svg-icon-live h-3.5 w-3.5 shrink-0" />
                                    <span className="truncate">{sub.label}</span>
                                  </span>
                                  {sub.count !== undefined && (
                                    <span
                                      className={`text-[11px] tabular-nums ${
                                        sub.alert ? 'font-semibold text-amber-600 dark:text-amber-400' : 'text-slate-400'
                                      }`}
                                    >
                                      {sub.count}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              }

              // Direct top-level item
              return (
                <div
                  key={entry.id}
                  className="relative"
                  onMouseEnter={() => isCollapsed && setHoveredItemId(entry.id)}
                  onMouseLeave={() => setHoveredItemId(null)}
                >
                  <motion.button
                    id={`sidebar-nav-${entry.tab}`}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => entry.tab && handleNavClick(entry.tab)}
                    className={`group relative flex w-full items-center rounded-xl py-2.5 text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                      isCollapsed
                        ? 'lg:justify-center lg:px-0 px-3 justify-between'
                        : 'justify-between px-3'
                    } ${
                      isActive
                        ? 'text-orange-800 dark:text-white font-semibold'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white font-medium'
                    }`}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId="sidebar-active-indicator"
                        aria-hidden="true"
                        transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-white/95 border border-orange-200/90 shadow-[0_6px_16px_-8px_rgba(234,88,12,0.3)] dark:bg-orange-500/20 dark:border-orange-400/35"
                      />
                    ) : (
                      <span className="absolute inset-0 rounded-xl bg-slate-900/0 group-hover:bg-slate-900/[0.045] dark:group-hover:bg-white/[0.06] transition-colors" />
                    )}

                    <div className="relative z-10 flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`svg-icon-live h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                          isActive
                            ? 'text-orange-600 dark:text-orange-300'
                            : 'text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-100'
                        }`}
                      />
                      <span className={`truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                        {entry.label}
                      </span>
                    </div>

                    {entry.count !== undefined && (
                      <span
                        className={`relative z-10 text-[11px] tabular-nums shrink-0 pl-2 ${
                          isCollapsed ? 'lg:hidden' : ''
                        } ${
                          entry.alert
                            ? 'font-semibold text-amber-700 dark:text-amber-400'
                            : isActive
                            ? 'font-semibold text-orange-700 dark:text-orange-200'
                            : 'text-slate-400'
                        }`}
                      >
                        {entry.count}
                      </span>
                    )}

                    {isCollapsed && entry.count !== undefined && (
                      <span
                        aria-hidden="true"
                        className={`hidden lg:block absolute top-1.5 right-2 h-2 w-2 rounded-full ring-2 ring-white dark:ring-slate-900 ${
                          entry.alert ? 'bg-amber-500' : 'bg-orange-500'
                        }`}
                      />
                    )}
                  </motion.button>

                  <AnimatePresence>
                    {isCollapsed &&
                      hoveredItemId === entry.id &&
                      renderLocalTooltip(entry.label, entry.count, entry.alert)}
                  </AnimatePresence>
                </div>
              );
            })}
          </nav>
        </div>

        {/* Bottom Utility Controls & Light/Dark Switch */}
        <div
          className={`border-t border-slate-200/70 dark:border-slate-800/80 space-y-0.5 shrink-0 ${
            isCollapsed ? 'p-3 lg:p-2.5' : 'p-3'
          }`}
        >
          {/* Light / Dark Segmented Switch */}
          <div
            className="relative mb-1.5"
            onMouseEnter={() => isCollapsed && setHoveredItemId('__theme__')}
            onMouseLeave={() => setHoveredItemId(null)}
          >
            {isCollapsed ? (
              <div className="hidden lg:flex justify-center">
                <motion.button
                  id="sidebar-theme-toggle-compact"
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  onClick={() => applyTheme(!isDark)}
                  aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white/70 text-slate-700 hover:bg-white dark:border-slate-700 dark:bg-slate-800/80 dark:text-amber-300 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={isDark ? 'moon' : 'sun'}
                      initial={{ rotate: -45, opacity: 0, scale: 0.7 }}
                      animate={{ rotate: 0, opacity: 1, scale: 1 }}
                      exit={{ rotate: 45, opacity: 0, scale: 0.7 }}
                      transition={{ duration: 0.18 }}
                      className="flex items-center justify-center"
                    >
                      {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4 text-amber-500" />}
                    </motion.span>
                  </AnimatePresence>
                </motion.button>
              </div>
            ) : null}

            <div className={isCollapsed ? 'lg:hidden' : ''}>
              <div
                id="sidebar-theme-switch"
                role="group"
                aria-label="Tema tampilan"
                className="relative grid grid-cols-2 p-1 rounded-xl bg-slate-900/[0.05] border border-white/70 dark:bg-slate-800/80 dark:border-slate-700/70"
              >
                <motion.span
                  aria-hidden="true"
                  layout
                  transition={{ type: 'spring', stiffness: 460, damping: 30 }}
                  className="absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-lg bg-white border border-white shadow-xs dark:bg-slate-950 dark:border-slate-700"
                  style={{ left: isDark ? 'calc(50% + 2px)' : '4px' }}
                />
                <button
                  type="button"
                  onClick={() => applyTheme(false)}
                  aria-pressed={!isDark}
                  className={`relative z-10 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    !isDark ? 'text-slate-900' : 'text-slate-500 hover:text-slate-200'
                  }`}
                >
                  <Sun className={`h-3.5 w-3.5 ${!isDark ? 'text-amber-500' : ''}`} />
                  <span>Terang</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyTheme(true)}
                  aria-pressed={isDark}
                  className={`relative z-10 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isDark ? 'text-orange-200' : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Moon className={`h-3.5 w-3.5 ${isDark ? 'text-orange-300' : ''}`} />
                  <span>Gelap</span>
                </button>
              </div>
            </div>

            <AnimatePresence>
              {isCollapsed &&
                hoveredItemId === '__theme__' &&
                renderLocalTooltip(isDark ? 'Mode Gelap (klik untuk Terang)' : 'Mode Terang (klik untuk Gelap)')}
            </AnimatePresence>
          </div>

          {/* Install PWA */}
          <div
            className="relative"
            onMouseEnter={() => isCollapsed && setHoveredItemId('__pwa__')}
            onMouseLeave={() => setHoveredItemId(null)}
          >
            <button
              id="sidebar-pwa-install-btn"
              type="button"
              onClick={() => {
                setIsPwaInstallModalOpen(true);
                if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                  setIsSidebarOpen(false);
                }
              }}
              className={`flex w-full items-center gap-2.5 rounded-xl py-2 text-[12.5px] font-medium text-slate-600 hover:bg-slate-900/[0.045] hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.06] dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap ${
                isCollapsed ? 'lg:justify-center lg:px-0 px-3' : 'px-3'
              }`}
            >
              <Smartphone className="h-4 w-4 text-slate-400 shrink-0" />
              <span className={isCollapsed ? 'lg:hidden' : ''}>Pasang Aplikasi</span>
            </button>
            <AnimatePresence>
              {isCollapsed && hoveredItemId === '__pwa__' && renderLocalTooltip('Pasang Aplikasi')}
            </AnimatePresence>
          </div>

          {/* Settings & About */}
          {bottomNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <div
                key={item.id}
                className="relative"
                onMouseEnter={() => isCollapsed && setHoveredItemId(`bottom-${item.id}`)}
                onMouseLeave={() => setHoveredItemId(null)}
              >
                <button
                  id={`sidebar-bottom-${item.id}`}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`relative flex w-full items-center gap-2.5 rounded-xl py-2 text-[12.5px] transition-colors cursor-pointer whitespace-nowrap ${
                    isCollapsed ? 'lg:justify-center lg:px-0 px-3' : 'px-3'
                  } ${
                    isActive
                      ? 'text-orange-800 dark:text-white font-semibold'
                      : 'text-slate-600 font-medium hover:bg-slate-900/[0.045] hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.06] dark:hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="sidebar-active-indicator"
                      aria-hidden="true"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-white/95 border border-orange-200/90 shadow-[0_6px_16px_-8px_rgba(234,88,12,0.3)] dark:bg-orange-500/20 dark:border-orange-400/35"
                    />
                  )}
                  <Icon
                    className={`relative z-10 h-4 w-4 shrink-0 ${
                      isActive ? 'text-orange-600 dark:text-orange-300' : 'text-slate-400'
                    }`}
                  />
                  <span className={`relative z-10 truncate ${isCollapsed ? 'lg:hidden' : ''}`}>
                    {item.label}
                  </span>
                </button>
                <AnimatePresence>
                  {isCollapsed && hoveredItemId === `bottom-${item.id}` && renderLocalTooltip(item.label)}
                </AnimatePresence>
              </div>
            );
          })}

          {/* Logout */}
          <div
            className="relative"
            onMouseEnter={() => isCollapsed && setHoveredItemId('__logout__')}
            onMouseLeave={() => setHoveredItemId(null)}
          >
            <button
              id="sidebar-logout-btn"
              type="button"
              onClick={() => {
                setIsSidebarOpen(false);
                logoutUser();
              }}
              className={`flex w-full items-center gap-2.5 rounded-xl py-2 text-[12.5px] font-medium text-rose-700 hover:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/15 transition-colors cursor-pointer whitespace-nowrap ${
                isCollapsed ? 'lg:justify-center lg:px-0 px-3' : 'px-3'
              }`}
              title="Keluar dari akun saat ini"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span className={isCollapsed ? 'lg:hidden' : ''}>Keluar</span>
            </button>
            <AnimatePresence>
              {isCollapsed && hoveredItemId === '__logout__' && renderLocalTooltip('Keluar')}
            </AnimatePresence>
          </div>
        </div>
      </aside>
    </>
  );
};
