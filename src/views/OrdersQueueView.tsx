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
    <div id="orders-queue-view" className="space-y-5 pb-20 lg:pb-0">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900">
            Antrian Pesanan
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Pesanan mandiri dari QR katalog masuk otomatis ke antrian dapur dan kasir.
          </p>
        </div>

        {onOpenQRModal && (
          <button
            type="button"
            onClick={onOpenQRModal}
            className="inline-flex items-center justify-center gap-2 bg-slate-900 text-white hover:bg-slate-800 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <QrCode className="h-4 w-4" />
            <span>QR Katalog Pelanggan</span>
          </button>
        )}
      </div>

      {/* Stats Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl overflow-hidden divide-x divide-y lg:divide-y-0 divide-slate-200">
        {[
          {
            id: 'MENUNGGU',
            label: 'Menunggu',
            value: waitingCount,
            note: 'Perlu konfirmasi dapur',
            valueClass: 'text-amber-700',
            activeClass: 'bg-amber-50/70',
          },
          {
            id: 'DIPROSES',
            label: 'Diproses',
            value: inProgressCount,
            note: 'Sedang disiapkan',
            valueClass: 'text-indigo-700',
            activeClass: 'bg-indigo-50/60',
          },
          {
            id: 'SIAP',
            label: 'Siap diambil',
            value: readyCount,
            note: 'Siap diantar ke meja',
            valueClass: 'text-emerald-700',
            activeClass: 'bg-emerald-50/60',
          },
          {
            id: 'SELESAI',
            label: 'Selesai',
            value: completedCount,
            note: 'Riwayat hari ini',
            valueClass: 'text-slate-900',
            activeClass: 'bg-slate-50',
          },
        ].map((stat) => (
          <button
            key={stat.id}
            type="button"
            onClick={() => setActiveFilter(stat.id)}
            className={`p-4 text-left transition-colors cursor-pointer hover:bg-slate-50 ${
              activeFilter === stat.id ? stat.activeClass : 'bg-white'
            }`}
          >
            <p className="text-xs font-medium text-slate-500">{stat.label}</p>
            <p className={`text-2xl font-bold font-mono tabular-nums mt-1 ${stat.valueClass}`}>
              {stat.value}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">{stat.note}</p>
          </button>
        ))}
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari no. antrian, nama, meja..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/15"
          />
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg overflow-x-auto w-full sm:w-auto no-scrollbar">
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
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredOrders.map((order) => {
          const isWaiting = order.status === 'MENUNGGU';
          const isInProgress = order.status === 'DIPROSES';
          const isReady = order.status === 'SIAP';
          const isCompleted = order.status === 'SELESAI';

          const statusTextColor = isWaiting
            ? 'text-amber-700'
            : isInProgress
            ? 'text-indigo-700'
            : isReady
            ? 'text-emerald-700'
            : isCompleted
            ? 'text-slate-500'
            : 'text-rose-700';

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
              className={`rounded-xl border border-slate-200 flex flex-col justify-between overflow-hidden ${
                isCompleted ? 'bg-slate-50/70' : 'bg-white'
              }`}
            >
              {/* Card Header: Queue Number, Table, Status */}
              <div className="px-4 py-3.5 border-b border-slate-100 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 text-sm">
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      #{order.queueNumber}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="text-xs font-medium text-slate-600 truncate">
                      {order.tableOrRoom || 'Meja Umum'}
                    </span>
                  </div>

                  <span className={`text-xs font-semibold whitespace-nowrap shrink-0 ${statusTextColor}`}>
                    {statusLabel}
                  </span>
                </div>

                {/* Customer Meta */}
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex items-center gap-1.5 min-w-0 truncate">
                    <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="font-medium text-slate-700 truncate">{order.customerName}</span>
                    {order.customerPhone && (
                      <span className="text-slate-400 truncate">· {order.customerPhone}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 font-mono text-[11px] tabular-nums shrink-0">
                    <Clock className="h-3 w-3 text-slate-400" />
                    <span>{order.orderTime}</span>
                  </div>
                </div>
              </div>

              {/* Card Body: Item List */}
              <div className="px-4 py-3 flex-1 flex flex-col justify-between gap-3">
                <div className="divide-y divide-slate-100">
                  {order.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-2 py-2 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums shrink-0 mt-0.5">
                          {item.quantity}x
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-900">{item.productName}</p>
                          {item.notes && (
                            <p className="text-[11px] text-rose-700 mt-0.5">
                              Catatan: {item.notes}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="text-xs font-mono text-slate-600 tabular-nums shrink-0">
                        {formatCurrency(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Total & Payment Method */}
                <div className="pt-2.5 border-t border-slate-100 flex items-end justify-between gap-2">
                  <div>
                    <span className="text-[11px] text-slate-500">Metode bayar</span>
                    <p className="text-xs font-semibold text-slate-900">{order.paymentMethod}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-slate-500">Total</span>
                    <p className="text-sm font-bold font-mono tabular-nums text-slate-900">
                      {formatCurrency(order.total)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Card Actions */}
              <div className="px-3 py-2.5 bg-slate-50/70 border-t border-slate-100 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedOrderForReceipt(order)}
                  className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  title="Lihat & Cetak Struk Antrian Thermal"
                >
                  <Receipt className="h-3.5 w-3.5 text-slate-500" />
                  <span>Struk</span>
                </button>

                {isWaiting && (
                  <>
                    <button
                      type="button"
                      onClick={() => updateCustomerOrderStatus(order.id, 'DIPROSES')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 bg-indigo-700 hover:bg-indigo-800 text-white py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ChefHat className="h-3.5 w-3.5" />
                      <span>Proses</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => transferOrderToPOSCart(order)}
                      className="inline-flex items-center justify-center gap-1 bg-white border border-emerald-200 hover:bg-emerald-50 text-emerald-700 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
                      className="flex-1 inline-flex items-center justify-center gap-1.5 bg-indigo-700 hover:bg-indigo-800 text-white py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Bell className="h-3.5 w-3.5" />
                      <span>Siap saji</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => transferOrderToPOSCart(order)}
                      className="inline-flex items-center justify-center gap-1 bg-white border border-emerald-200 hover:bg-emerald-50 text-emerald-700 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
                    className="flex-1 inline-flex items-center justify-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Selesai & Lunas</span>
                  </button>
                )}

                {isCompleted && (
                  <div className="flex-1 flex items-center justify-between text-xs pl-1">
                    <span className="text-emerald-700 font-medium inline-flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" /> Selesai
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteCustomerOrder(order.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 rounded-md hover:bg-rose-50 transition-colors cursor-pointer"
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
        <div className="bg-white rounded-xl p-10 text-center border border-dashed border-slate-300 space-y-2.5">
          <div className="h-10 w-10 bg-slate-100 text-slate-500 rounded-lg flex items-center justify-center mx-auto">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900">Tidak ada antrian pesanan</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Pesanan yang dikirim pelanggan lewat QR katalog akan langsung muncul di halaman ini.
          </p>
          {onOpenQRModal && (
            <button
              type="button"
              onClick={onOpenQRModal}
              className="mt-1 inline-flex items-center gap-2 bg-slate-900 text-white px-3.5 py-2 rounded-lg text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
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
