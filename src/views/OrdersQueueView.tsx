import React, { useState } from 'react';
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  ShoppingBag,
  ArrowRight,
  Printer,
  QrCode,
  Search,
  Filter,
  Check,
  X,
  Play,
  RotateCcw,
  UtensilsCrossed,
  User,
  Phone,
  Banknote,
  CreditCard,
  ChefHat,
  Bell,
  Trash2,
  ExternalLink,
  Sparkles,
  Receipt,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EmptyQueueIllustration } from '../components/brand/AnimatedIllustrations';
import { MagneticButton } from '../components/ui/MagneticButton';
import { CustomerOrder, CustomerOrderStatus } from '../types';
import { QueueOrderReceiptModal } from '../components/modals/QueueOrderReceiptModal';

interface OrdersQueueViewProps {
  onOpenQRModal?: () => void;
}

export const OrdersQueueView: React.FC<OrdersQueueViewProps> = ({ onOpenQRModal }) => {
  const {
    customerOrders,
    updateCustomerOrderStatus,
    deleteCustomerOrder,
    transferOrderToPOSCart,
    formatCurrency,
    showToast,
    storeProfile,
  } = useApp();

  const [activeFilter, setActiveFilter] = useState<string>('SEMUA_AKTIF');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedOrderForReceipt, setSelectedOrderForReceipt] = useState<CustomerOrder | null>(null);

  // Filtered orders list
  const filteredOrders = customerOrders.filter((order) => {
    const matchesSearch =
      order.queueNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (order.tableOrRoom && order.tableOrRoom.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (activeFilter === 'SEMUA_AKTIF') {
      return order.status === 'MENUNGGU' || order.status === 'DIPROSES' || order.status === 'SIAP';
    }
    if (activeFilter === 'ALL') return true;
    return order.status === activeFilter;
  });

  // Statistics counters
  const waitingCount = customerOrders.filter((o) => o.status === 'MENUNGGU').length;
  const inProgressCount = customerOrders.filter((o) => o.status === 'DIPROSES').length;
  const readyCount = customerOrders.filter((o) => o.status === 'SIAP').length;
  const completedCount = customerOrders.filter((o) => o.status === 'SELESAI').length;

  const handlePrintKitchenTicket = (order: CustomerOrder) => {
    setSelectedOrderForReceipt(order);
  };

  return (
    <div id="orders-queue-view" className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Antrian Pesanan
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 mt-0.5">
            Pesanan mandiri dari QR katalog masuk otomatis ke antrian dapur dan kasir.
          </p>
        </div>

        {onOpenQRModal && (
          <MagneticButton
            type="button"
            onClick={onOpenQRModal}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-slate-900 dark:bg-orange-500 text-white hover:bg-orange-600 dark:hover:bg-orange-400 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <QrCode className="h-4 w-4" />
            <span>QR Katalog Pelanggan</span>
          </MagneticButton>
        )}
      </div>

      {/* Stats Summary Strip (Unified White Light / Matte Carbon Dark) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-px matte-card rounded-2xl overflow-hidden bg-slate-200/70 dark:bg-white/10">
        {[
          {
            id: 'MENUNGGU',
            label: 'Menunggu',
            value: waitingCount,
            note: 'Perlu konfirmasi dapur',
            valueClass: 'text-amber-600 dark:text-amber-300',
            activeClass: 'bg-slate-50 dark:bg-[#22242C]',
          },
          {
            id: 'DIPROSES',
            label: 'Diproses',
            value: inProgressCount,
            note: 'Sedang disiapkan',
            valueClass: 'text-orange-600 dark:text-orange-300',
            activeClass: 'bg-slate-50 dark:bg-[#22242C]',
          },
          {
            id: 'SIAP',
            label: 'Siap diambil',
            value: readyCount,
            note: 'Siap diantar ke meja',
            valueClass: 'text-emerald-700 dark:text-emerald-300',
            activeClass: 'bg-slate-50 dark:bg-[#22242C]',
          },
          {
            id: 'SELESAI',
            label: 'Selesai',
            value: completedCount,
            note: 'Riwayat hari ini',
            valueClass: 'text-slate-900 dark:text-white',
            activeClass: 'bg-slate-50 dark:bg-[#22242C]',
          },
        ].map((stat) => (
          <button
            key={stat.id}
            type="button"
            onClick={() => setActiveFilter(stat.id)}
            className={`min-w-0 p-3.5 sm:p-5 text-left transition-colors duration-200 cursor-pointer hover:bg-slate-50 dark:hover:bg-[#1E2028] ${
              activeFilter === stat.id ? stat.activeClass : 'bg-white dark:bg-[#16171C]'
            }`}
          >
            <p className="text-xs font-medium text-slate-500 dark:text-zinc-300 truncate">{stat.label}</p>
            <p className={`text-xl sm:text-2xl font-semibold font-mono tabular-nums mt-1 ${stat.valueClass}`}>
              {stat.value}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-400 dark:text-zinc-400 mt-0.5 truncate">{stat.note}</p>
          </button>
        ))}
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari no. antrian, nama, meja..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-white/[0.06] border border-slate-200 dark:border-white/[0.14] text-xs font-medium text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15"
          />
        </div>

        <div className="flex items-center gap-1 bg-slate-100 dark:bg-white/[0.08] border border-transparent dark:border-white/[0.08] p-1 rounded-lg overflow-x-auto w-full sm:w-auto no-scrollbar">
          {[
            { id: 'SEMUA_AKTIF', label: 'Aktif' },
            { id: 'MENUNGGU', label: 'Menunggu' },
            { id: 'DIPROSES', label: 'Diproses' },
            { id: 'SIAP', label: 'Siap' },
            { id: 'SELESAI', label: 'Selesai' },
            { id: 'ALL', label: 'Semua' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeFilter === tab.id
                  ? 'bg-white dark:bg-[#1B1E25] text-slate-900 dark:text-white font-semibold shadow-2xs'
                  : 'text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredOrders.map((order) => {
          const isWaiting = order.status === 'MENUNGGU';
          const isInProgress = order.status === 'DIPROSES';
          const isReady = order.status === 'SIAP';
          const isCompleted = order.status === 'SELESAI';

          const statusTextColor = isWaiting
            ? 'text-amber-700 dark:text-amber-300'
            : isInProgress
            ? 'text-orange-700 dark:text-orange-300'
            : isReady
            ? 'text-emerald-700 dark:text-emerald-300'
            : isCompleted
            ? 'text-slate-600 dark:text-zinc-300'
            : 'text-rose-700 dark:text-rose-300';

          const statusLabel = isWaiting
            ? 'Menunggu'
            : isInProgress
            ? 'Diproses'
            : isReady
            ? 'Siap saji'
            : isCompleted
            ? 'Selesai'
            : order.status;

          return (
            <div
              key={order.id}
              className={`rounded-2xl matte-surface flex flex-col justify-between overflow-hidden hover:-translate-y-0.5 ${
                isCompleted ? 'opacity-90' : ''
              }`}
            >
              {/* Card Header: Queue Number, Table, Status */}
              <div className="px-4 py-3.5 border-b border-slate-100 dark:border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 text-sm">
                    <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                      #{order.queueNumber}
                    </span>
                    <span className="text-slate-300 dark:text-zinc-600">·</span>
                    <span className="text-xs font-medium text-slate-600 dark:text-zinc-300 truncate">
                      {order.tableOrRoom || 'Meja Umum'}
                    </span>
                  </div>

                  <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${statusTextColor}`}>
                    {statusLabel}
                  </span>
                </div>

                {/* Customer Meta */}
                <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-zinc-300">
                  <div className="flex items-center gap-1.5 min-w-0 truncate">
                    <User className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-400 shrink-0" />
                    <span className="font-medium text-slate-800 dark:text-slate-100 truncate">{order.customerName}</span>
                    {order.customerPhone && (
                      <span className="text-slate-500 dark:text-zinc-400 truncate">· {order.customerPhone}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 font-mono text-[11px] tabular-nums shrink-0 text-slate-500 dark:text-zinc-300">
                    <Clock className="h-3 w-3 text-slate-400 dark:text-zinc-400" />
                    <span>{order.orderTime}</span>
                  </div>
                </div>
              </div>

              {/* Card Body: Item List */}
              <div className="px-4 py-3 flex-1 flex flex-col justify-between gap-3">
                <div className="divide-y divide-slate-100 dark:divide-white/[0.08]">
                  {order.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-2 py-2 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <span className="font-mono text-xs font-semibold text-slate-600 dark:text-zinc-300 tabular-nums shrink-0 mt-0.5">
                          {item.quantity}x
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-900 dark:text-slate-50">{item.productName}</p>
                          {item.notes && (
                            <p className="text-[11px] text-rose-700 dark:text-rose-300 mt-0.5">
                              Catatan: {item.notes}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="text-xs font-mono text-slate-700 dark:text-zinc-200 tabular-nums shrink-0">
                        {formatCurrency(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Total & Payment Method */}
                <div className="pt-2.5 border-t border-slate-100 dark:border-white/[0.08] flex items-end justify-between gap-2">
                  <div>
                    <span className="text-[11px] text-slate-500 dark:text-zinc-300">Metode bayar</span>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-50">{order.paymentMethod}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-slate-500 dark:text-zinc-300">Total</span>
                    <p className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(order.total)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Card Actions */}
              <div className="px-3 py-2.5 bg-slate-50/70 dark:bg-white/[0.04] border-t border-slate-100 dark:border-white/[0.08] flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedOrderForReceipt(order)}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-white/[0.08] border border-slate-200 dark:border-white/[0.14] hover:bg-slate-100 dark:hover:bg-white/[0.14] text-slate-700 dark:text-slate-100 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  title="Lihat & Cetak Struk Antrian Thermal"
                >
                  <Receipt className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-300" />
                  <span>Struk</span>
                </button>

                {isWaiting && (
                  <>
                    <button
                      type="button"
                      onClick={() => updateCustomerOrderStatus(order.id, 'DIPROSES')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-orange-600 dark:bg-orange-500 dark:hover:bg-orange-400 text-white py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ChefHat className="h-3.5 w-3.5" />
                      <span>Proses</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => transferOrderToPOSCart(order)}
                      className="inline-flex items-center justify-center gap-1 bg-white dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/35 hover:bg-emerald-50 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      title="Muat ke Kasir POS & Bayar"
                    >
                      <Banknote className="h-3.5 w-3.5" />
                      <span>Bayar</span>
                    </button>
                  </>
                )}

                {isInProgress && (
                  <>
                    <button
                      type="button"
                      onClick={() => updateCustomerOrderStatus(order.id, 'SIAP')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-orange-600 dark:bg-orange-500 dark:hover:bg-orange-400 text-white py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Bell className="h-3.5 w-3.5" />
                      <span>Siap saji</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => transferOrderToPOSCart(order)}
                      className="inline-flex items-center justify-center gap-1 bg-white dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-400/35 hover:bg-emerald-50 dark:hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      title="Muat ke Kasir POS & Bayar"
                    >
                      <Banknote className="h-3.5 w-3.5" />
                      <span>Bayar</span>
                    </button>
                  </>
                )}

                {isReady && (
                  <button
                    type="button"
                    onClick={() => updateCustomerOrderStatus(order.id, 'SELESAI', true)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Selesai & Lunas</span>
                  </button>
                )}

                {isCompleted && (
                  <div className="flex-1 flex items-center justify-between text-xs pl-1">
                    <span className="text-emerald-700 dark:text-emerald-300 font-medium inline-flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" /> Selesai
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteCustomerOrder(order.id)}
                      className="text-slate-400 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-300 p-1 rounded-md hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
                      title="Hapus dari antrian riwayat"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredOrders.length === 0 && (
        <div className="matte-surface rounded-2xl p-10 text-center border border-dashed border-slate-300 dark:border-white/[0.16] space-y-2.5">
          <div className="flex items-center justify-center mx-auto">
            <EmptyQueueIllustration className="h-24 w-24" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-50">Tidak ada antrian pesanan</h3>
          <p className="text-xs text-slate-500 dark:text-zinc-300 max-w-sm mx-auto">
            Pesanan yang dikirim pelanggan lewat QR katalog akan langsung muncul di halaman ini.
          </p>
          {onOpenQRModal && (
            <button
              type="button"
              onClick={onOpenQRModal}
              className="mt-1 inline-flex items-center gap-2 bg-slate-900 dark:bg-orange-500 text-white px-3.5 py-2 rounded-lg text-xs font-semibold hover:bg-orange-600 dark:hover:bg-orange-400 transition-colors cursor-pointer"
            >
              <QrCode className="h-4 w-4" />
              <span>Buka QR Katalog</span>
            </button>
          )}
        </div>
      )}

      {/* RETAIL THERMAL QUEUE RECEIPT MODAL */}
      <QueueOrderReceiptModal
        order={selectedOrderForReceipt}
        storeProfile={storeProfile}
        isOpen={!!selectedOrderForReceipt}
        onClose={() => setSelectedOrderForReceipt(null)}
        onShowToast={showToast}
      />
    </div>
  );
};
