import React, { useState, useEffect } from 'react';
import {
  X,
  Plus,
  Edit2,
  Tag,
  Palette,
  Layers,
  Utensils,
  Coffee,
  Cookie,
  ShoppingBag,
  Gift,
  Package,
  Check,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CategoryItem } from '../../types';

interface AddCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingCategory?: CategoryItem | null;
}

const COLOR_PRESETS = [
  { name: 'Indigo', hex: '#4338ca' },
  { name: 'Hijau', hex: '#059669' },
  { name: 'Kuning', hex: '#d97706' },
  { name: 'Oranye', hex: '#ea580c' },
  { name: 'Ungu', hex: '#7c3aed' },
  { name: 'Merah', hex: '#e11d48' },
  { name: 'Biru laut', hex: '#0891b2' },
  { name: 'Abu-abu', hex: '#475569' },
];

const ICON_PRESETS = [
  { name: 'Utensils', label: 'Makanan', icon: Utensils },
  { name: 'Coffee', label: 'Minuman', icon: Coffee },
  { name: 'Cookie', label: 'Camilan', icon: Cookie },
  { name: 'ShoppingBag', label: 'Sembako', icon: ShoppingBag },
  { name: 'Gift', label: 'Paket', icon: Gift },
  { name: 'Package', label: 'Barang', icon: Package },
];

export const AddCategoryModal: React.FC<AddCategoryModalProps> = ({
  isOpen,
  onClose,
  editingCategory,
}) => {
  const { addCategory, updateCategory } = useApp();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#4338ca');
  const [iconName, setIconName] = useState('Package');
  const [bannerImage, setBannerImage] = useState('');

  useEffect(() => {
    if (editingCategory) {
      setName(editingCategory.name);
      setDescription(editingCategory.description || '');
      setColor(editingCategory.color || '#4338ca');
      setIconName(editingCategory.iconName || 'Package');
      setBannerImage(editingCategory.bannerImage || '');
    } else {
      setName('');
      setDescription('');
      setColor('#4338ca');
      setIconName('Package');
      setBannerImage('');
    }
  }, [editingCategory, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingCategory) {
      updateCategory(editingCategory.id, {
        name: name.trim(),
        description: description.trim(),
        color,
        iconName,
        bannerImage: bannerImage.trim() || undefined,
      });
    } else {
      addCategory({
        name: name.trim(),
        description: description.trim(),
        color,
        iconName,
        bannerImage: bannerImage.trim() || undefined,
      });
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 space-y-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-lg text-white"
              style={{ backgroundColor: color }}
            >
              <Tag className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                {editingCategory ? 'Ubah kategori' : 'Tambah kategori'}
              </h3>
              <p className="text-[11px] text-slate-500">
                Kelompokkan produk agar lebih mudah dicari
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Nama kategori <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: Minuman Dingin, Kopi, Makanan Ringan"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Keterangan singkat (opsional)
            </label>
            <textarea
              rows={2}
              placeholder="Catatan singkat untuk kategori ini"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-2">
              <Palette className="h-3.5 w-3.5 text-slate-500" />
              <span>Warna penanda</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {COLOR_PRESETS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setColor(c.hex)}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer ${
                    color === c.hex
                      ? 'ring-2 ring-offset-2 ring-slate-900'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.hex }}
                  title={c.name}
                >
                  {color === c.hex && <Check className="h-3.5 w-3.5 text-white stroke-[3]" />}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-2">
              <Layers className="h-3.5 w-3.5 text-slate-500" />
              <span>Ikon</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {ICON_PRESETS.map((item) => {
                const IconComponent = item.icon;
                const isSelected = iconName === item.name;
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setIconName(item.name)}
                    className={`flex items-center gap-2 rounded-lg border p-2 text-xs font-medium cursor-pointer ${
                      isSelected
                        ? 'border-indigo-700 bg-indigo-50 text-indigo-700 font-semibold'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <IconComponent className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-lg bg-indigo-700 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-800 cursor-pointer"
            >
              {editingCategory ? <Edit2 className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              <span>{editingCategory ? 'Simpan' : 'Tambah'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
