import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Package,
  Image as ImageIcon,
  Upload,
  FolderOpen,
  CheckCircle2,
  Sparkles,
  Camera,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product, ProductCategory } from '../../types';
import { BrandLottieLoader } from '../brand/BrandLottieLoader';

interface AddProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingProduct?: Product | null;
}

export const AddProductModal: React.FC<AddProductModalProps> = ({
  isOpen,
  onClose,
  editingProduct,
}) => {
  const { addProduct, updateProduct, showToast, categories, products } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const presetImages = [
    {
      name: 'Nasi Goreng',
      category: 'Makanan',
      url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBfR5Pdn3xlH6kNL7Sribb2g7FCj5gUgnn1eLdC79NNntKlHtD1S3zaaipZVZuNVz_YgVcXnC86Q91UePTw_VvxJtVXNVVZSfgQWfcoyHJ0hK7Iv_imP5wgRHcxn2tJhLFQrfa0hOqaap3zZNPmQRt59gn18eoxjeLOZo8Ans3UyC2d9XtriWwLxo1HXGbAOks9SqK6owHl18nspDp_pbkbDReedDOtmqPY3JAVIChaXHsDgDU53EE',
    },
    {
      name: 'Es Teh Manis',
      category: 'Minuman',
      url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuB7Zu2NcYxPIXpKcVaD5y2xsc1SES82i0C3RCEexLjxcXmt0c7QiRB5IA0w-NAhZW8-iHMP2txwAHzKmyR8Phf6D43t0w5JrEY_RrR8yV7jpZYoarJwXdW_qyJQxSYws4HJw7ye4g-Gwztdxi__jKUrePjpKIKOWXNrVMByrhmdH-zBE9ZSy-z4FfELnP-LIlnYzRIiIGbvBirR5YveblMdCFGShuku2IjrZeA8cb-XDFPCY-ePT-0',
    },
    {
      name: 'Ayam Goreng Sambal',
      category: 'Makanan',
      url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDJE9Y2Pg_fV5H_woiQTFdgWY4FnWtlqUU8HfD8F7DPrvKoQnDA9pa4X4Mlo4F_wqtlC7qAwGWlseQnB03NKlFIQDMZNjui9zWRatzvIDau-1ffWciMeoDIyJZpvM_9Sd2xNCi6s483bh3YXTK20hZZU25i9vW2Hq6b_q7ulArs3tNm0qc3ZMdDfhxbmJLKV51Dh56DkrnYgrH8XKklD6HBLeOuOeJKmZu_MdIPjt-tdqk7z4xHoTo',
    },
    {
      name: 'Kopi Arabika',
      category: 'Minuman',
      url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuA1NXAiU6vQqA1MhfHcehAdMGSaOwlz3sr-WsoVtk_7-JOty_dCKsTtESxtZ5EKMONG6vysR1AyV-ZWML2Bke-ri8LQQZ4myFq3ta61GP3XyTJw7vyNzuIEDlahvZElIm9UhUVnrDawRLuwECYcK6JXxgiQWWZWUrZ9in-ZUmdmhYnO31nXbpf49oxUj4P6-BXk-XJHkdl_RxRIE5BYKJQ9EEJBkaMK--yiIzZYQ2hnkeRi7x6vueo',
    },
    {
      name: 'Cokelat Batang',
      category: 'Snack',
      url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDcXcLO7xSOSdeWj7ew1g73jFlfg10OBvaFDBlp8jBYkCIfQTThkjWgMFSpm8nLyHnjG194TvUPuxr62FRc3P1mnS-ayYtapN2KB1tRlilQdqtvKRxyLmV_8s4Xyp7Re3D_6RaD0RgfblYFg1_o-sSvhjacG04mFJKaKHw9FaE_YsFPvC0cGaXCBg4IdcMKbiJgz92VGuX6LMi5vysBtWHMNS8I5iWxzHYF29yc_jmDWuRo1F8B3_A',
    },
    {
      name: 'Beras Premium',
      category: 'Sembako',
      url: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDmWJkdRNjQg01szc_vu7Qk0ZmlRjRQrcUyEX_nY4HUqSqYHiu0KJezJWPYHh0_ERXX9VWfogPKYOGjTkf5SvnoanI3P93I81_lGMIg2cyjJ-tapiufsHWyTDYwe39FH8vJCMfHmi7aJty-GXPJAYQOHfDZaw4oxyED6jlQBGw9Rli_AkhkQwzKbrdoaIviNeX3QR8tNkeDEj5WVmhm7cUlVzuYAbfEy_kpBhdAlE2N0lbEFRtocJI',
    },
    {
      name: 'Keripik Singkong',
      category: 'Snack',
      url: 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?auto=format&fit=crop&w=400&q=80',
    },
    {
      name: 'Minyak Goreng',
      category: 'Sembako',
      url: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=400&q=80',
    },
  ];

  const [imageTab, setImageTab] = useState<'gallery' | 'presets' | 'url'>('gallery');
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isUploadedFromGallery, setIsUploadedFromGallery] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    category: 'Makanan' as ProductCategory,
    purchasePrice: 10000,
    sellingPrice: 15000,
    stock: 20,
    minStockAlert: 5,
    image: presetImages[0].url,
    isAvailable: true,
  });

  const [isGeneratingSku, setIsGeneratingSku] = useState(false);
  const [skuReason, setSkuReason] = useState<string | null>(null);
  const [skuAlternatives, setSkuAlternatives] = useState<string[]>([]);
  const [skuSource, setSkuSource] = useState<'ai' | 'heuristic' | null>(null);

  useEffect(() => {
    setSkuReason(null);
    setSkuAlternatives([]);
    setSkuSource(null);

    if (editingProduct) {
      setFormData({
        name: editingProduct.name,
        sku: editingProduct.sku,
        category: editingProduct.category,
        purchasePrice: editingProduct.purchasePrice,
        sellingPrice: editingProduct.sellingPrice,
        stock: editingProduct.stock,
        minStockAlert: editingProduct.minStockAlert ?? 5,
        image: editingProduct.image,
        isAvailable: editingProduct.isAvailable,
      });
      if (editingProduct.image.startsWith('data:image')) {
        setIsUploadedFromGallery(true);
        setImageTab('gallery');
      } else {
        setIsUploadedFromGallery(false);
      }
    } else {
      setFormData({
        name: '',
        sku: `PRD-${Math.floor(100 + Math.random() * 900)}`,
        category: categories[0]?.name || 'Makanan',
        purchasePrice: 10000,
        sellingPrice: 15000,
        stock: 20,
        minStockAlert: 5,
        image: presetImages[0].url,
        isAvailable: true,
      });
      setIsUploadedFromGallery(false);
      setImageTab('gallery');
    }
  }, [editingProduct, isOpen, categories]);

  const handleGenerateAISku = async () => {
    if (!formData.name.trim()) {
      showToast('Isi nama produk dulu untuk membuat kode SKU otomatis.', 'warning');
      return;
    }

    setIsGeneratingSku(true);
    try {
      const existingSkus = products
        .map((p) => p.sku)
        .filter((s) => Boolean(s) && (editingProduct ? s !== editingProduct.sku : true));

      const res = await fetch('/api/generate-sku', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name.trim(),
          category: formData.category,
          existingSkus,
        }),
      });

      if (!res.ok) {
        throw new Error('Gagal menghubungi layanan pembuat SKU');
      }

      const data = await res.json();
      if (data.success && data.sku) {
        setFormData((prev) => ({ ...prev, sku: data.sku }));
        setSkuReason(data.reason || null);
        setSkuAlternatives(data.alternatives || []);
        setSkuSource(data.source || 'ai');
        showToast(`Kode SKU "${data.sku}" sudah dipakai.`, 'success');
      } else {
        showToast(data.error || 'Gagal membuat kode SKU.', 'error');
      }
    } catch (err) {
      console.error('SKU generation error:', err);
      showToast('Gagal membuat kode SKU otomatis. Silakan coba lagi.', 'error');
    } finally {
      setIsGeneratingSku(false);
    }
  };

  const processImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Pilih file gambar (JPG, PNG, WebP, atau GIF).', 'warning');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const rawDataUrl = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const maxDim = 800;
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
          setFormData((prev) => ({ ...prev, image: compressedDataUrl }));
          setIsUploadedFromGallery(true);
          showToast('Foto produk sudah dipilih.', 'success');
        } else {
          setFormData((prev) => ({ ...prev, image: rawDataUrl }));
          setIsUploadedFromGallery(true);
          showToast('Foto produk sudah dipilih.', 'success');
        }
      };
      img.onerror = () => {
        showToast('File gambar tidak bisa diproses.', 'warning');
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processImageFile(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processImageFile(e.dataTransfer.files[0]);
    }
  };

  const handleApplyCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customImageUrl.trim()) return;
    setFormData((prev) => ({ ...prev, image: customImageUrl.trim() }));
    setIsUploadedFromGallery(false);
    showToast('Tautan gambar diterapkan.', 'success');
  };

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      showToast('Nama produk wajib diisi.', 'warning');
      return;
    }

    if (editingProduct) {
      updateProduct(editingProduct.id, formData);
      showToast(`Produk "${formData.name}" sudah diperbarui.`, 'success');
    } else {
      addProduct(formData);
      showToast(`Produk "${formData.name}" sudah ditambahkan.`, 'success');
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4">
      <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-orange-700">
              <Package className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {editingProduct ? 'Ubah produk' : 'Tambah produk'}
              </h3>
              <p className="text-xs text-slate-500">Data katalog dan stok kasir</p>
            </div>
          </div>
          <button
            id="close-add-product-modal"
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Product Name */}
          <div>
            <label className="block font-medium text-slate-700 mb-1">Nama produk</label>
            <input
              id="input-product-name"
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Contoh: Nasi Goreng Spesial, Es Kopi Susu"
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-orange-700 focus:outline-none"
            />
          </div>

          {/* SKU and Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block font-medium text-slate-700 text-xs">
                  Kode SKU / barcode
                </label>
                <button
                  type="button"
                  id="btn-generate-ai-sku"
                  onClick={handleGenerateAISku}
                  disabled={isGeneratingSku || !formData.name.trim()}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-orange-700 hover:text-orange-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  title="Buat kode SKU otomatis"
                >
                  {isGeneratingSku ? (
                    <>
                      <BrandLottieLoader size="xs" variant="indigo" />
                      <span>Membuat...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3 w-3" />
                      <span>Buat otomatis</span>
                    </>
                  )}
                </button>
              </div>

              <div className="relative">
                <input
                  id="input-product-sku"
                  type="text"
                  required
                  value={formData.sku}
                  onChange={(e) => {
                    setFormData({ ...formData, sku: e.target.value });
                    setSkuReason(null);
                  }}
                  placeholder="Contoh: MKN-NSG-01"
                  className="w-full rounded-lg border border-slate-300 bg-white p-2.5 font-mono text-xs uppercase text-slate-900 placeholder:text-slate-400 focus:border-orange-700 focus:outline-none"
                />
                {skuSource && (
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-medium text-orange-700 pointer-events-none">
                    Otomatis
                  </span>
                )}
              </div>

              {skuReason && (
                <div className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[11px] space-y-1.5">
                  <p className="text-slate-700 leading-snug">{skuReason}</p>
                  {skuAlternatives.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-slate-200">
                      <span className="text-[10px] text-slate-500">Pilihan lain:</span>
                      {skuAlternatives.map((alt, i) => (
                        <button
                          key={i}
                          type="button"
                          id={`btn-sku-alt-${i}`}
                          onClick={() => {
                            setFormData((prev) => ({ ...prev, sku: alt }));
                            showToast(`Kode SKU diubah ke "${alt}".`, 'info');
                          }}
                          className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-mono font-semibold text-orange-700 hover:bg-orange-50 cursor-pointer"
                        >
                          {alt}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1 text-xs">Kategori</label>
              <select
                id="select-product-category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:border-orange-700 focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 mt-1">
                Dipakai sebagai awalan kode SKU otomatis.
              </p>
            </div>
          </div>

          {/* Pricing & Stock */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-medium text-slate-700 mb-1 text-[11px]">Harga modal</label>
              <input
                id="input-product-purchase-price"
                type="number"
                min="0"
                step="500"
                required
                value={formData.purchasePrice}
                onChange={(e) => setFormData({ ...formData, purchasePrice: parseFloat(e.target.value) || 0 })}
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 tabular-nums focus:border-orange-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1 text-[11px]">Harga jual</label>
              <input
                id="input-product-selling-price"
                type="number"
                min="0"
                step="500"
                required
                value={formData.sellingPrice}
                onChange={(e) => setFormData({ ...formData, sellingPrice: parseFloat(e.target.value) || 0 })}
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs font-semibold text-orange-700 tabular-nums focus:border-orange-700 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1 text-[11px]">Stok awal</label>
              <input
                id="input-product-stock"
                type="number"
                min="0"
                required
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) || 0 })}
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 tabular-nums focus:border-orange-700 focus:outline-none"
              />
            </div>
            <div>
              <label
                className="block font-medium text-slate-700 mb-1 text-[11px]"
                title="Pengingat muncul jika stok mencapai batas ini"
              >
                Batas stok menipis
              </label>
              <input
                id="input-product-min-stock-alert"
                type="number"
                min="1"
                required
                placeholder="5"
                value={formData.minStockAlert}
                onChange={(e) => setFormData({ ...formData, minStockAlert: parseInt(e.target.value) || 1 })}
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 tabular-nums focus:border-orange-700 focus:outline-none"
              />
            </div>
          </div>

          {/* Image Picker */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 font-semibold text-slate-800">
                <ImageIcon className="h-4 w-4 text-slate-600" />
                <span>Foto produk</span>
              </label>

              <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px]">
                <button
                  type="button"
                  id="tab-image-gallery"
                  onClick={() => setImageTab('gallery')}
                  className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold whitespace-nowrap cursor-pointer ${
                    imageTab === 'gallery'
                      ? 'bg-white text-orange-700 border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  <FolderOpen className="h-3 w-3" />
                  <span>Galeri</span>
                </button>
                <button
                  type="button"
                  id="tab-image-presets"
                  onClick={() => setImageTab('presets')}
                  className={`rounded-md px-2.5 py-1 font-semibold whitespace-nowrap cursor-pointer ${
                    imageTab === 'presets'
                      ? 'bg-white text-orange-700 border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  Contoh
                </button>
                <button
                  type="button"
                  id="tab-image-url"
                  onClick={() => setImageTab('url')}
                  className={`rounded-md px-2.5 py-1 font-semibold whitespace-nowrap cursor-pointer ${
                    imageTab === 'url'
                      ? 'bg-white text-orange-700 border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  Tautan
                </button>
              </div>
            </div>

            <input
              ref={fileInputRef}
              id="product-gallery-file-input"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />

            <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-2.5">
              <img
                src={formData.image}
                alt="Pratinjau produk"
                className="h-14 w-14 rounded-lg border border-slate-200 object-cover shrink-0 bg-slate-100"
                referrerPolicy="no-referrer"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {formData.name || 'Pratinjau foto'}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                  {isUploadedFromGallery ? 'Foto dari perangkat' : 'Gambar terpilih'}
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-orange-700 hover:underline cursor-pointer"
                >
                  <Camera className="h-3 w-3" />
                  <span>Ganti foto</span>
                </button>
              </div>
            </div>

            {imageTab === 'gallery' && (
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex flex-col items-center justify-center rounded-lg border border-dashed p-5 cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-orange-700 bg-orange-50'
                    : 'border-slate-300 bg-white hover:border-orange-400'
                }`}
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 mb-2">
                  <Upload className="h-4 w-4" />
                </div>
                <p className="text-xs font-semibold text-slate-900">
                  Pilih foto dari perangkat
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5 text-center">
                  Atau tarik file gambar ke sini (JPG, PNG, WebP)
                </p>
              </div>
            )}

            {imageTab === 'presets' && (
              <div className="space-y-2">
                <p className="text-[11px] text-slate-500">Pilih gambar contoh:</p>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {presetImages.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setFormData({ ...formData, image: img.url });
                        setIsUploadedFromGallery(false);
                      }}
                      className={`relative aspect-square rounded-lg overflow-hidden border-2 cursor-pointer ${
                        formData.image === img.url
                          ? 'border-orange-700'
                          : 'border-slate-200 opacity-80 hover:opacity-100'
                      }`}
                      title={img.name}
                    >
                      <img
                        src={img.url}
                        alt={img.name}
                        className="h-full w-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      {formData.image === img.url && (
                        <div className="absolute inset-0 bg-orange-700/30 flex items-center justify-center">
                          <CheckCircle2 className="h-4 w-4 text-white" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {imageTab === 'url' && (
              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="https://contoh.com/foto-produk.jpg"
                  value={customImageUrl}
                  onChange={(e) => setCustomImageUrl(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 bg-white p-2 text-xs text-slate-900 focus:border-orange-700 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleApplyCustomUrl}
                  className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                >
                  Pakai
                </button>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              id="submit-product-btn"
              type="submit"
              className="rounded-lg bg-orange-700 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-800 cursor-pointer"
            >
              {editingProduct ? 'Simpan perubahan' : 'Tambah produk'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
