import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  LayoutDashboard,
  ShoppingCart,
  Receipt,
  Package,
  BarChart3,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MainTab } from '../types';

export const BottomNav: React.FC = () => {
  const { currentTab, setCurrentTab, cart } = useApp();

  const cartCount = cart.reduce((a, c) => a + c.quantity, 0);

  const navItems: {
    id: MainTab;
    label: string;
    icon: React.FC<{ className?: string }>;
    badgeCount?: number;
  }[] = [
    { id: 'dashboard', label: 'Beranda', icon: LayoutDashboard },
    { id: 'pos', label: 'Kasir', icon: ShoppingCart, badgeCount: cartCount },
    { id: 'transactions', label: 'Riwayat', icon: Receipt },
    { id: 'products', label: 'Produk', icon: Package },
    { id: 'reports', label: 'Laporan', icon: BarChart3 },
  ];

  // Check if currentTab matches any of the 5 bottom items
  const hasActiveMatch = navItems.some((item) => item.id === currentTab);

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-5 pointer-events-none lg:hidden">
      <nav
        id="mobile-bottom-nav"
        aria-label="Navigasi utama"
        className="pointer-events-auto relative mx-auto flex h-[60px] max-w-md sm:max-w-lg items-center justify-around rounded-2xl border border-white/85 bg-white/85 px-1 sm:px-2 backdrop-blur-xl shadow-[0_14px_38px_-14px_rgba(15,23,42,0.22),inset_0_1px_0_rgba(255,255,255,0.95)] dark:border-white/[0.1] dark:bg-[#14161B]/92 dark:shadow-[0_16px_40px_-14px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.08)]"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;

          return (
            <motion.button
              key={item.id}
              id={`mobile-nav-${item.id}`}
              type="button"
              onClick={() => setCurrentTab(item.id)}
              whileTap={{ scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 520, damping: 26 }}
              aria-current={isActive ? 'page' : undefined}
              className="relative flex flex-1 flex-col items-center justify-end h-full pb-1.5 min-h-[44px] cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded-xl"
            >
              {/* Lifted Spring Indicator & Icon Container */}
              <motion.div
                className="relative flex h-11 w-11 items-center justify-center"
                initial={false}
                animate={{
                  y: isActive ? -18 : 0,
                  scale: isActive ? 1.06 : 1,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 460,
                  damping: 26,
                  mass: 0.85,
                }}
              >
                {/* Sliding Spring Lift Capsule */}
                {isActive && hasActiveMatch && (
                  <motion.span
                    layoutId="mobile-spring-lift-capsule"
                    aria-hidden="true"
                    transition={{
                      type: 'spring',
                      stiffness: 420,
                      damping: 28,
                      mass: 0.9,
                    }}
                    className="absolute inset-0 rounded-2xl border-4 border-[#F1EDE7] dark:border-[#0B0C0F] bg-gradient-to-br from-orange-500 to-orange-600 shadow-[0_10px_22px_-6px_rgba(234,88,12,0.58),inset_0_1px_0_rgba(255,255,255,0.34)] -m-1"
                  />
                )}

                <Icon
                  className={`relative z-10 h-5 w-5 transition-colors duration-200 ${
                    isActive
                      ? 'text-white stroke-[2.2px]'
                      : 'text-slate-600 dark:text-zinc-300 stroke-[1.8px]'
                  }`}
                />

                {/* Live Cart Badge riding along with the icon */}
                <AnimatePresence>
                  {item.badgeCount && item.badgeCount > 0 ? (
                    <motion.span
                      key={item.badgeCount}
                      initial={{ scale: 0.4, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.4, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 520, damping: 22 }}
                      className={`absolute z-20 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white tabular-nums shadow-sm ${
                        isActive ? '-top-1.5 -right-1.5 ring-2 ring-[#EFF2F7] dark:ring-[#0B0C0F]' : 'top-0.5 right-0.5'
                      }`}
                    >
                      {item.badgeCount}
                    </motion.span>
                  ) : null}
                </AnimatePresence>
              </motion.div>

              {/* Label stays anchored neatly inside the dock */}
              <motion.span
                initial={false}
                animate={{
                  y: isActive ? -3 : 0,
                  opacity: isActive ? 1 : 0.92,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 420,
                  damping: 30,
                }}
                className={`text-[10.5px] sm:text-[11px] leading-none whitespace-nowrap transition-colors duration-200 -mt-1.5 ${
                  isActive
                    ? 'font-semibold text-orange-700 dark:text-orange-300'
                    : 'font-medium text-slate-600 dark:text-zinc-300'
                }`}
              >
                {item.label}
              </motion.span>
            </motion.button>
          );
        })}
      </nav>
    </div>
  );
};
