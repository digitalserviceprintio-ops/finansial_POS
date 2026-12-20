import React, { useState, useEffect } from 'react';
import {
  Search,
  Plus,
  Minus,
  ShoppingBag,
  ArrowLeft,
  UtensilsCrossed,
  Send,
  AlertCircle,
  CreditCard,
  Banknote,
  Receipt,
  X,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useApp } from '../context/AppContext';
import { Product, CustomerOrder, CustomerOrderItem } from '../types';
import { QueueOrderReceiptModal } from '../components/modals/QueueOrderReceiptModal';

interface CustomerCatalogViewProps {
  onBackToApp?: () => void;
}

export const CustomerCatalogView: React.FC<CustomerCatalogViewProps> = ({ onBackToApp }) => {
  const {
    products,
    categories,
    storeProfile,
    formatCurrency,
    addCustomerOrder,
    customerOrders,
    showToast,
  } = useApp();

  const [tableNumber, setTableNumber] = useState<string>('01');
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [orderType, setOrderType] = useState<'DINE_IN' | 'TAKEAWAY'>('DINE_IN');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<
    'Bayar di Kasir (Tunai)' | 'Transfer Bank' | 'Kartu Debit'
  >('Bayar di Kasir (Tunai)');

  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [customerCart, setCustomerCart] = useState<CustomerOrderItem[]>([]);
  const [isTrayOpen, setIsTrayOpen] = useState<boolean>(false);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState<boolean>(false);
  const [activeQueueTicket, setActiveQueueTicket] = useState<CustomerOrder | null>(null);
  const [isThermalReceiptModalOpen, setIsThermalReceiptModalOpen] = useState<boolean>(false);
  const [copiedBank, setCopiedBank] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const mejaParam = urlParams.get('meja');
      if (mejaParam) {
        setTableNumber(mejaParam);
      }
    }
  }, []);

  const categoryNames = ['Semua', ...categories.map((c) => c.name)];
  const filteredProducts = products.filter((p) => {
    const matchesCategory =
      selectedCategory === 'Semua' || p.category.toLowerCase() === selectedCategory.toLowerCase();
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const addToCustomerCart = (product: Product) => {
    if (product.stock <= 0 || !product.isAvailable) {
      showToast(`Stok ${product.name} sedang habis.`, 'warning');
      return;
    }

    setCustomerCart((prev) => {
      const existing = prev.find((item) => item.productId === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          showToast(`Jumlah pesanan mencapai batas stok (${product.stock}).`, 'warning');
          return prev;
        }
        return prev.map((item) =>
          item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          productName: product.name,
          price: product.sellingPrice,
          quantity: 1,
          image: product.image,
          notes: '',
        },
      ];
    });
    showToast(`${product.name} masuk ke pesanan.`, 'success');
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCustomerCart((prev) => {
      return prev
        .map((item) => {
          if (item.productId === productId) {
            const newQty = item.quantity + delta;
            const prod = products.find((p) => p.id === productId);
            if (prod && newQty > prod.stock) {
              showToast(`Stok tersedia tinggal ${prod.stock}.`, 'warning');
              return item;
            }
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CustomerOrderItem[];
    });
  };

  const updateItemNotes = (productId: string, notes: string) => {
    setCustomerCart((prev) =>
      prev.map((item) => (item.productId === productId ? { ...item, notes } : item))
    );
  };

  const totalItemsCount = customerCart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = customerCart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const effectiveTaxRate = Number.isFinite(storeProfile.taxRate) ? storeProfile.taxRate : 0;
  const tax = Math.round(subtotal * effectiveTaxRate);
  const total = subtotal + tax;

  const handleSubmitOrder = () => {
    if (!customerName.trim()) {
      showToast('Isi nama pemesan dulu sebelum mengirim pesanan.', 'warning');
      return;
    }
    if (customerCart.length === 0) {
      showToast('Daftar pesanan masih kosong.', 'warning');
      return;
    }

    const tableOrRoomLabel =
      orderType === 'DINE_IN' ? `Meja ${tableNumber.trim() || 'Umum'}` : 'Bawa pulang';

    const newOrder = addCustomerOrder({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim() || undefined,
      tableOrRoom: tableOrRoomLabel,
      items: customerCart,
      subtotal,
      tax,
      total,
      paymentMethod: selectedPaymentMethod,
      isPaid: false,
      source: 'QR_CATALOG',
    });

    setActiveQueueTicket(newOrder);
    setCustomerCart([]);
    setIsCheckoutModalOpen(false);
    setIsTrayOpen(false);
    setIsThermalReceiptModalOpen(true);

    try {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
      });
    } catch {
      // non-critical
    }

    showToast(`Pesanan #${newOrder.queueNumber} terkirim ke kasir.`, 'success');
  };

  const handleCopyBank = (accNo: string) => {
    navigator.clipboard.writeText(accNo.replace(/\D/g, ''));
    setCopiedBank(accNo);
    showToast(`Nomor rekening ${accNo} disalin.`, 'info');
    setTimeout(() => setCopiedBank(null), 2000);
  };

  const liveTicket = activeQueueTicket
    ? customerOrders.find((o) => o.id === activeQueueTicket.id) || activeQueueTicket
    : null;

  const getTicketStatusLabel = (status: CustomerOrder['status']) => {
    switch (status) {
      case 'MENUNGGU':
        return 'Menunggu konfirmasi';
      case 'DIPROSES':
        return 'Sedang disiapkan';
      case 'SIAP':
        return 'Siap diambil';
      case 'SELESAI':
        return 'Selesai';
      case 'DIBATALKAN':
        return 'Dibatalkan';
    }
  };

  const getTicketStatusClass = (status: CustomerOrder['status']) => {
    switch (status) {
      case 'MENUNGGU':
        return 'text-amber-700';
      case 'DIPROSES':
        return 'text-indigo-700';
      case 'SIAP':
        return 'text-emerald-700';
      case 'SELESAI':
        return 'text-slate-600';
      case 'DIBATALKAN':
        return 'text-red-700';
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900 pb-28">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-9 w-9 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <UtensilsCrossed className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-bold text-slate-900 truncate">{storeProfile.name}</h1>
              <p className="text-[11px] text-slate-500 truncate">
                {storeProfile.branch || 'Pemesanan mandiri'} ·{' '}
                <span className="font-medium text-slate-700">
                  {orderType === 'DINE_IN' ? `Meja ${tableNumber}` : 'Bawa pulang'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onBackToApp && (
              <button
                type="button"
                onClick={onBackToApp}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Kembali ke kasir"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Kasir</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsTrayOpen(true)}
              className="inline-flex items-center gap-1.5 bg-indigo-700 hover:bg-indigo-800 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Pesanan ({totalItemsCount})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Store Intro Banner */}
      <div className="max-w-4xl mx-auto px-4 pt-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-[11px] font-medium text-slate-500">Katalog menu</p>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            {storeProfile.catalogHeadline || 'Pesan menu langsung dari meja'}
          </h2>
          <p className="text-xs text-slate-600 max-w-xl">
            {storeProfile.catalogAnnouncement ||
              'Pilih menu yang Anda mau, kirim pesanan, lalu tunggu nomor antrian dipanggil.'}
          </p>
        </div>
      </div>

      {/* Active Ticket */}
      {liveTicket && (
        <div className="max-w-4xl mx-auto px-4 pt-4">
          <div className="bg-white rounded-xl p-5 border border-indigo-200 space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <p className="text-[11px] font-medium text-slate-500">Nomor antrian Anda</p>
                <div className="flex items-baseline gap-2.5 mt-0.5 flex-wrap">
                  <span className="text-2xl font-bold text-slate-900 tabular-nums">
                    #{liveTicket.queueNumber}
                  </span>
                  <span className={`text-xs font-semibold ${getTicketStatusClass(liveTicket.status)}`}>
                    {getTicketStatusLabel(liveTicket.status)}
                  </span>
                </div>
              </div>

              <div className="text-right text-xs tabular-nums">
                <p className="font-semibold text-slate-900">{liveTicket.orderTime}</p>
                <p className="text-[11px] text-slate-500">{liveTicket.tableOrRoom}</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
              <div
                className={`py-1.5 px-2 rounded-md font-medium ${
                  ['MENUNGGU', 'DIPROSES', 'SIAP', 'SELESAI'].includes(liveTicket.status)
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'bg-slate-100 text-slate-400'
                }`}
              >
                1. Diterima
              </div>
              <div
                className={`py-1.5 px-2 rounded-md font-medium ${
                  ['DIPROSES', 'SIAP', 'SELESAI'].includes(liveTicket.status)
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'bg-slate-100 text-slate-400'
                }`}
              >
                2. Diproses
              </div>
              <div
                className={`py-1.5 px-2 rounded-md font-medium ${
                  ['SIAP', 'SELESAI'].includes(liveTicket.status)
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-slate-100 text-slate-400'
                }`}
              >
                3. Siap
              </div>
            </div>

            <div className="text-xs space-y-2 pt-2 border-t border-slate-100">
              <div className="flex justify-between font-medium text-slate-700 tabular-nums">
                <span>
                  {liveTicket.items.length} menu · {liveTicket.customerName}
                </span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(liveTicket.total)}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 truncate">
                {liveTicket.items.map((i) => `${i.quantity}x ${i.productName}`).join(', ')}
              </p>

              <button
                type="button"
                onClick={() => setIsThermalReceiptModalOpen(true)}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-medium transition-colors cursor-pointer"
              >
                <Receipt className="h-3.5 w-3.5 text-slate-500" />
                <span>Lihat / cetak struk antrian</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Menu Grid */}
      <main className="max-w-4xl mx-auto px-4 pt-4 space-y-4">
        <div className="bg-white rounded-xl p-4 border border-slate-200 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari menu..."
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {categoryNames.map((catName) => (
              <button
                key={catName}
                type="button"
                onClick={() => setSelectedCategory(catName)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === catName
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                {catName}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          {filteredProducts.map((product) => {
            const inCartItem = customerCart.find((c) => c.productId === product.id);
            const isOutOfStock = product.stock <= 0 || !product.isAvailable;

            return (
              <div
                key={product.id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col justify-between"
              >
                <div className="relative aspect-4/3 bg-slate-100 overflow-hidden">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  {isOutOfStock && (
                    <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center">
                      <span className="bg-white text-slate-900 text-[11px] font-semibold px-2.5 py-1 rounded-md">
                        Habis
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between space-y-2.5">
                  <div className="space-y-0.5">
                    <p className="text-[10px] text-slate-500">
                      {product.category}
                      {!isOutOfStock ? ` · Stok ${product.stock}` : ''}
                    </p>
                    <h3 className="text-xs sm:text-sm font-semibold text-slate-900 line-clamp-1">
                      {product.name}
                    </h3>
                    <p className="text-xs sm:text-sm font-bold text-slate-900 tabular-nums pt-0.5">
                      {formatCurrency(product.sellingPrice)}
                    </p>
                  </div>

                  <div>
                    {inCartItem ? (
                      <div className="flex items-center justify-between bg-slate-100 p-1 rounded-lg">
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, -1)}
                          className="h-7 w-7 rounded-md bg-white text-slate-700 border border-slate-200 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="text-xs font-semibold text-slate-900 tabular-nums px-2">
                          {inCartItem.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, 1)}
                          disabled={inCartItem.quantity >= product.stock}
                          className="h-7 w-7 rounded-md bg-indigo-700 text-white flex items-center justify-center hover:bg-indigo-800 disabled:opacity-50 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => addToCustomerCart(product)}
                        disabled={isOutOfStock}
                        className="w-full inline-flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-semibold bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed text-white transition-colors cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Tambah</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {filteredProducts.length === 0 && (
          <div className="bg-white rounded-xl p-10 text-center border border-slate-200 space-y-1.5">
            <AlertCircle className="h-7 w-7 text-slate-300 mx-auto" />
            <h4 className="text-sm font-semibold text-slate-800">Menu tidak ditemukan</h4>
            <p className="text-xs text-slate-500">Coba kata kunci lain atau pilih kategori Semua.</p>
          </div>
        )}
      </main>

      {/* Bottom Order Bar */}
      {totalItemsCount > 0 && (
        <div className="fixed bottom-3 inset-x-3 max-w-xl mx-auto z-40">
          <div className="bg-slate-900 text-white p-3 rounded-xl flex items-center justify-between gap-3 border border-slate-800">
            <div className="pl-1 tabular-nums">
              <span className="text-[11px] text-slate-400 block">{totalItemsCount} menu dipilih</span>
              <p className="text-sm sm:text-base font-bold text-white">{formatCurrency(total)}</p>
            </div>

            <button
              type="button"
              onClick={() => setIsTrayOpen(true)}
              className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Lihat Pesanan</span>
              <ShoppingBag className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Order Drawer */}
      {isTrayOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50">
          <div className="w-full max-w-md bg-white h-full flex flex-col justify-between border-l border-slate-200">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Pesanan Anda</h3>
                <p className="text-[11px] text-slate-500 tabular-nums">{totalItemsCount} item</p>
              </div>
              <button
                type="button"
                onClick={() => setIsTrayOpen(false)}
                className="p-1.5 rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 divide-y divide-slate-100">
              {customerCart.length === 0 ? (
                <div className="text-center py-16 space-y-1.5 text-slate-500">
                  <ShoppingBag className="h-8 w-8 mx-auto text-slate-300" />
                  <p className="text-sm font-semibold text-slate-700">Belum ada menu dipilih</p>
                  <p className="text-xs">Silakan tambah menu dari katalog.</p>
                </div>
              ) : (
                customerCart.map((item) => (
                  <div key={item.productId} className="py-3.5 space-y-2.5 first:pt-0">
                    <div className="flex items-center gap-3">
                      <img
                        src={item.image}
                        alt={item.productName}
                        className="h-11 w-11 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-semibold text-slate-900 truncate">
                          {item.productName}
                        </h4>
                        <p className="text-xs text-slate-600 tabular-nums mt-0.5">
                          {formatCurrency(item.price)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg shrink-0">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, -1)}
                          className="h-6 w-6 rounded-md bg-white border border-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="text-xs font-semibold tabular-nums px-1">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, 1)}
                          className="h-6 w-6 rounded-md bg-indigo-700 text-white flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <input
                      type="text"
                      value={item.notes || ''}
                      onChange={(e) => updateItemNotes(item.productId, e.target.value)}
                      placeholder="Catatan menu (misalnya: tanpa es, sedikit gula)"
                      className="w-full text-[11px] bg-slate-50 px-3 py-1.5 rounded-md border border-slate-200 focus:border-indigo-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                ))
              )}
            </div>

            {customerCart.length > 0 && (
              <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-3">
                <div className="space-y-1.5 text-xs text-slate-600 tabular-nums">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-medium text-slate-900">{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Pajak ({Math.round(effectiveTaxRate * 100)}%)</span>
                    <span className="font-medium text-slate-900">{formatCurrency(tax)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
                    <span>Total</span>
                    <span>{formatCurrency(total)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setIsTrayOpen(false);
                    setIsCheckoutModalOpen(true);
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 bg-indigo-700 hover:bg-indigo-800 text-white py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  <span>Lanjut Kirim Pesanan</span>
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {isCheckoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Konfirmasi pesanan</h3>
                <p className="text-xs text-slate-500">Nomor antrian dibuat setelah pesanan dikirim.</p>
              </div>
              <button
                type="button"
                onClick={() => setIsCheckoutModalOpen(false)}
                className="p-1.5 rounded-md text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Nama pemesan <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Contoh: Doni, Rian"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Jenis pesanan</label>
                  <select
                    value={orderType}
                    onChange={(e) => setOrderType(e.target.value as 'DINE_IN' | 'TAKEAWAY')}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-900 focus:border-indigo-600 focus:outline-none"
                  >
                    <option value="DINE_IN">Makan di tempat</option>
                    <option value="TAKEAWAY">Bawa pulang</option>
                  </select>
                </div>

                {orderType === 'DINE_IN' ? (
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Nomor meja</label>
                    <input
                      type="text"
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      placeholder="01, 02"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 tabular-nums focus:border-indigo-600 focus:outline-none"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">No. WhatsApp</label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 tabular-nums focus:border-indigo-600 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1.5">Pembayaran</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedPaymentMethod('Bayar di Kasir (Tunai)')}
                    className={`flex items-center gap-2 p-2.5 rounded-lg border text-left cursor-pointer transition-colors ${
                      selectedPaymentMethod === 'Bayar di Kasir (Tunai)'
                        ? 'border-indigo-600 bg-indigo-50/50 text-indigo-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Banknote className="h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-semibold">Bayar di kasir</p>
                      <p className="text-[10px] text-slate-500">Tunai saat dipanggil</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedPaymentMethod('Transfer Bank')}
                    className={`flex items-center gap-2 p-2.5 rounded-lg border text-left cursor-pointer transition-colors ${
                      selectedPaymentMethod === 'Transfer Bank'
                        ? 'border-indigo-600 bg-indigo-50/50 text-indigo-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <CreditCard className="h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-semibold">Transfer bank</p>
                      <p className="text-[10px] text-slate-500">Rekening toko</p>
                    </div>
                  </button>
                </div>
              </div>

              {selectedPaymentMethod === 'Transfer Bank' && (
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-2">
                  <span className="text-[11px] font-semibold text-slate-700 block">
                    Rekening tujuan transfer
                  </span>
                  {(storeProfile.bankAccounts && storeProfile.bankAccounts.length > 0
                    ? storeProfile.bankAccounts
                    : [
                        {
                          bankName: 'BCA',
                          accountNumber: '8830-1928-33',
                          accountHolder: 'BUDI SANTOSO / TOKO 2R',
                          isDefault: true,
                        },
                        {
                          bankName: 'BRI',
                          accountNumber: '0206-01-002849-50-8',
                          accountHolder: 'TOKO 2R MAJU BERSAMA',
                          isDefault: false,
                        },
                      ]
                  ).map((bank, idx) => (
                    <div
                      key={idx}
                      className="bg-white p-2.5 rounded-md border border-slate-200 flex items-center justify-between gap-2"
                    >
                      <div>
                        <p className="text-slate-900">
                          <strong>{bank.bankName}</strong>{' '}
                          <span className="font-mono tabular-nums">{bank.accountNumber}</span>
                          {bank.isDefault && (
                            <span className="text-[10px] text-slate-500"> · Utama</span>
                          )}
                        </p>
                        <p className="text-[10px] text-slate-500">a.n. {bank.accountHolder}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyBank(bank.accountNumber)}
                        className="text-[11px] font-medium px-2.5 py-1 bg-slate-100 text-slate-700 rounded-md hover:bg-slate-200 cursor-pointer shrink-0"
                      >
                        {copiedBank === bank.accountNumber ? 'Disalin' : 'Salin'}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 flex items-center justify-between tabular-nums">
                <div>
                  <span className="text-[11px] text-slate-500 block">Total tagihan</span>
                  <p className="text-lg font-bold text-slate-900">{formatCurrency(total)}</p>
                </div>
                <span className="text-xs text-slate-500">{totalItemsCount} menu</span>
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsCheckoutModalOpen(false)}
                className="flex-1 py-2.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSubmitOrder}
                className="flex-2 py-2.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Kirim Pesanan
              </button>
            </div>
          </div>
        </div>
      )}

      <QueueOrderReceiptModal
        order={liveTicket}
        storeProfile={storeProfile}
        isOpen={isThermalReceiptModalOpen}
        onClose={() => setIsThermalReceiptModalOpen(false)}
        onShowToast={showToast}
      />
    </div>
  );
};
