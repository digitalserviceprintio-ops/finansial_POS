import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  QrCode,
  Banknote,
  User,
  ShoppingBag,
  ArrowRight,
  Sparkles,
  AlertCircle,
  Tag,
  CreditCard,
  ScanLine,
  Receipt,
  Keyboard,
  Zap,
  ChefHat,
  Building2,
  Smartphone,
  ExternalLink,
  Mic,
  MicOff,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EmptyCartIllustration } from '../components/brand/AnimatedIllustrations';
import { MagneticButton } from '../components/ui/MagneticButton';
import { ProductCategory, Product, PaymentMethod } from '../types';
import { BarcodeScannerModal } from '../components/modals/BarcodeScannerModal';

export const POSView: React.FC = () => {
  const {
    products,
    categories: appCategories,
    cart,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    selectedCustomer,
    setSelectedCustomer,
    customers,
    setCurrentTab,
    setIsPaymentModalOpen,
    setPendingPaymentMethod,
    storeProfile,
    formatCurrency,
    showToast,
    customerOrders,
    setIsCatalogQRModalOpen,
  } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [posSearchQuery, setPosSearchQuery] = useState('');
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [isBarcodeScannerOpen, setIsBarcodeScannerOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(true);
  const [voiceTranscript, setVoiceTranscript] = useState('');

  const recognitionRef = useRef<any>(null);

  // Check Web Speech API support
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceSupported(false);
    }
  }, []);

  const startVoiceSearch = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      showToast('Browser Anda belum mendukung input suara. Gunakan Chrome atau Edge.', 'warning');
      return;
    }

    if (isListening) {
      // Stop listening
      try {
        recognitionRef.current?.stop();
      } catch (e) {
        // ignore
      }
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'id-ID'; // Bahasa Indonesia
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
        setVoiceTranscript('');
        showToast('Mendengarkan suara. Sebutkan nama produk.', 'info');
      };

      recognition.onresult = (event: any) => {
        const current = event.resultIndex;
        const transcript = event.results[current][0].transcript;
        setVoiceTranscript(transcript);
        setPosSearchQuery(transcript);

        if (event.results[current].isFinal) {
          setIsListening(false);
          // Try to auto-match product if exact match or clear match
          const cleanVoice = transcript.trim().toLowerCase();
          const matched = products.find(
            (p) =>
              p.name.toLowerCase().includes(cleanVoice) ||
              cleanVoice.includes(p.name.toLowerCase()) ||
              p.sku.toLowerCase() === cleanVoice
          );

          if (matched) {
            if (matched.stock > 0 && matched.isAvailable) {
              showToast(`Suara terdeteksi: "${transcript}" - Produk ditemukan!`, 'success');
            } else {
              showToast(`Suara terdeteksi: "${transcript}" (Stok habis)`, 'warning');
            }
          } else {
            showToast(`Suara terdeteksi: "${transcript}"`, 'info');
          }
        }
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        if (event.error === 'not-allowed') {
          showToast('Izin mikrofon ditolak. Izinkan akses mikrofon di browser.', 'warning');
        } else if (event.error === 'no-speech') {
          showToast('Tidak ada suara terdeteksi. Silakan coba lagi.', 'info');
        } else {
          showToast(`Gagal memproses suara: ${event.error}`, 'warning');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error('Speech recognition error:', err);
      setIsListening(false);
      showToast('Tidak dapat mengaktifkan mikrofon.', 'warning');
    }
  };

  const categoryNames: string[] = ['Semua', ...appCategories.map((c) => c.name)];
  const activeOrdersCount = customerOrders.filter(
    (o) => o.status === 'MENUNGGU' || o.status === 'DIPROSES'
  ).length;

  // Global hotkeys for ultra-fast cashier transactions
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // F1 focuses search
      if (e.key === 'F1') {
        e.preventDefault();
        const searchInput = document.getElementById('pos-search-product') as HTMLInputElement;
        if (searchInput) searchInput.focus();
      }
      // F2 or Ctrl+B / Cmd+B opens barcode scanner
      if (e.key === 'F2' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b')) {
        e.preventDefault();
        setIsBarcodeScannerOpen(true);
      }
      // F3 triggers voice search
      if (e.key === 'F3' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'm')) {
        e.preventDefault();
        startVoiceSearch();
      }
      // F4 opens customer catalog QR
      if (e.key === 'F4') {
        e.preventDefault();
        setIsCatalogQRModalOpen(true);
      }
      // F8 triggers cash payment
      if (e.key === 'F8') {
        e.preventDefault();
        if (cart.length > 0) {
          setPendingPaymentMethod('Tunai');
          setIsPaymentModalOpen(true);
        } else {
          showToast('Keranjang masih kosong, pilih produk terlebih dahulu.', 'info');
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart.length, setPendingPaymentMethod, setIsPaymentModalOpen, setIsCatalogQRModalOpen, showToast, isListening]);

  // Filter products by category and search query
  const filteredProducts = products.filter((p) => {
    const matchesCategory =
      selectedCategory === 'Semua' ||
      p.category.toLowerCase() === selectedCategory.toLowerCase();
    const matchesSearch =
      p.name.toLowerCase().includes(posSearchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(posSearchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Handle Enter key in Search (for manual SKU typing or hardware barcode scanners)
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && posSearchQuery.trim()) {
      e.preventDefault();
      const clean = posSearchQuery.trim().toLowerCase();
      // Look for exact SKU match first, then exact ID, then single filtered result
      const exactMatch =
        products.find((p) => p.sku.toLowerCase() === clean || p.id.toLowerCase() === clean) ||
        (filteredProducts.length === 1 ? filteredProducts[0] : null);

      if (exactMatch) {
        if (exactMatch.stock <= 0 || !exactMatch.isAvailable) {
          showToast(`Produk "${exactMatch.name}" stok habis!`, 'warning');
        } else {
          addToCart(exactMatch);
          showToast(`+1 ${exactMatch.name} (${exactMatch.sku}) masuk keranjang`, 'success');
          setPosSearchQuery('');
        }
      } else if (filteredProducts.length > 1) {
        showToast(`Ditemukan ${filteredProducts.length} produk yang cocok. Pilih produk dari daftar.`, 'info');
      } else {
        showToast(`Barcode / SKU "${posSearchQuery}" tidak ditemukan`, 'warning');
      }
    }
  };

  const effectiveTaxRate = Number.isFinite(storeProfile.taxRate) ? storeProfile.taxRate : 0;
  const subtotal = cart.reduce((acc, item) => acc + item.product.sellingPrice * item.quantity, 0);
  const tax = Math.round(subtotal * effectiveTaxRate);
  const total = subtotal + tax;
  const totalItemsCount = cart.reduce((acc, item) => acc + item.quantity, 0);

  const handleQuickPay = (method: PaymentMethod) => {
    if (cart.length === 0) {
      showToast('Keranjang belanja masih kosong!', 'warning');
      return;
    }
    setPendingPaymentMethod(method);
    setIsPaymentModalOpen(true);
  };

  return (
    <div id="pos-view" className={`flex flex-col lg:flex-row h-full gap-4 xl:gap-6 ${cart.length > 0 ? 'pb-16 lg:pb-0' : ''}`}>
      {/* Left side: Product Catalog & Category filters */}
      <div className="flex-1 min-w-0 flex flex-col space-y-4">
        {/* Compact POS Quick Toolbar */}
        <div className="matte-surface rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-base font-bold text-slate-900 dark:text-slate-50 tracking-tight">Kasir POS</h1>
            <p className="text-xs text-slate-600 dark:text-zinc-300 mt-0.5 tabular-nums">
              {filteredProducts.length} produk tersedia
              <span aria-hidden="true" className="hidden md:inline mx-1.5 text-slate-300 dark:text-zinc-600">·</span>
              <span className="hidden md:inline">Pintasan: F2 Scan · F3 Suara · F8 Bayar</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsCatalogQRModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-white/[0.06] hover:bg-slate-50 dark:hover:bg-white/[0.12] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
              title="Tampilkan QR Code Katalog Pelanggan (F4)"
            >
              <QrCode className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-300" />
              <span>QR Katalog</span>
            </button>

            <button
              type="button"
              onClick={() => setCurrentTab('orders')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-white/[0.06] hover:bg-slate-50 dark:hover:bg-white/[0.12] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
              title="Lihat Antrian Pesanan Masuk"
            >
              <ChefHat className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-300" />
              <span>Antrian</span>
              {activeOrdersCount > 0 && (
                <span className="ml-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
                  ({activeOrdersCount})
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={startVoiceSearch}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isListening
                  ? 'border-rose-600 bg-rose-600 text-white'
                  : 'border-slate-200 dark:border-white/[0.14] bg-white dark:bg-white/[0.06] hover:bg-slate-50 dark:hover:bg-white/[0.12] text-slate-700 dark:text-slate-100'
              }`}
              title="Cari Produk dengan Suara (F3)"
            >
              {isListening ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <Mic className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-300" />
              )}
              <span>{isListening ? 'Mendengarkan...' : 'Suara'}</span>
            </button>

            <MagneticButton
              type="button"
              onClick={() => setIsBarcodeScannerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-orange-500 hover:bg-orange-600 dark:hover:bg-orange-400 text-white px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              title="Scan Barcode Kamera (F2)"
            >
              <ScanLine className="h-3.5 w-3.5" />
              <span>Scan Barcode</span>
            </MagneticButton>
          </div>
        </div>

        {/* Search & Category Filter Bar */}
        <div className="matte-surface rounded-2xl p-3.5 space-y-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-zinc-400" />
              <input
                id="pos-search-product"
                type="text"
                placeholder="Cari nama produk atau scan barcode..."
                value={posSearchQuery}
                onChange={(e) => setPosSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                className={`w-full rounded-lg border py-2 pl-9 pr-16 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-400 focus:border-orange-700 dark:focus:border-orange-400 focus:bg-white dark:focus:bg-white/[0.1] focus:outline-none transition-colors ${
                  isListening
                    ? 'border-rose-500 bg-rose-50/40 dark:bg-rose-950/40'
                    : 'border-slate-200 dark:border-white/[0.14] bg-slate-50/70 dark:bg-white/[0.06]'
                }`}
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {posSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setPosSearchQuery('')}
                    className="p-1 text-slate-400 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-white cursor-pointer rounded hover:bg-slate-200/60 dark:hover:bg-white/[0.1]"
                    title="Hapus pencarian"
                    aria-label="Hapus pencarian"
                  >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                  </button>
                )}
                <button
                  type="button"
                  onClick={startVoiceSearch}
                  className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                    isListening
                      ? 'bg-rose-600 text-white'
                      : 'text-slate-500 dark:text-zinc-300 hover:bg-slate-200/60 dark:hover:bg-white/[0.1] hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title={
                    voiceSupported
                      ? isListening
                        ? 'Berhenti mendengar'
                        : 'Cari dengan Suara (F3)'
                      : 'Browser tidak mendukung Web Speech API'
                  }
                >
                  {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <button
              id="btn-pos-history-shortcut"
              onClick={() => setCurrentTab('transactions')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-white/[0.06] px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.12] transition-colors shrink-0 cursor-pointer whitespace-nowrap"
              title="Riwayat Transaksi"
            >
              <Receipt className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-300" />
              <span className="hidden sm:inline">Riwayat</span>
            </button>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 no-scrollbar">
            {categoryNames.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  id={`cat-chip-${cat.toLowerCase()}`}
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 dark:bg-orange-500 text-white font-semibold'
                      : 'text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.08] hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Voice Search Active Status Bar */}
          {isListening && (
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-500/40 text-rose-900 dark:text-rose-100">
              <div className="flex items-center gap-2.5 min-w-0">
                <Mic className="h-4 w-4 text-rose-600 dark:text-rose-300 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold leading-tight">Mendengarkan suara...</p>
                  <p className="text-[11px] text-rose-700 dark:text-rose-200 truncate mt-0.5">
                    {voiceTranscript ? `"${voiceTranscript}"` : 'Ucapkan nama produk'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={startVoiceSearch}
                className="px-3 py-1 rounded-md bg-white dark:bg-rose-900/60 border border-rose-200 dark:border-rose-400/40 text-rose-700 dark:text-rose-100 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-900 transition-colors shrink-0 cursor-pointer"
              >
                Selesai
              </button>
            </div>
          )}
        </div>

        {/* Product Cards Grid */}
        <div className="flex-1 overflow-y-auto">
          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 dark:border-white/[0.16] matte-surface p-12 text-center">
              <ShoppingBag className="h-10 w-10 text-slate-300 dark:text-zinc-500 mb-3" />
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">Produk tidak ditemukan</p>
              <p className="text-xs text-slate-500 dark:text-zinc-300 mt-1 max-w-xs">
                Tidak ada produk dengan kata kunci &quot;{posSearchQuery}&quot; pada kategori {selectedCategory}.
              </p>
              <button
                onClick={() => {
                  setSelectedCategory('Semua');
                  setPosSearchQuery('');
                }}
                className="mt-4 rounded-lg border border-slate-200 dark:border-white/[0.16] bg-white dark:bg-white/[0.08] px-4 py-2 text-xs font-semibold text-slate-800 dark:text-white hover:bg-slate-50 dark:hover:bg-white/[0.14] transition-colors cursor-pointer"
              >
                Reset filter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-2.5 sm:gap-3.5">
              {filteredProducts.map((product) => {
                const inCart = cart.find((item) => item.product.id === product.id);
                const isOutOfStock = product.stock <= 0 || !product.isAvailable;

                return (
                  <div
                    key={product.id}
                    id={`pos-product-${product.id}`}
                    onClick={() => {
                      if (!isOutOfStock) {
                        addToCart(product);
                      } else {
                        showToast(`Stok "${product.name}" habis!`, 'warning');
                      }
                    }}
                    className={`group relative flex flex-col justify-between overflow-hidden rounded-xl matte-surface matte-card-interactive p-2.5 cursor-pointer ${
                      isOutOfStock
                        ? 'opacity-60 cursor-not-allowed'
                        : inCart
                        ? '!border-orange-500 ring-1 ring-orange-500/45'
                        : ''
                    }`}
                  >
                    {/* Image & Stock */}
                    <div className="relative aspect-4/3 w-full overflow-hidden rounded-lg bg-slate-100 dark:bg-white/[0.06] mb-2.5">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-full w-full object-cover"
                        referrerPolicy="no-referrer"
                        loading="lazy"
                      />

                      <span
                        className={`absolute top-2 right-2 rounded px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                          product.stock <= 0
                            ? 'bg-rose-700 text-white'
                            : product.stock <= 5
                            ? 'bg-amber-600 text-white'
                            : 'bg-slate-900/80 text-white'
                        }`}
                      >
                        {product.stock <= 0 ? 'Habis' : `${product.stock}`}
                      </span>

                      {inCart && (
                        <div className="absolute top-2 left-2 flex h-6 min-w-6 px-1.5 items-center justify-center rounded-md bg-orange-700 text-[11px] font-bold text-white tabular-nums">
                          {inCart.quantity}
                        </div>
                      )}
                    </div>

                    {/* Product Info */}
                    <div className="space-y-1">
                      <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-50 matte-ink-title line-clamp-1 transition-colors duration-200">
                        {product.name}
                      </h3>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-zinc-300 matte-ink-muted transition-colors duration-200">{product.sku}</p>
                      <div className="flex items-baseline justify-between pt-1">
                        <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white matte-ink-title tabular-nums transition-colors duration-200">
                          {formatCurrency(product.sellingPrice)}
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-zinc-300 matte-ink-muted transition-colors duration-200">
                          /{product.unit}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Right side: Active Cart & Checkout Panel */}
      <div id="pos-cart-panel" className="w-full lg:w-80 xl:w-96 shrink-0 flex flex-col rounded-2xl matte-surface scroll-mt-20">
        {/* Cart Header */}
        <div className="p-4 border-b border-slate-100 dark:border-white/[0.08] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">Keranjang</h2>
            {cart.length > 0 && (
              <button
                id="btn-clear-cart"
                onClick={clearCart}
                className="flex items-center gap-1 text-xs font-medium text-rose-700 dark:text-rose-300 hover:text-rose-800 dark:hover:text-rose-200 hover:underline cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Kosongkan</span>
              </button>
            )}
          </div>

          {/* Customer Selector Dropdown */}
          <div className="relative">
            <button
              type="button"
              id="btn-select-customer-pos"
              onClick={() => setShowCustomerDropdown(!showCustomerDropdown)}
              className="flex w-full items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-white/[0.06] border border-slate-200 dark:border-white/[0.12] hover:border-slate-300 dark:hover:border-white/[0.22] cursor-pointer transition-colors text-left"
            >
              <div className="flex items-center gap-2 overflow-hidden">
                <User className="h-4 w-4 text-slate-500 dark:text-zinc-300 shrink-0" />
                <div className="truncate">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-50 truncate">
                    {selectedCustomer ? selectedCustomer.name : 'Pelanggan Umum'}
                  </p>
                  <p className="text-[11px] text-slate-600 dark:text-zinc-300 truncate tabular-nums">
                    {selectedCustomer
                      ? `${selectedCustomer.phone || 'Tanpa no. HP'} · ${selectedCustomer.points || 0} poin`
                      : 'Pilih pelanggan member'}
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-medium text-slate-600 dark:text-zinc-300 shrink-0 pl-2">
                {selectedCustomer?.tier || 'Ganti'}
              </span>
            </button>

            {showCustomerDropdown && (
              <div className="absolute top-full left-0 right-0 z-30 mt-1 max-h-56 overflow-y-auto rounded-xl border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-[#191C22] p-1.5 shadow-xl space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCustomer(null);
                    setShowCustomerDropdown(false);
                  }}
                  className="flex w-full items-center gap-2 p-2 rounded-lg text-xs text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.08] cursor-pointer text-left"
                >
                  <User className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-400" />
                  <span>Pelanggan Umum</span>
                </button>

                {customers.map((c) => (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => {
                      setSelectedCustomer(c);
                      setShowCustomerDropdown(false);
                    }}
                    className={`flex w-full items-center justify-between p-2 rounded-lg text-xs cursor-pointer text-left transition-colors ${
                      selectedCustomer?.id === c.id
                        ? 'bg-slate-100 dark:bg-white/[0.12] text-slate-900 dark:text-white font-semibold'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/[0.08]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-medium truncate">{c.name}</span>
                        {c.tier && (
                          <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                            · {c.tier}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500 dark:text-zinc-300 tabular-nums">
                        {c.phone || 'Tanpa no. HP'} · {c.points || 0} poin
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Cart Itemized List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-white/[0.08] min-h-[200px] max-h-[360px] lg:max-h-[420px] xl:max-h-[480px]">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center py-8 px-4">
              <EmptyCartIllustration className="h-24 w-24 mb-1" />
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-50">Keranjang kosong</p>
              <p className="text-[11px] text-slate-500 dark:text-zinc-300 mt-0.5">Pilih produk di katalog atau scan barcode.</p>
              <button
                id="btn-scan-empty-cart"
                onClick={() => setIsBarcodeScannerOpen(true)}
                className="mt-3.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-white/[0.06] px-3.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.12] transition-colors cursor-pointer"
              >
                <ScanLine className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-300" />
                <span>Scan barcode</span>
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.product.id}
                id={`cart-item-${item.product.id}`}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <img
                  src={item.product.image}
                  alt={item.product.name}
                  className="h-11 w-11 rounded-lg object-cover bg-slate-100 dark:bg-white/[0.08] shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-50 truncate">{item.product.name}</h4>
                  <p className="text-[11px] text-slate-600 dark:text-zinc-300 tabular-nums mt-0.5">
                    {formatCurrency(item.product.sellingPrice)}
                  </p>
                </div>
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-white/[0.08] rounded-lg p-0.5 shrink-0">
                  <button
                    id={`cart-minus-${item.product.id}`}
                    onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                    className="h-6 w-6 flex items-center justify-center rounded-md text-slate-600 dark:text-zinc-200 hover:bg-white dark:hover:bg-white/[0.14] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                    title={item.quantity === 1 ? 'Hapus item' : 'Kurangi jumlah'}
                  >
                    {item.quantity === 1 ? <Trash2 className="h-3 w-3 text-rose-600 dark:text-rose-400" /> : <Minus className="h-3 w-3" />}
                  </button>
                  <span className="w-6 text-center text-xs font-semibold text-slate-900 dark:text-white tabular-nums">{item.quantity}</span>
                  <button
                    id={`cart-plus-${item.product.id}`}
                    onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)}
                    className="h-6 w-6 flex items-center justify-center rounded-md text-slate-600 dark:text-zinc-200 hover:bg-white dark:hover:bg-white/[0.14] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                    title="Tambah jumlah"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Bill Calculations & Payment Trigger */}
        <div className="p-4 border-t border-slate-100 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.04] space-y-3 rounded-b-2xl">
          <div className="space-y-1.5 text-xs tabular-nums">
            <div className="flex justify-between text-slate-600 dark:text-zinc-300">
              <span>Subtotal ({totalItemsCount} item)</span>
              <span className="font-medium text-slate-900 dark:text-slate-50">{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600 dark:text-zinc-300">
              <span>Pajak ({Math.round(effectiveTaxRate * 100)}%)</span>
              <span className="font-medium text-slate-900 dark:text-slate-50">{formatCurrency(tax)}</span>
            </div>
            <div className="border-t border-slate-200 dark:border-white/[0.1] pt-2.5 flex justify-between items-baseline">
              <span className="text-sm font-semibold text-slate-900 dark:text-white">Total</span>
              <span className="text-lg font-bold text-slate-900 dark:text-white">{formatCurrency(total)}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 sm:gap-2 pt-1">
            <button
              id="pos-pay-transfer-btn"
              disabled={cart.length === 0}
              onClick={() => handleQuickPay('Transfer Bank')}
              className="flex min-w-0 items-center justify-center gap-1 rounded-lg border border-slate-300 dark:border-white/[0.18] bg-white dark:bg-white/[0.08] px-1.5 py-2.5 text-[11px] sm:text-xs font-semibold text-slate-800 dark:text-white hover:bg-slate-50 dark:hover:bg-white/[0.14] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Building2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Transfer</span>
            </button>
            <button
              id="pos-pay-qris-btn"
              disabled={cart.length === 0}
              onClick={() => handleQuickPay('QRIS')}
              className="flex min-w-0 items-center justify-center gap-1 rounded-lg border border-orange-300 dark:border-orange-400/40 bg-orange-50 dark:bg-orange-500/15 px-1.5 py-2.5 text-[11px] sm:text-xs font-semibold text-orange-700 dark:text-orange-200 hover:bg-orange-100 dark:hover:bg-orange-500/25 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <QrCode className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">QRIS</span>
            </button>
            <MagneticButton
              id="pos-pay-cash-btn"
              type="button"
              strength={0.22}
              maxOffset={6}
              disabled={cart.length === 0}
              onClick={() => handleQuickPay('Tunai')}
              className="flex min-w-0 items-center justify-center gap-1 rounded-lg bg-slate-900 dark:bg-orange-500 px-1.5 py-2.5 text-[11px] sm:text-xs font-semibold text-white hover:bg-orange-600 dark:hover:bg-orange-400 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Banknote className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Bayar</span>
            </MagneticButton>
          </div>
        </div>
      </div>

      {/* Floating Bottom Quick Cart Bar for Mobile (clears Spring Lift dock cleanly) */}
      {cart.length > 0 && (
        <div className="fixed bottom-[calc(5.65rem+env(safe-area-inset-bottom))] inset-x-3 sm:max-w-lg sm:mx-auto lg:hidden z-30 flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-slate-900/95 backdrop-blur-md text-white border border-slate-700/80 shadow-xl">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-xs font-medium text-slate-300 tabular-nums shrink-0">
              {totalItemsCount} item
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-sm font-bold text-white tabular-nums truncate">
              {formatCurrency(total)}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => {
                const el = document.getElementById('pos-cart-panel');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
            >
              Rincian
            </button>
            <button
              onClick={() => handleQuickPay('Tunai')}
              className="px-3.5 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-xs font-semibold text-white transition-colors cursor-pointer"
            >
              Bayar
            </button>
          </div>
        </div>
      )}

      {/* Barcode Camera Scanner Modal */}
      <BarcodeScannerModal
        isOpen={isBarcodeScannerOpen}
        onClose={() => setIsBarcodeScannerOpen(false)}
      />
    </div>
  );
};
