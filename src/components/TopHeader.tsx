import React, { useState, useEffect } from 'react';
import {
  Menu,
  Bell,
  ChevronDown,
  Store,
  LogOut,
  UserCheck,
  CheckCircle2,
  AlertTriangle,
  HardDrive,
  Bluetooth,
  Package,
  ArrowRight,
  CheckCheck,
  Trash2,
  Clock,
  Sparkles,
  Smartphone,
  Lock,
  Camera,
  Key,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DigitalClockAndCalendar } from './DigitalClockAndCalendar';
import { BluetoothPrinterModal } from './modals/BluetoothPrinterModal';
import { InAppNotification } from '../types';
import { DelPOSLogo } from './brand/DelPOSLogo';
import { APP_CONFIG } from '../utils/appConfig';

export const TopHeader: React.FC = () => {
  const {
    isSidebarOpen,
    setIsSidebarOpen,
    storeProfile,
    cashierName,
    currentUser,
    currentDeviceInfo,
    currentTab,
    setCurrentTab,
    products,
    logoutUser,
    notifications,
    unreadNotificationCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    clearNotifications,
    isEditProfilePhotoModalOpen,
    setIsEditProfilePhotoModalOpen,
    lockAppNow,
    lockDurationMinutes,
  } = useApp();

  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'all' | 'stock' | 'system'>('all');
  const [isBtModalOpen, setIsBtModalOpen] = useState(false);

  // Global F4 shortcut to quickly jump to POS / Cashier
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F4') {
        e.preventDefault();
        setCurrentTab('pos');
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [setCurrentTab]);

  // Filtered notifications
  const filteredNotifs = notifications.filter((n) => {
    if (notifFilter === 'stock') return n.type === 'stock_low' || n.type === 'stock_empty';
    if (notifFilter === 'system') return n.type !== 'stock_low' && n.type !== 'stock_empty';
    return true;
  });

  const lowStockCount = products.filter((p) => p.stock <= (p.minStockAlert ?? 5)).length;

  const handleNotificationClick = (notif: InAppNotification) => {
    markNotificationAsRead(notif.id);
    if (notif.actionTab) {
      setCurrentTab(notif.actionTab);
    }
    setShowNotifications(false);
  };

  return (
    <>
      <header
        id="top-header"
        className="sticky top-0 lg:relative z-40 shrink-0 flex h-16 w-full max-w-full items-center justify-between gap-1.5 sm:gap-4 border-b border-slate-200/80 bg-white/88 backdrop-blur-xl px-2 sm:px-4 md:px-6 shadow-[0_1px_12px_-8px_rgba(15,23,42,0.12)] dark:border-white/[0.08] dark:bg-[#111317]/90 dark:shadow-[0_1px_14px_-8px_rgba(0,0,0,0.72)] transition-colors duration-300"
      >
        {/* Left section: Toggle & Brand */}
        <div className="flex items-center gap-1 sm:gap-3 min-w-0">
          <button
            id="toggle-sidebar-btn"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white transition-colors focus:outline-none cursor-pointer"
            title="Buka / Tutup Menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="group/logo inline-flex items-center shrink-0">
              <DelPOSLogo variant="compact" size="md" showPoweredBy={false} />
            </div>
            <div className="hidden lg:block h-5 w-px bg-slate-200 dark:bg-slate-700 shrink-0" />
            <div className="hidden sm:flex items-center gap-2 text-xs min-w-0">
              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[130px] md:max-w-[190px] lg:max-w-[220px]">
                {storeProfile.name}
              </span>
              {storeProfile.branch && (
                <>
                  <span aria-hidden="true" className="hidden md:inline text-slate-300 dark:text-slate-600">/</span>
                  <span className="hidden md:inline text-slate-500 dark:text-slate-400 truncate max-w-[140px]">
                    {storeProfile.branch}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right section: Controls, Notifications & Profile */}
        <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
          {/* Real-time Digital Clock & Interactive Calendar */}
          <DigitalClockAndCalendar />

          {/* Active Cashier Metadata (Desktop, unboxed) */}
          <div className="hidden xl:flex items-center gap-1.5 pl-2 border-l border-slate-200 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
            <span>Kasir</span>
            <span className="font-semibold text-slate-900 dark:text-slate-100">{cashierName}</span>
          </div>

          {/* In-App Notifications Center Popover */}
          <div className="relative">
                <button
                  id="notification-bell-btn"
                  onClick={() => {
                    setShowNotifications(!showNotifications);
                    setShowProfileMenu(false);
                  }}
                  className="relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white transition-colors focus:outline-none cursor-pointer"
                  title="Notifikasi Stok & Sistem"
                >
                  <Bell className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
                  {unreadNotificationCount > 0 && (
                    <span className="absolute top-1 right-1 sm:top-1.5 sm:right-1.5 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white tabular-nums">
                      {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <>
                    {/* Backdrop on mobile */}
                    <div
                      className="fixed inset-0 z-40 bg-slate-950/35 md:hidden"
                      onClick={() => setShowNotifications(false)}
                    />

                    <div className="fixed left-3 right-3 sm:left-auto sm:absolute sm:right-0 top-16 sm:top-full mt-2 sm:w-96 sm:max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-5rem)] flex flex-col rounded-xl border border-slate-200 dark:border-white/[0.12] bg-white dark:bg-[#17191F] shadow-xl z-50 overflow-hidden">
                      {/* Header */}
                      <div className="p-4 bg-white dark:bg-[#17191F] border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-50 tracking-tight">Notifikasi</h4>
                          <p className="text-xs text-slate-500 dark:text-zinc-300 mt-0.5 tabular-nums">
                            {unreadNotificationCount > 0 ? `${unreadNotificationCount} belum dibaca` : 'Tidak ada pesan baru'}
                          </p>
                        </div>
                        
                        <div className="flex items-center gap-1">
                          {unreadNotificationCount > 0 && (
                            <button
                              onClick={markAllNotificationsAsRead}
                              className="text-[11px] font-semibold text-orange-600 dark:text-orange-300 hover:text-orange-800 dark:hover:text-orange-200 hover:bg-orange-50 dark:hover:bg-orange-500/15 px-2 py-1 rounded-md transition-colors flex items-center gap-1"
                              title="Tandai semua dibaca"
                            >
                              <CheckCheck className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Tandai Dibaca</span>
                            </button>
                          )}
                          {notifications.length > 0 && (
                            <button
                              onClick={clearNotifications}
                              className="text-[11px] font-semibold text-slate-400 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/15 p-1 rounded-md transition-colors"
                              title="Bersihkan daftar notifikasi"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Filter Tabs */}
                      <div className="flex items-center gap-1 px-3 py-2 bg-white dark:bg-[#17191F] border-b border-slate-100 dark:border-white/[0.08] text-[11px] font-medium text-slate-600 dark:text-zinc-300">
                        <button
                          onClick={() => setNotifFilter('all')}
                          className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                            notifFilter === 'all'
                              ? 'bg-orange-600 dark:bg-orange-500 text-white font-semibold'
                              : 'hover:bg-orange-50 dark:hover:bg-white/[0.08] text-slate-600 dark:text-zinc-300'
                          }`}
                        >
                          Semua ({notifications.length})
                        </button>
                        <button
                          onClick={() => setNotifFilter('stock')}
                          className={`px-2.5 py-1 rounded-md flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                            notifFilter === 'stock'
                              ? 'bg-rose-700 text-white font-semibold'
                              : 'hover:bg-rose-50 dark:hover:bg-rose-500/15 text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          <AlertTriangle className="h-3 w-3" />
                          <span>Stok ({lowStockCount})</span>
                        </button>
                        <button
                          onClick={() => setNotifFilter('system')}
                          className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                            notifFilter === 'system'
                              ? 'bg-orange-700 text-white font-semibold'
                              : 'hover:bg-orange-50 dark:hover:bg-orange-500/15 text-orange-700 dark:text-orange-300'
                          }`}
                        >
                          Sistem
                        </button>
                      </div>

                      {/* Notifications List */}
                      <div className="divide-y divide-slate-100 dark:divide-white/[0.08] max-h-80 overflow-y-auto bg-white dark:bg-[#14161B]">
                        {filteredNotifs.length === 0 ? (
                          <div className="py-10 px-4 text-center">
                            <div className="h-9 w-9 mx-auto rounded-lg bg-slate-100 dark:bg-white/[0.08] text-emerald-700 dark:text-emerald-300 flex items-center justify-center mb-2">
                              <CheckCircle2 className="h-4 w-4" />
                            </div>
                            <p className="text-xs font-semibold text-slate-900 dark:text-slate-50">Tidak ada peringatan stok</p>
                            <p className="text-[11px] text-slate-500 dark:text-zinc-300 mt-0.5">
                              Seluruh persediaan produk berada di atas batas minimum.
                            </p>
                          </div>
                        ) : (
                          filteredNotifs.map((notif) => {
                            const isLicenseAlert = notif.type === 'license';
                            const isStockAlert = notif.type === 'stock_low' || notif.type === 'stock_empty';
                            const isEmpty = notif.type === 'stock_empty';
                            const isCritical = notif.urgency === 'critical';

                            return (
                              <div
                                key={notif.id}
                                className={`p-3.5 transition-colors hover:bg-orange-50/40 dark:hover:bg-white/[0.04] flex items-start gap-3 relative ${
                                  !notif.isRead ? 'bg-orange-50/55 dark:bg-orange-500/10' : 'bg-white dark:bg-transparent'
                                }`}
                              >
                                <div
                                  className={`h-8 w-8 rounded-lg shrink-0 flex items-center justify-center mt-0.5 ${
                                    isLicenseAlert
                                      ? isCritical
                                        ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                        : 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                      : isEmpty
                                      ? 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                      : isStockAlert
                                      ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                      : 'bg-slate-100 dark:bg-white/[0.08] text-slate-600 dark:text-zinc-300'
                                  }`}
                                >
                                  {isLicenseAlert ? (
                                    isCritical ? (
                                      <ShieldAlert className="h-4 w-4" />
                                    ) : (
                                      <Key className="h-4 w-4" />
                                    )
                                  ) : isEmpty ? (
                                    <AlertTriangle className="h-4 w-4" />
                                  ) : isStockAlert ? (
                                    <Package className="h-4 w-4" />
                                  ) : (
                                    <Bell className="h-4 w-4" />
                                  )}
                                </div>

                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-1.5 mb-0.5 text-[11px]">
                                    <span
                                      className={`font-semibold whitespace-nowrap ${
                                        isLicenseAlert
                                          ? isCritical
                                            ? 'text-rose-700 dark:text-rose-300'
                                            : 'text-amber-700 dark:text-amber-300'
                                          : isEmpty
                                          ? 'text-rose-700 dark:text-rose-300'
                                          : isStockAlert
                                          ? 'text-amber-700 dark:text-amber-300'
                                          : 'text-orange-700 dark:text-orange-300'
                                      }`}
                                    >
                                      {isLicenseAlert
                                        ? isCritical
                                          ? 'Lisensi berakhir'
                                          : 'Trial H-1'
                                        : isEmpty
                                        ? 'Stok habis'
                                        : isStockAlert
                                        ? 'Stok menipis'
                                        : 'Info'}
                                    </span>
                                    <span aria-hidden="true" className="text-slate-300 dark:text-zinc-600">·</span>
                                    <span className="text-slate-500 dark:text-zinc-400 tabular-nums whitespace-nowrap">
                                      {new Date(notif.timestamp).toLocaleTimeString('id-ID', {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })} WIB
                                    </span>
                                  </div>

                                  <h5 className="text-xs font-semibold text-slate-900 dark:text-slate-50 truncate">
                                    {notif.title}
                                  </h5>

                                  <p className="text-[11px] text-slate-600 dark:text-zinc-300 leading-relaxed mt-0.5">
                                    {notif.message}
                                  </p>

                                  {isStockAlert && (
                                    <button
                                      onClick={() => handleNotificationClick(notif)}
                                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-orange-700 dark:text-orange-300 hover:text-orange-900 dark:hover:text-orange-200 transition-colors cursor-pointer"
                                    >
                                      <span>Restok produk</span>
                                      <ArrowRight className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>

                      {/* Footer Quick Action */}
                      <div className="p-2.5 bg-slate-50 dark:bg-white/[0.04] border-t border-slate-100 dark:border-white/[0.08] flex items-center justify-between text-[11px]">
                        <button
                          onClick={() => {
                            setCurrentTab('products');
                            setShowNotifications(false);
                          }}
                          className="text-xs font-semibold text-slate-700 dark:text-slate-100 hover:text-orange-700 dark:hover:text-orange-300 px-2 py-1 rounded transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <Package className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-300" />
                          <span>Kelola produk</span>
                        </button>
                        <span className="text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                          {APP_CONFIG.brand} v{APP_CONFIG.version}
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Profile Dropdown */}
              <div className="relative">
                <button
                  id="profile-dropdown-btn"
                  onClick={() => {
                    setShowProfileMenu(!showProfileMenu);
                    setShowNotifications(false);
                  }}
                  className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <div className="hidden md:flex flex-col text-right">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-none max-w-[120px] lg:max-w-[150px] truncate">
                      {currentUser?.fullName || storeProfile.owner}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-zinc-300 leading-none mt-1">
                      {currentUser?.role === 'cashier' ? 'Kasir' : 'Pemilik'}
                    </span>
                  </div>
                  <img
                    src={currentUser?.avatarUrl || storeProfile.avatarUrl}
                    alt={currentUser?.fullName || storeProfile.owner}
                    className="h-8 w-8 rounded-full object-cover border border-slate-200 dark:border-white/[0.16]"
                    referrerPolicy="no-referrer"
                  />
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-400 hidden sm:block" />
                </button>

                {showProfileMenu && (
                  <>
                    {/* Backdrop on mobile */}
                    <div
                      className="fixed inset-0 z-40 bg-slate-950/35 md:hidden"
                      onClick={() => setShowProfileMenu(false)}
                    />

                    <div className="fixed left-3 right-3 sm:left-auto sm:absolute sm:right-0 top-16 sm:top-full mt-2 sm:w-64 sm:max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-xl border border-slate-200 dark:border-white/[0.12] bg-white dark:bg-[#17191F] p-1.5 shadow-xl z-50">
                      <div className="px-3 py-2.5 border-b border-slate-100 dark:border-white/[0.08] mb-1">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-50 truncate">
                          {currentUser?.fullName || storeProfile.owner}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-zinc-300 truncate mt-0.5">
                          {currentUser?.email || storeProfile.branch}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-zinc-300 mt-1.5 truncate">
                          <span className="text-emerald-700 dark:text-emerald-300 font-medium">Terverifikasi</span>
                          {currentDeviceInfo && (
                            <>
                              <span aria-hidden="true" className="mx-1.5 text-slate-300 dark:text-zinc-600">·</span>
                              <span title={currentDeviceInfo.deviceName}>{currentDeviceInfo.deviceName}</span>
                            </>
                          )}
                        </p>
                      </div>

                      <button
                        onClick={() => {
                          setIsBtModalOpen(true);
                          setShowProfileMenu(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.08] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                      >
                        <Bluetooth className="h-4 w-4 text-slate-400 dark:text-zinc-400" />
                        <span>Printer Bluetooth</span>
                      </button>
                      <button
                        onClick={() => {
                          setCurrentTab('backup');
                          setShowProfileMenu(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.08] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                      >
                        <HardDrive className="h-4 w-4 text-slate-400 dark:text-zinc-400" />
                        <span>Cadangan & Restore</span>
                      </button>
                      <button
                        onClick={() => {
                          setIsEditProfilePhotoModalOpen(true);
                          setShowProfileMenu(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.08] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                      >
                        <Camera className="h-4 w-4 text-slate-400 dark:text-zinc-400" />
                        <span>Ubah foto profil</span>
                      </button>
                      <button
                        onClick={() => {
                          setCurrentTab('settings');
                          setShowProfileMenu(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.08] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                      >
                        <Store className="h-4 w-4 text-slate-400 dark:text-zinc-400" />
                        <span>Pengaturan toko</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowProfileMenu(false);
                          lockAppNow();
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.08] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <Lock className="h-4 w-4 text-slate-400 dark:text-zinc-400" />
                          <span>Kunci layar</span>
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                          {lockDurationMinutes}m
                        </span>
                      </button>
                      <div className="border-t border-slate-100 dark:border-white/[0.08] my-1"></div>
                      <button
                        id="topheader-logout-btn"
                        type="button"
                        onClick={() => {
                          setShowProfileMenu(false);
                          logoutUser();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
                        title="Keluar dari akun saat ini"
                      >
                        <LogOut className="h-4 w-4 shrink-0" />
                        <span>Keluar akun</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
      </header>

      {/* Global Bluetooth Printer Modal */}
      <BluetoothPrinterModal
        isOpen={isBtModalOpen}
        onClose={() => setIsBtModalOpen(false)}
      />
    </>
  );
};
