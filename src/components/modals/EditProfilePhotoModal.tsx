import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Upload,
  Check,
  RotateCcw,
  Link2,
  FolderOpen,
  Camera,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  DEFAULT_AVATAR_PRESETS,
  processAvatarImageFile,
  AvatarPreset,
} from '../../utils/avatarUtils';

interface EditProfilePhotoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type TabMode = 'upload' | 'presets' | 'url';

export const EditProfilePhotoModal: React.FC<EditProfilePhotoModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { storeProfile, currentUser, updateStoreProfile, showToast } = useApp();

  const currentActiveAvatar = currentUser?.avatarUrl || storeProfile.avatarUrl;

  const [activeTab, setActiveTab] = useState<TabMode>('upload');
  const [selectedAvatarUrl, setSelectedAvatarUrl] = useState<string>(currentActiveAvatar);
  const [customUrlInput, setCustomUrlInput] = useState<string>('');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [uploadedFileInfo, setUploadedFileInfo] = useState<{
    name: string;
    sizeFormatted: string;
  } | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('Semua');

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedAvatarUrl(currentUser?.avatarUrl || storeProfile.avatarUrl);
      setCustomUrlInput('');
      setUploadedFileInfo(null);
      setActiveTab('upload');
    }
  }, [isOpen, currentUser, storeProfile]);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      processAvatarImageFile(
        file,
        (dataUrl, info) => {
          setSelectedAvatarUrl(dataUrl);
          setUploadedFileInfo(info);
          showToast(`Foto "${info.name}" berhasil dipilih.`, 'success');
        },
        (errorMsg) => {
          showToast(errorMsg, 'warning');
        }
      );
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
      const file = e.dataTransfer.files[0];
      processAvatarImageFile(
        file,
        (dataUrl, info) => {
          setSelectedAvatarUrl(dataUrl);
          setUploadedFileInfo(info);
          showToast(`Foto "${info.name}" berhasil diunggah.`, 'success');
        },
        (errorMsg) => {
          showToast(errorMsg, 'warning');
        }
      );
    }
  };

  const handleApplyUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const url = customUrlInput.trim();
    if (!url) {
      showToast('Masukkan tautan foto yang valid.', 'warning');
      return;
    }
    setSelectedAvatarUrl(url);
    setUploadedFileInfo(null);
    showToast('Tautan foto diterapkan.', 'info');
  };

  const handleSelectPreset = (preset: AvatarPreset) => {
    setSelectedAvatarUrl(preset.url);
    setUploadedFileInfo(null);
  };

  const handleSave = () => {
    if (!selectedAvatarUrl) {
      showToast('Pilih atau unggah foto dulu.', 'warning');
      return;
    }

    updateStoreProfile({
      avatarUrl: selectedAvatarUrl,
    });

    showToast('Foto profil sudah diperbarui.', 'success');
    onClose();
  };

  const handleResetToDefault = () => {
    const defaultPreset = DEFAULT_AVATAR_PRESETS[0];
    setSelectedAvatarUrl(defaultPreset.url);
    setUploadedFileInfo(null);
    showToast('Foto dikembalikan ke bawaan.', 'info');
  };

  const filteredPresets =
    categoryFilter === 'Semua'
      ? DEFAULT_AVATAR_PRESETS
      : DEFAULT_AVATAR_PRESETS.filter((p) =>
          p.category.toLowerCase().includes(categoryFilter.toLowerCase())
        );

  const isCustomUploaded = selectedAvatarUrl.startsWith('data:image');
  const isChanged = selectedAvatarUrl !== currentActiveAvatar;

  return (
    <div
      id="edit-profile-photo-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-indigo-700">
              <Camera className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Foto profil</h2>
              <p className="text-xs text-slate-500">
                Unggah dari perangkat, pilih contoh, atau tempel tautan gambar.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="relative shrink-0">
              <img
                src={selectedAvatarUrl}
                alt="Pratinjau foto profil"
                className="h-20 w-20 rounded-full border border-slate-200 object-cover"
                referrerPolicy="no-referrer"
              />
              <button
                type="button"
                onClick={() => {
                  setActiveTab('upload');
                  fileInputRef.current?.click();
                }}
                className="absolute bottom-0 right-0 rounded-full border border-white bg-indigo-700 p-1.5 text-white hover:bg-indigo-800 cursor-pointer"
                title="Ganti dari galeri"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="text-center sm:text-left flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h3 className="font-bold text-sm text-slate-900 truncate">
                  {currentUser?.fullName || storeProfile.owner}
                </h3>
                <span className="text-slate-300">·</span>
                <span className="text-xs font-medium text-indigo-700">
                  {currentUser?.role === 'cashier' ? 'Kasir' : 'Pemilik'}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5 truncate">
                {storeProfile.name} · {storeProfile.branch}
              </p>

              <div className="mt-2 flex flex-wrap items-center justify-center sm:justify-start gap-2 text-[11px]">
                <span className="text-slate-600">
                  {isCustomUploaded
                    ? `Foto dari perangkat${uploadedFileInfo ? ` (${uploadedFileInfo.sizeFormatted})` : ''}`
                    : 'Gambar bawaan'}
                </span>
                {isChanged && (
                  <>
                    <span className="text-slate-300">·</span>
                    <span className="font-semibold text-amber-700">Belum disimpan</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('upload')}
              className={`flex-1 flex items-center justify-center gap-1.5 rounded-md py-1.5 cursor-pointer ${
                activeTab === 'upload'
                  ? 'bg-white text-indigo-700 border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900 border border-transparent'
              }`}
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span>Unggah</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('presets')}
              className={`flex-1 rounded-md py-1.5 cursor-pointer ${
                activeTab === 'presets'
                  ? 'bg-white text-indigo-700 border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900 border border-transparent'
              }`}
            >
              Pilihan foto
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('url')}
              className={`flex-1 flex items-center justify-center gap-1.5 rounded-md py-1.5 cursor-pointer ${
                activeTab === 'url'
                  ? 'bg-white text-indigo-700 border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900 border border-transparent'
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>Tautan</span>
            </button>
          </div>

          {activeTab === 'upload' && (
            <div className="space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFileChange}
                className="hidden"
                id="avatar-file-input"
              />

              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center cursor-pointer transition-colors ${
                  isDragging
                    ? 'border-indigo-700 bg-indigo-50'
                    : 'border-slate-300 bg-slate-50 hover:border-indigo-400 hover:bg-white'
                }`}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 mb-3">
                  <Upload className="h-5 w-5" />
                </div>
                <h4 className="text-sm font-semibold text-slate-900">
                  Pilih foto dari HP atau komputer
                </h4>
                <p className="text-xs text-slate-500 mt-1 max-w-xs">
                  Klik kotak ini atau tarik file gambar ke sini (JPG, PNG, WebP, GIF).
                </p>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="mt-4 flex items-center gap-1.5 rounded-lg bg-indigo-700 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-800 cursor-pointer"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  <span>Buka galeri</span>
                </button>
              </div>

              {uploadedFileInfo && (
                <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span className="font-semibold truncate">{uploadedFileInfo.name}</span>
                    <span className="text-emerald-700 shrink-0 tabular-nums">
                      ({uploadedFileInfo.sizeFormatted})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs font-semibold text-emerald-800 underline shrink-0 ml-2 cursor-pointer"
                  >
                    Ganti
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'presets' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {['Semua', 'Pria', 'Wanita', 'Barista', 'Kuliner', 'Retail'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded-lg border px-2.5 py-1 font-medium cursor-pointer ${
                      categoryFilter === cat
                        ? 'border-indigo-700 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-56 overflow-y-auto p-1">
                {filteredPresets.map((preset) => {
                  const isSelected = selectedAvatarUrl === preset.url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={`relative flex flex-col items-center rounded-xl border p-2.5 cursor-pointer ${
                        isSelected
                          ? 'border-indigo-700 bg-indigo-50/50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="relative">
                        <img
                          src={preset.url}
                          alt={preset.name}
                          className="h-14 w-14 rounded-full object-cover border border-slate-200"
                          referrerPolicy="no-referrer"
                        />
                        {isSelected && (
                          <span className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-indigo-700 text-white ring-2 ring-white">
                            <Check className="h-3 w-3 stroke-[3]" />
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-semibold text-slate-900 mt-2 text-center truncate w-full">
                        {preset.name}
                      </span>
                      <span className="text-[10px] text-slate-500 text-center">
                        {preset.category}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'url' && (
            <form onSubmit={handleApplyUrl} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tautan gambar (URL)
                </label>
                <input
                  type="url"
                  placeholder="https://contoh.com/foto-profil.jpg"
                  value={customUrlInput}
                  onChange={(e) => setCustomUrlInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-700 focus:outline-none"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Pastikan tautan bisa dibuka publik dan berformat JPG, PNG, atau WebP.
                </p>
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Pakai tautan ini</span>
              </button>
            </form>
          )}

          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>Foto disimpan pada profil toko dan tampil di seluruh halaman aplikasi.</span>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          <button
            type="button"
            onClick={handleResetToDefault}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-red-700 self-start sm:self-auto cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Kembalikan bawaan</span>
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 rounded-lg bg-indigo-700 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-800 cursor-pointer"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Simpan</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
