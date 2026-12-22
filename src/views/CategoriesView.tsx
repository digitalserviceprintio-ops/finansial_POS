import React, { useState } from 'react';
import {
  Plus,
  Search,
  Package,
  Layers,
  Edit2,
  Trash2,
  ChevronRight,
  ChevronDown,
  Utensils,
  Coffee,
  Cookie,
  ShoppingBag,
  Gift,
  Eye,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CategoryItem, Product } from '../types';
import { AddCategoryModal } from '../components/modals/AddCategoryModal';

interface CategoriesViewProps {
  onOpenAddProductModal?: (defaultCategory?: string) => void;
  onOpenEditProductModal?: (product: Product) => void;
}

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  Utensils,
  Coffee,
  Cookie,
  ShoppingBag,
  Gift,
  Package,
};

export const CategoriesView: React.FC<CategoriesViewProps> = ({
  onOpenAddProductModal,
  onOpenEditProductModal,
}) => {
  const {
    categories,
    products,
    transactions,
    deleteCategory,
    setCurrentTab,
    formatCurrency,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [selectedCategoryDetail, setSelectedCategoryDetail] = useState<CategoryItem | null>(null);
  const [sortBy, setSortBy] = useState<'name' | 'products' | 'revenue' | 'sold'>('name');

  const filteredCategories = categories.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.description && c.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const totalCategoriesCount = categories.length;
  const totalProductsCount = products.length;

  const getCategoryStats = (categoryName: string) => {
    const categoryProducts = products.filter(
      (p) => p.category.toLowerCase() === categoryName.toLowerCase()
    );
    const productIds = new Set(categoryProducts.map((p) => p.id));

    let totalSoldItems = 0;
    let totalRevenue = 0;

    transactions.forEach((trx) => {
      trx.items.forEach((item) => {
        if (productIds.has(item.productId)) {
          totalSoldItems += item.quantity;
          totalRevenue += item.price * item.quantity;
        }
      });
    });

    const totalStock = categoryProducts.reduce((acc, p) => acc + p.stock, 0);
    const lowStockCount = categoryProducts.filter((p) => p.stock <= (p.minStockAlert ?? 5)).length;

    return {
      productCount: categoryProducts.length,
      products: categoryProducts,
      totalSoldItems,
      totalRevenue,
      totalStock,
      lowStockCount,
    };
  };

  const sortedCategories = [...filteredCategories].sort((a, b) => {
    const statsA = getCategoryStats(a.name);
    const statsB = getCategoryStats(b.name);

    if (sortBy === 'name') return a.name.localeCompare(b.name);
    if (sortBy === 'products') return statsB.productCount - statsA.productCount;
    if (sortBy === 'revenue') return statsB.totalRevenue - statsA.totalRevenue;
    if (sortBy === 'sold') return statsB.totalSoldItems - statsA.totalSoldItems;
    return 0;
  });

  const topCategory = categories.reduce<CategoryItem | null>((top, current) => {
    const currentStats = getCategoryStats(current.name);
    if (!top) return current;
    const topStats = getCategoryStats(top.name);
    return currentStats.totalRevenue > topStats.totalRevenue ? current : top;
  }, null);

  const totalAllRevenue = categories.reduce(
    (sum, c) => sum + getCategoryStats(c.name).totalRevenue,
    0
  );

  const handleEdit = (cat: CategoryItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingCategory(cat);
    setIsAddModalOpen(true);
  };

  const handleDelete = (cat: CategoryItem, e: React.MouseEvent) => {
    e.stopPropagation();
    const stats = getCategoryStats(cat.name);
    if (
      stats.productCount > 0 &&
      !window.confirm(
        `Kategori "${cat.name}" masih berisi ${stats.productCount} produk. Tetap hapus kategori ini?`
      )
    ) {
      return;
    }
    deleteCategory(cat.id);
    if (selectedCategoryDetail?.id === cat.id) {
      setSelectedCategoryDetail(null);
    }
  };

  return (
    <div id="categories-view" className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Kategori Produk
          </h1>
          <p className="text-xs text-slate-600 dark:text-zinc-300 mt-1">
            Atur kelompok produk supaya mudah dicari saat melayani di kasir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentTab('products')}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-white/[0.06] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.12] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Package className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-300" />
            <span>Semua Produk</span>
          </button>
          <button
            id="btn-add-category"
            type="button"
            onClick={() => {
              setEditingCategory(null);
              setIsAddModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 dark:bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-600 dark:hover:bg-orange-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tambah Kategori</span>
          </button>
        </div>
      </div>

      {/* Summary Metrics (Unified White Light / Matte Carbon Dark) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="min-w-0 rounded-2xl matte-card p-3.5 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-zinc-300 truncate">Jumlah kategori</p>
          <p className="mt-1.5 text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {totalCategoriesCount}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400 dark:text-zinc-400 truncate">Kelompok aktif di kasir</p>
        </div>

        <div className="min-w-0 rounded-2xl matte-card p-3.5 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-zinc-300 truncate">Total produk</p>
          <p className="mt-1.5 text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {totalProductsCount}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400 dark:text-zinc-400 truncate">Terhubung ke etalase POS</p>
        </div>

        <div className="min-w-0 rounded-2xl matte-card p-3.5 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-zinc-300 truncate">Paling laris</p>
          <p className="mt-1.5 text-base sm:text-lg font-semibold text-slate-900 dark:text-white truncate">
            {topCategory ? topCategory.name : '-'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums truncate">
            {topCategory ? formatCurrency(getCategoryStats(topCategory.name).totalRevenue) : 'Rp 0'}
          </p>
        </div>

        <div className="min-w-0 rounded-2xl matte-card p-3.5 sm:p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-zinc-300 truncate">Total penjualan</p>
          <p className="mt-1.5 text-base sm:text-lg font-semibold text-slate-900 dark:text-white truncate tabular-nums">
            {formatCurrency(totalAllRevenue)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400 dark:text-zinc-400 truncate">Dari seluruh transaksi</p>
        </div>
      </div>

      {/* Table Card */}
      <div className="matte-surface rounded-2xl overflow-hidden">
        {/* Search & Sort Toolbar */}
        <div className="p-4 border-b border-slate-200 dark:border-white/[0.1] flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-zinc-400" />
            <input
              id="search-category-input"
              type="text"
              placeholder="Cari nama atau keterangan kategori..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-white/[0.06] py-2 pl-9 pr-3 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-zinc-400 focus:border-orange-600 focus:outline-none focus:ring-1 focus:ring-orange-600"
            />
          </div>

          <select
            id="sort-category-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'name' | 'products' | 'revenue' | 'sold')}
            className="rounded-lg border border-slate-200 dark:border-white/[0.14] bg-white dark:bg-[#1B1E25] py-2 px-3 text-xs font-medium text-slate-700 dark:text-slate-100 focus:border-orange-600 focus:outline-none focus:ring-1 focus:ring-orange-600"
          >
            <option value="name">Urutkan: Nama (A - Z)</option>
            <option value="products">Urutkan: Produk terbanyak</option>
            <option value="revenue">Urutkan: Penjualan tertinggi</option>
            <option value="sold">Urutkan: Terjual terbanyak</option>
          </select>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/[0.1] bg-slate-50 dark:bg-white/[0.04] text-slate-600 dark:text-zinc-300">
                <th className="py-3 px-4 font-medium w-12 text-center">#</th>
                <th className="py-3 px-4 font-medium min-w-[200px]">Kategori</th>
                <th className="py-3 px-4 font-medium min-w-[200px]">Keterangan</th>
                <th className="py-3 px-4 font-medium text-right">Produk</th>
                <th className="py-3 px-4 font-medium text-right">Stok</th>
                <th className="py-3 px-4 font-medium text-right">Terjual</th>
                <th className="py-3 px-4 font-medium text-right">Penjualan</th>
                <th className="py-3 px-4 font-medium text-center">Status</th>
                <th className="py-3 px-4 font-medium text-right min-w-[170px]">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.07]">
              {sortedCategories.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500 dark:text-zinc-300">
                    <Layers className="h-7 w-7 mx-auto mb-2 text-slate-300 dark:text-zinc-500" />
                    <p className="font-semibold text-xs text-slate-700 dark:text-slate-100">Belum ada kategori yang cocok</p>
                    <p className="text-[11px] mt-0.5">Coba ganti kata kunci pencarian atau tambah kategori baru.</p>
                  </td>
                </tr>
              ) : (
                sortedCategories.map((category, index) => {
                  const stats = getCategoryStats(category.name);
                  const IconComponent = ICON_MAP[category.iconName || 'Package'] || Package;
                  const isSelected = selectedCategoryDetail?.id === category.id;

                  return (
                    <React.Fragment key={category.id}>
                      <tr
                        className={`transition-colors ${
                          isSelected ? 'bg-orange-50/40 dark:bg-orange-500/10' : 'hover:bg-slate-50/80 dark:hover:bg-white/[0.04]'
                        }`}
                      >
                        <td className="py-3.5 px-4 text-center text-slate-500 dark:text-zinc-400 tabular-nums">
                          {index + 1}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-white shrink-0"
                              style={{ backgroundColor: category.color || '#3730A3' }}
                            >
                              <IconComponent className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 dark:text-slate-50 truncate">{category.name}</p>
                              <span className="font-mono text-[10px] text-slate-500 dark:text-zinc-400">
                                /{category.slug}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <p className="text-slate-600 dark:text-zinc-300 text-[11px] line-clamp-2 max-w-xs">
                            {category.description || 'Kelompok produk di kasir.'}
                          </p>
                        </td>

                        <td className="py-3.5 px-4 text-right font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                          {stats.productCount}
                        </td>

                        <td className="py-3.5 px-4 text-right tabular-nums">
                          <div className="flex flex-col items-end">
                            <span className="font-medium text-slate-900 dark:text-slate-100">{stats.totalStock}</span>
                            {stats.lowStockCount > 0 && (
                              <span className="text-[10px] font-medium text-amber-700 dark:text-amber-300 inline-flex items-center gap-0.5">
                                <AlertTriangle className="h-2.5 w-2.5" />
                                {stats.lowStockCount} menipis
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right font-medium text-slate-700 dark:text-zinc-200 tabular-nums">
                          {stats.totalSoldItems}
                        </td>

                        <td className="py-3.5 px-4 text-right font-semibold text-slate-900 dark:text-white tabular-nums">
                          {formatCurrency(stats.totalRevenue)}
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`text-[11px] font-medium whitespace-nowrap ${
                              stats.productCount > 0 ? 'text-emerald-700 dark:text-emerald-300' : 'text-slate-500 dark:text-zinc-400'
                            }`}
                          >
                            {stats.productCount > 0 ? 'Aktif' : 'Kosong'}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              id={`toggle-cat-detail-${category.id}`}
                              type="button"
                              onClick={() => setSelectedCategoryDetail(isSelected ? null : category)}
                              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                isSelected
                                  ? 'bg-slate-900 dark:bg-orange-500 text-white'
                                  : 'bg-slate-100 dark:bg-white/[0.08] text-slate-700 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-white/[0.14]'
                              }`}
                              title="Lihat daftar produk"
                            >
                              <Eye className="h-3 w-3" />
                              <span>{isSelected ? 'Tutup' : 'Isi'}</span>
                              {isSelected ? (
                                <ChevronDown className="h-3 w-3" />
                              ) : (
                                <ChevronRight className="h-3 w-3" />
                              )}
                            </button>

                            <button
                              id={`add-prod-to-${category.id}`}
                              type="button"
                              onClick={() => {
                                if (onOpenAddProductModal) {
                                  onOpenAddProductModal(category.name);
                                } else {
                                  setCurrentTab('products');
                                }
                              }}
                              className="rounded-md p-1.5 text-slate-500 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.1] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                              title={`Tambah produk ke ${category.name}`}
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>

                            <button
                              id={`edit-cat-${category.id}`}
                              type="button"
                              onClick={(e) => handleEdit(category, e)}
                              className="rounded-md p-1.5 text-slate-500 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.1] hover:text-orange-700 dark:hover:text-orange-300 transition-colors cursor-pointer"
                              title="Ubah kategori"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </button>

                            <button
                              id={`delete-cat-${category.id}`}
                              type="button"
                              onClick={(e) => handleDelete(category, e)}
                              className="rounded-md p-1.5 text-slate-500 dark:text-zinc-300 hover:bg-red-50 dark:hover:bg-rose-500/15 hover:text-red-600 dark:hover:text-rose-300 transition-colors cursor-pointer"
                              title="Hapus kategori"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Product List */}
                      {isSelected && (
                        <tr>
                          <td colSpan={9} className="bg-slate-50/70 dark:bg-white/[0.03] px-4 py-4 border-b border-slate-200 dark:border-white/[0.08]">
                            <div className="rounded-lg border border-slate-200 dark:border-white/[0.1] bg-white dark:bg-[#17191F] overflow-hidden">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 border-b border-slate-100 dark:border-white/[0.08]">
                                <div>
                                  <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-50">
                                    Produk dalam {category.name}
                                  </h4>
                                  <p className="text-[11px] text-slate-500 dark:text-zinc-300 tabular-nums">
                                    {stats.productCount} produk · {stats.totalStock} stok tersedia
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (onOpenAddProductModal) {
                                      onOpenAddProductModal(category.name);
                                    } else {
                                      setCurrentTab('products');
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 dark:bg-orange-500 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-orange-600 dark:hover:bg-orange-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  <Plus className="h-3 w-3" />
                                  <span>Tambah Produk</span>
                                </button>
                              </div>

                              {stats.products.length === 0 ? (
                                <p className="text-center py-6 text-xs text-slate-500 dark:text-zinc-300">
                                  Belum ada produk di kategori ini.
                                </p>
                              ) : (
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left text-xs">
                                    <thead>
                                      <tr className="border-b border-slate-100 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.04] text-slate-600 dark:text-zinc-300 text-[11px]">
                                        <th className="py-2 px-4 font-medium">Produk</th>
                                        <th className="py-2 px-4 font-medium">SKU</th>
                                        <th className="py-2 px-4 font-medium text-right">Harga modal</th>
                                        <th className="py-2 px-4 font-medium text-right">Harga jual</th>
                                        <th className="py-2 px-4 font-medium text-right">Stok</th>
                                        <th className="py-2 px-4 font-medium text-right">Terjual</th>
                                        <th className="py-2 px-4 font-medium text-right">Aksi</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-white/[0.07]">
                                      {stats.products.map((prod) => {
                                        const minLimit = prod.minStockAlert ?? 5;
                                        const isLow = prod.stock <= minLimit;
                                        return (
                                          <tr key={prod.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.04]">
                                            <td className="py-2.5 px-4">
                                              <div className="flex items-center gap-2.5">
                                                <img
                                                  src={prod.image}
                                                  alt={prod.name}
                                                  className="h-7 w-7 rounded-md object-cover border border-slate-200 dark:border-white/[0.1] shrink-0"
                                                  referrerPolicy="no-referrer"
                                                />
                                                <span className="font-medium text-slate-900 dark:text-slate-100">
                                                  {prod.name}
                                                </span>
                                              </div>
                                            </td>
                                            <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-zinc-300 text-[11px]">
                                              {prod.sku}
                                            </td>
                                            <td className="py-2.5 px-4 text-right text-slate-700 dark:text-zinc-200 tabular-nums">
                                              {formatCurrency(prod.purchasePrice)}
                                            </td>
                                            <td className="py-2.5 px-4 text-right font-semibold text-slate-900 dark:text-white tabular-nums">
                                              {formatCurrency(prod.sellingPrice)}
                                            </td>
                                            <td className="py-2.5 px-4 text-right tabular-nums">
                                              <span
                                                className={`text-[11px] font-medium ${
                                                  prod.stock === 0
                                                    ? 'text-red-700 dark:text-rose-300'
                                                    : isLow
                                                    ? 'text-amber-700 dark:text-amber-300'
                                                    : 'text-slate-700 dark:text-zinc-200'
                                                }`}
                                              >
                                                {prod.stock === 0
                                                  ? 'Habis'
                                                  : isLow
                                                  ? `${prod.stock} (menipis)`
                                                  : `${prod.stock} unit`}
                                              </span>
                                            </td>
                                            <td className="py-2.5 px-4 text-right text-slate-700 dark:text-zinc-200 tabular-nums">
                                              {prod.soldCount || 0}
                                            </td>
                                            <td className="py-2.5 px-4 text-right">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  if (onOpenEditProductModal) {
                                                    onOpenEditProductModal(prod);
                                                  } else {
                                                    setCurrentTab('products');
                                                  }
                                                }}
                                                className="rounded-md bg-slate-100 dark:bg-white/[0.08] px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-white/[0.14] transition-colors cursor-pointer"
                                              >
                                                Ubah
                                              </button>
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AddCategoryModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingCategory(null);
        }}
        editingCategory={editingCategory}
      />
    </div>
  );
};
