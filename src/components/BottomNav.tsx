import React from 'react';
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

  return (
    <nav
      id="mobile-bottom-nav"
      className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-center justify-around border-t border-slate-200 bg-white px-2 lg:hidden"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = currentTab === item.id;
        return (
          <button
            key={item.id}
            id={`mobile-nav-${item.id}`}
            onClick={() => setCurrentTab(item.id)}
            className={`relative flex flex-1 flex-col items-center justify-center py-1.5 min-h-[44px] transition-colors cursor-pointer ${
              isActive ? 'text-indigo-700' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-8 rounded-full bg-indigo-700"
              />
            )}
            <div className="relative">
              <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.25px]' : 'stroke-[1.75px]'}`} />
              {item.badgeCount && item.badgeCount > 0 ? (
                <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white tabular-nums">
                  {item.badgeCount}
                </span>
              ) : null}
            </div>
            <span className={`text-[11px] mt-0.5 whitespace-nowrap ${isActive ? 'font-semibold' : 'font-medium'}`}>
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
