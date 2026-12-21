import React, { useState } from 'react';
import {
  Package,
  Plus,
  Search,
  Filter,
  ArrowUpDown,
  Edit2,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  PlusCircle,
  TrendingUp,
  AlertCircle,
  Boxes,
  Bell,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Product, ProductCategory } from '../types';
import { EmptyDataIllustration } from '../components/brand/AnimatedIllustrations';

interface ProductsViewProps {
  onOpenAddModal: () => void;
  onOpenEditModal: (product: Product) => void;
}

export const ProductsView: React.FC<ProductsViewProps> = ({
  onOpenAddModal,
  onOpenEditModal,
}) => {
  const {
    products,
    categories: appCategories,
    deleteProduct,
    restockProduct,
    formatCurrency,
    setCurrentTab,
    showToast,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [stockFilter, setStockFilter] = useState<'all' | 'available' | 'low' | 'empty'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'price_asc' | 'price_desc' | 'stock' | 'sold'>('name');
  const [quickRestockId, setQuickRestockId] = useState<string | null>(null);
  const [restockAmount, setRestockAmount] = useState<number>(10);

  const categoryOptions: string[] = ['Semua', ...appCategories.map((c) => c.name)];

  // Low stock products calculation based on individual minStockAlert (default 5)
  const lowStockAlertProducts = products.filter(
    (p) => p.stock <= (p.minStockAlert ?? 5)
  );
  const outOfStockCount = products.filter((p) => p.stock === 0).length;

  // Filtering
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === 'Semua' ||
      p.category.toLowerCase() === selectedCategory.toLowerCase();

    const minLimit = p.minStockAlert ?? 5;
    let matchesStock = true;
    if (stockFilter === 'available') matchesStock = p.stock > minLimit;
    if (stockFilter === 'low') matchesStock = p.stock <= minLimit;
    if (stockFilter === 'empty') matchesStock = p.stock === 0;

    return matchesSearch && matchesCategory && matchesStock;
  });

  // Sorting
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    if (sortBy === 'name') return a.name.localeCompare(b.name);
    if (sortBy === 'price_asc') return a.sellingPrice - b.sellingPrice;
    if (sortBy === 'price_desc') return b.sellingPrice - a.sellingPrice;
    if (sortBy === 'stock') return a.stock - b.stock;
    if (sortBy === 'sold') return (b.soldCount || 0) - (a.soldCount || 0);
    return 0;
  });

  const handleQuickRestockSubmit = (id: string, amountToRestock?: number) => {
    const qty = amountToRestock !== undefined ? amountToRestock : restockAmount;
    if (qty > 0) {
      restockProduct(id, qty);
      setQuickRestockId(null);
      showToast(`Berhasil menambah stok (+${qty} unit)`, 'success');
    }
  };

  return (
    <div id="products-view" className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-white tracking-tight">
            Produk & Stok
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 mt-0.5 tabular-nums">
            {products.length} item terdaftar dalam katalog POS kasir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="btn-manage-categories"
            onClick={() => setCurrentTab('categories')}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#15171C] px-3 py-2 text-xs font-medium text-slate-800 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Kategori ({appCategories.length})</span>
          </button>
          <button
            id="add-product-btn"
            onClick={onOpenAddModal}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 dark:bg-white px-3.5 py-2 text-xs font-semibold text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Produk</span>
          </button>
        </div>
      </div>

      {/* Peringatan Stok Minimum Banner Alert */}
      {lowStockAlertProducts.length > 0 && (
        <div
          id="min-stock-alert-banner"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-amber-900 dark:text-amber-100"
        >
          <div className="flex items-start sm:items-center gap-3">
            <AlertTriangle className="h-4 w-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
            <div className="text-xs">
              <p className="font-semibold text-amber-950 dark:text-amber-100">
                {lowStockAlertProducts.length} produk berada di batas stok minimum
                {outOfStockCount > 0 ? ` (${outOfStockCount} habis)` : ''}
              </p>
              <p className="text-amber-800 dark:text-amber-200/90 mt-0.5">
                Segera lakukan pengisian ulang agar transaksi kasir tidak terganggu.
              </p>
            </div>
          </div>

          <button
            onClick={() => setStockFilter(stockFilter === 'low' ? 'all' : 'low')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              stockFilter === 'low'
                ? 'bg-amber-800 text-white'
                : 'bg-white dark:bg-amber-900/50 border border-amber-300 dark:border-amber-500/50 text-amber-900 dark:text-amber-100 hover:bg-amber-100 dark:hover:bg-amber-900/70'
            }`}
          >
            {stockFilter === 'low' ? 'Tampilkan semua' : 'Lihat stok kritis'}
          </button>
        </div>
      )}

      {/* Filter & Toolbar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-zinc-400" />
          <input
            id="inventory-search"
            type="text"
            placeholder="Cari nama atau SKU..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#15171C] py-2 pl-9 pr-3 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15"
          />
        </div>

        <select
          id="inventory-category-select"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#15171C] py-2 px-3 text-xs font-medium text-slate-800 dark:text-zinc-100 focus:border-orange-500 focus:outline-none"
        >
          {categoryOptions.map((c) => (
            <option key={c} value={c} className="bg-white dark:bg-[#15171C] text-slate-900 dark:text-zinc-100">
              Kategori: {c}
            </option>
          ))}
        </select>

        <select
          id="inventory-stock-select"
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value as 'all' | 'available' | 'low' | 'empty')}
          className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#15171C] py-2 px-3 text-xs font-medium text-slate-800 dark:text-zinc-100 focus:border-orange-500 focus:outline-none"
        >
          <option value="all" className="bg-white dark:bg-[#15171C] text-slate-900 dark:text-zinc-100">Semua stok ({products.length})</option>
          <option value="low" className="bg-white dark:bg-[#15171C] text-slate-900 dark:text-zinc-100">Menipis / habis ({lowStockAlertProducts.length})</option>
          <option value="empty" className="bg-white dark:bg-[#15171C] text-slate-900 dark:text-zinc-100">Stok habis ({outOfStockCount})</option>
          <option value="available" className="bg-white dark:bg-[#15171C] text-slate-900 dark:text-zinc-100">Stok aman ({products.length - lowStockAlertProducts.length})</option>
        </select>

        <select
          id="inventory-sort-select"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-[#15171C] py-2 px-3 text-xs font-medium text-slate-800 dark:text-zinc-100 focus:border-orange-500 focus:outline-none"
        >
          <option value="name" className="bg-white dark:bg-[#15171C] text-slate-900 dark:text-zinc-100">Urut: Nama (A - Z)</option>
          <option value="stock" className="bg-white dark:bg-[#15171C] text-slate-900 dark:text-zinc-100">Urut: Stok terendah</option>
          <option value="price_asc" className="bg-white dark:bg-[#15171C] text-slate-900 dark:text-zinc-100">Urut: Harga terendah</option>
          <option value="price_desc" className="bg-white dark:bg-[#15171C] text-slate-900 dark:text-zinc-100">Urut: Harga tertinggi</option>
          <option value="sold" className="bg-white dark:bg-[#15171C] text-slate-900 dark:text-zinc-100">Urut: Terlaris</option>
        </select>
      </div>

      {/* Product Data Table */}
      <div className="bg-white dark:bg-[#15171C] rounded-xl border border-slate-200 dark:border-zinc-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/90 text-slate-600 dark:text-zinc-300">
                <th className="py-2.5 px-4 font-medium">Produk</th>
                <th className="py-2.5 px-4 font-medium">SKU</th>
                <th className="py-2.5 px-4 font-medium text-right">Harga beli</th>
                <th className="py-2.5 px-4 font-medium text-right">Harga jual</th>
                <th className="py-2.5 px-4 font-medium text-right">Margin</th>
                <th className="py-2.5 px-4 font-medium">Stok</th>
                <th className="py-2.5 px-4 font-medium text-right">Terjual</th>
                <th className="py-2.5 px-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
              {sortedProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-600 dark:text-zinc-300">
                    <EmptyDataIllustration className="h-20 w-20 mx-auto mb-1" />
                    <p className="font-medium text-xs text-slate-800 dark:text-zinc-100">Tidak ada produk yang cocok</p>
                    <p className="text-[11px] mt-0.5 text-slate-500 dark:text-zinc-400">Coba sesuaikan filter pencarian Anda.</p>
                  </td>
                </tr>
              ) : (
                sortedProducts.map((prod) => {
                  const marginRp = prod.sellingPrice - prod.purchasePrice;
                  const marginPercent = prod.sellingPrice > 0 ? Math.round((marginRp / prod.sellingPrice) * 100) : 0;
                  const minLimit = prod.minStockAlert ?? 5;
                  const isOutOfStock = prod.stock <= 0;
                  const isUnderMinLimit = prod.stock > 0 && prod.stock <= minLimit;

                  return (
                    <tr
                      key={prod.id}
                      className={`transition-colors ${
                        isOutOfStock
                          ? 'bg-rose-50/40 dark:bg-rose-950/25 hover:bg-rose-50/70 dark:hover:bg-rose-950/40'
                          : isUnderMinLimit
                          ? 'bg-amber-50/30 dark:bg-amber-950/20 hover:bg-amber-50/60 dark:hover:bg-amber-950/35'
                          : 'hover:bg-slate-50/70 dark:hover:bg-zinc-800/50'
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={prod.image}
                            alt={prod.name}
                            className="h-9 w-9 rounded-lg object-cover bg-slate-100 dark:bg-zinc-800 shrink-0"
                            referrerPolicy="no-referrer"
                          />
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 dark:text-white line-clamp-1">{prod.name}</p>
                            <span className="text-[11px] text-slate-600 dark:text-zinc-300">{prod.category}</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 font-mono text-slate-600 dark:text-zinc-300 whitespace-nowrap">{prod.sku}</td>

                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-zinc-300 whitespace-nowrap">
                        {formatCurrency(prod.purchasePrice)}
                      </td>

                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        {formatCurrency(prod.sellingPrice)}
                      </td>

                      <td className="py-3 px-4 text-right tabular-nums whitespace-nowrap">
                        <span className="font-mono font-medium text-emerald-700 dark:text-emerald-400">{marginPercent}%</span>
                        <span className="block text-[11px] font-mono text-slate-500 dark:text-zinc-400">
                          +{formatCurrency(marginRp)}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        {quickRestockId === prod.id ? (
                          <div className="flex flex-col gap-1.5 p-2 rounded-lg bg-white dark:bg-zinc-900 border border-slate-300 dark:border-zinc-700 shadow-xs">
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min="1"
                                value={restockAmount}
                                onChange={(e) => setRestockAmount(parseInt(e.target.value) || 0)}
                                className="w-16 rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 py-1 text-xs font-mono font-medium text-slate-900 dark:text-white text-center"
                                autoFocus
                              />
                              <button
                                onClick={() => handleQuickRestockSubmit(prod.id)}
                                className="rounded-md bg-slate-900 dark:bg-white px-2.5 py-1 text-[11px] font-semibold text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-zinc-200 cursor-pointer"
                              >
                                Simpan
                              </button>
                              <button
                                type="button"
                                onClick={() => setQuickRestockId(null)}
                                aria-label="Batal tambah stok"
                                className="p-1 text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white cursor-pointer rounded"
                              >
                                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                              </button>
                            </div>
                            <div className="flex items-center gap-1 text-[11px] font-mono">
                              <span className="text-slate-500 dark:text-zinc-400 font-sans">Cepat:</span>
                              {[5, 10, 25].map((preset) => (
                                <button
                                  key={preset}
                                  onClick={() => handleQuickRestockSubmit(prod.id, preset)}
                                  className="rounded bg-slate-100 dark:bg-zinc-800 px-1.5 py-0.5 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-100 font-medium cursor-pointer"
                                >
                                  +{preset}
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span
                                className={`font-mono font-semibold tabular-nums whitespace-nowrap ${
                                  isOutOfStock
                                    ? 'text-rose-700 dark:text-rose-400'
                                    : isUnderMinLimit
                                    ? 'text-amber-700 dark:text-amber-400'
                                    : 'text-emerald-700 dark:text-emerald-400'
                                }`}
                              >
                                {isOutOfStock ? 'Habis (0)' : isUnderMinLimit ? `${prod.stock} (tipis)` : `${prod.stock} unit`}
                              </span>

                              <button
                                onClick={() => {
                                  setQuickRestockId(prod.id);
                                  setRestockAmount(10);
                                }}
                                className="text-[11px] font-medium text-orange-700 dark:text-orange-300 hover:underline whitespace-nowrap cursor-pointer"
                                title="Tambah Stok Cepat"
                              >
                                +Restok
                              </button>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
                              Min. {minLimit}
                            </p>
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-zinc-200 whitespace-nowrap">
                        {prod.soldCount || 0}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            id={`edit-prod-${prod.id}`}
                            onClick={() => onOpenEditModal(prod)}
                            className="rounded-lg p-1.5 text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                            title="Edit Produk & Batas Stok"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            id={`delete-prod-${prod.id}`}
                            onClick={() => {
                              if (confirm(`Yakin ingin menghapus produk "${prod.name}"?`)) {
                                deleteProduct(prod.id);
                              }
                            }}
                            className="rounded-lg p-1.5 text-slate-500 dark:text-zinc-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 hover:text-rose-700 dark:hover:text-rose-400 transition-colors cursor-pointer"
                            title="Hapus Produk"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

