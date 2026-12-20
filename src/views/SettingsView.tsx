import React, { useState, useEffect } from 'react';
import {
  Store,
  User,
  Save,
  CheckCircle2,
  Image as ImageIcon,
  RotateCcw,
  HardDrive,
  Download,
  Upload,
  ChevronRight,
  ShieldCheck,
  Bluetooth,
  Zap,
  Sliders,
  Power,
  RefreshCw,
  BluetoothSearching,
  Key,
  Lock,
  Unlock,
  Check,
  ExternalLink,
  Smartphone,
  Bell,
  Volume2,
  WifiOff,
  Cloud,
  LogOut,
  Camera,
  FolderOpen,
  Mail,
  Server,
  AlertCircle,
  Landmark,
  FileSpreadsheet,
  Phone,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { checkEmailServiceStatus, testSmtpConnection, EmailServiceStatus } from '../utils/emailService';
import {
  bluetoothPrinter,
  BluetoothPrinterState,
} from '../utils/bluetoothPrinter';
import { BluetoothPrinterModal } from '../components/modals/BluetoothPrinterModal';
import { soundManager, requestNativeNotificationPermission, sendBrowserNotification } from '../utils/soundAlert';
import { DEFAULT_AVATAR_PRESETS, processAvatarImageFile } from '../utils/avatarUtils';
import { LicenseManager } from '../utils/licenseManager';
import { StoreBankAccountSettings } from '../components/settings/StoreBankAccountSettings';
import { StoreBankAccount } from '../types';

export const SettingsView: React.FC = () => {
  const {
    storeProfile,
    updateStoreProfile,
    cashierName,
    setCashierName,
    setCurrentTab,
    exportBackupJson,
    showToast,
    currentLicense,
    activateLicenseKey,
    setIsPwaInstallModalOpen,
    setIsEditProfilePhotoModalOpen,
    lockDurationMinutes,
    setLockDurationMinutes,
    lockAppNow,
    currentUser,
    logoutUser,
    formatCurrency,
  } = useApp();

  const avatarFileInputRef = React.useRef<HTMLInputElement>(null);
  const [isDraggingAvatar, setIsDraggingAvatar] = useState(false);
  const [avatarUploadInfo, setAvatarUploadInfo] = useState<{ name: string; sizeFormatted: string } | null>(null);

  const [formData, setFormData] = useState({
    name: storeProfile.name,
    branch: storeProfile.branch,
    owner: storeProfile.owner,
    phone: storeProfile.phone,
    address: storeProfile.address,
    taxRate: storeProfile.taxRate * 100,
    avatarUrl: storeProfile.avatarUrl,
  });

  useEffect(() => {
    setFormData((prev) => ({
      ...prev,
      avatarUrl: storeProfile.avatarUrl,
    }));
  }, [storeProfile.avatarUrl]);

  const [bankAccounts, setBankAccounts] = useState<StoreBankAccount[]>(() => {
    return storeProfile.bankAccounts && storeProfile.bankAccounts.length > 0
      ? storeProfile.bankAccounts
      : [
          {
            id: 'BANK-001',
            bankName: 'BCA',
            accountNumber: '8830-1928-33',
            accountHolder: `${storeProfile.owner || 'BUDI SANTOSO'} / ${storeProfile.name || 'TOKO 2R'}`,
            isDefault: true,
            notes: 'BCA Prioritas Cabang Melawai',
          },
          {
            id: 'BANK-002',
            bankName: 'BRI',
            accountNumber: '0206-01-002849-50-8',
            accountHolder: storeProfile.name || 'TOKO 2R MAJU BERSAMA',
            isDefault: false,
            notes: 'BRI BritAma Bisnis',
          },
          {
            id: 'BANK-003',
            bankName: 'Mandiri',
            accountNumber: '137-00-1928374-1',
            accountHolder: storeProfile.owner || 'BUDI SANTOSO',
            isDefault: false,
            notes: 'Rekening Operasional Toko',
          },
        ];
  });

  useEffect(() => {
    if (storeProfile.bankAccounts && storeProfile.bankAccounts.length > 0) {
      setBankAccounts(storeProfile.bankAccounts);
    }
  }, [storeProfile.bankAccounts]);

  const handleBankAccountsChange = (updatedAccounts: StoreBankAccount[]) => {
    setBankAccounts(updatedAccounts);
    updateStoreProfile({
      bankAccounts: updatedAccounts,
    });
  };

  const handleAvatarFileUpload = (file: File) => {
    processAvatarImageFile(
      file,
      (dataUrl, info) => {
        setFormData((prev) => ({ ...prev, avatarUrl: dataUrl }));
        setAvatarUploadInfo(info);
        showToast(`Foto "${info.name}" (${info.sizeFormatted}) siap digunakan.`, 'success');
      },
      (errorMsg) => {
        showToast(errorMsg, 'warning');
      }
    );
  };

  const [currentCashier, setCurrentCashier] = useState(cashierName);
  const [isBtModalOpen, setIsBtModalOpen] = useState(false);
  const [btState, setBtState] = useState<BluetoothPrinterState>(
    bluetoothPrinter.getState()
  );

  const [activationKeyInput, setActivationKeyInput] = useState('');
  const [isActivating, setIsActivating] = useState(false);
  const [tierPricing, setTierPricing] = useState(() => LicenseManager.getTierPricing());

  useEffect(() => {
    const syncPricing = () => {
      setTierPricing(LicenseManager.getTierPricing());
    };
    syncPricing();
    window.addEventListener('storage', syncPricing);
    return () => window.removeEventListener('storage', syncPricing);
  }, []);

  const [smtpStatus, setSmtpStatus] = useState<EmailServiceStatus | null>(null);
  const [isTestingSmtp, setIsTestingSmtp] = useState(false);
  const [testEmailTarget, setTestEmailTarget] = useState(currentUser?.email || '');
  const [smtpTestResult, setSmtpTestResult] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    checkEmailServiceStatus().then((status) => setSmtpStatus(status));
  }, []);

  const handleTestSmtp = async () => {
    setIsTestingSmtp(true);
    setSmtpTestResult(null);
    try {
      const res = await testSmtpConnection(testEmailTarget.trim() || undefined);
      setSmtpTestResult({
        success: res.success,
        message: res.message || (res.success ? 'Koneksi email berhasil dicek.' : 'Koneksi email gagal.'),
      });
      if (res.success) {
        showToast('Koneksi server email berhasil.', 'success');
      } else {
        showToast(res.message || 'Gagal terhubung ke server email.', 'warning');
      }
    } catch {
      setSmtpTestResult({
        success: false,
        message: 'Tidak bisa menghubungi layanan tes email.',
      });
    } finally {
      setIsTestingSmtp(false);
    }
  };

  const handleActivateLicense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activationKeyInput.trim()) {
      showToast('Masukkan nomor serial lisensi dulu.', 'warning');
      return;
    }
    setIsActivating(true);
    setTimeout(() => {
      const res = activateLicenseKey(activationKeyInput.trim());
      setIsActivating(false);
      if (res.success) {
        setActivationKeyInput('');
      }
    }, 600);
  };

  useEffect(() => {
    const unsubscribe = bluetoothPrinter.subscribe((state) => {
      setBtState(state);
    });
    return () => unsubscribe();
  }, []);

  const handleQuickBackup = () => {
    const backupObj = exportBackupJson();
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backupObj, null, 2));
    const now = new Date();
    const filename = `DelPOS_Backup_${storeProfile.name.replace(/\s+/g, '_')}_${now.toISOString().slice(0, 10)}.json`;

    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', filename);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    showToast(`File cadangan "${filename}" berhasil diunduh.`, 'success');
  };

  const handleConnectBt = async () => {
    const res = await bluetoothPrinter.connect();
    if (res.success) {
      showToast(res.message, 'success');
    } else {
      showToast(res.message, 'warning');
    }
  };

  const handleDisconnectBt = () => {
    bluetoothPrinter.disconnect();
    showToast('Printer Bluetooth diputus.', 'info');
  };

  const handleTestPrintBt = async () => {
    const res = await bluetoothPrinter.printTest(storeProfile);
    if (res.success) {
      showToast(res.message, 'success');
    } else {
      showToast(res.message, 'error');
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateStoreProfile({
      name: formData.name,
      branch: formData.branch,
      owner: formData.owner,
      phone: formData.phone,
      address: formData.address,
      taxRate: formData.taxRate / 100,
      avatarUrl: formData.avatarUrl,
      bankAccounts,
    });
    setCashierName(currentCashier);
    showToast('Pengaturan toko dan kasir sudah disimpan.', 'success');
  };

  return (
    <div id="settings-view" className="space-y-5 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#15171C] p-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Pengaturan</h1>
          <p className="text-xs text-slate-600 dark:text-zinc-300 mt-0.5">
            Atur profil toko, rekening transfer, printer struk, keamanan, dan cadangan data.
          </p>
        </div>

        <button
          type="button"
          onClick={handleQuickBackup}
          className="flex items-center gap-2 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-700 whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Unduh cadangan JSON</span>
        </button>
      </div>

      {/* Quick Jump Links */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        <a
          href="#settings-store-identity"
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#15171C] px-3 py-1.5 font-medium text-slate-800 dark:text-zinc-200 hover:border-indigo-300 dark:hover:border-indigo-500/60 hover:text-indigo-700 dark:hover:text-indigo-300 whitespace-nowrap shrink-0"
        >
          <Store className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
          <span>Profil toko</span>
        </a>
        <a
          href="#settings-bank-accounts"
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#15171C] px-3 py-1.5 font-medium text-slate-800 dark:text-zinc-200 hover:border-indigo-300 dark:hover:border-indigo-500/60 hover:text-indigo-700 dark:hover:text-indigo-300 whitespace-nowrap shrink-0"
        >
          <Landmark className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
          <span>Rekening bank ({bankAccounts.length})</span>
        </a>
        <a
          href="#settings-cashier-tax"
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#15171C] px-3 py-1.5 font-medium text-slate-800 dark:text-zinc-200 hover:border-indigo-300 dark:hover:border-indigo-500/60 hover:text-indigo-700 dark:hover:text-indigo-300 whitespace-nowrap shrink-0"
        >
          <User className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
          <span>Kasir dan pajak</span>
        </a>
        <a
          href="#settings-printer"
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#15171C] px-3 py-1.5 font-medium text-slate-800 dark:text-zinc-200 hover:border-indigo-300 dark:hover:border-indigo-500/60 hover:text-indigo-700 dark:hover:text-indigo-300 whitespace-nowrap shrink-0"
        >
          <Bluetooth className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
          <span>Printer</span>
        </a>
        <a
          href="#settings-security-lock"
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#15171C] px-3 py-1.5 font-medium text-slate-800 dark:text-zinc-200 hover:border-indigo-300 dark:hover:border-indigo-500/60 hover:text-indigo-700 dark:hover:text-indigo-300 whitespace-nowrap shrink-0"
        >
          <Lock className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
          <span>Kunci layar</span>
        </a>
      </div>

      {/* Bluetooth Printer Card */}
      <div id="settings-printer" className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-indigo-700">
              <Bluetooth className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Printer struk Bluetooth
                </h3>
                <span className="text-slate-300">·</span>
                <span
                  className={`text-xs font-medium ${
                    btState.isConnected
                      ? 'text-emerald-700'
                      : btState.error
                      ? 'text-red-700'
                      : 'text-slate-500'
                  }`}
                >
                  {btState.isConnected
                    ? 'Terhubung'
                    : btState.error
                    ? 'Perlu dicek'
                    : 'Belum terhubung'}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                {btState.isConnected
                  ? `Aktif: ${btState.deviceName || 'Printer thermal'} (${btState.paperWidth})`
                  : 'Hubungkan printer thermal 58mm atau 80mm untuk cetak struk langsung.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {btState.isConnected ? (
              <>
                <button
                  type="button"
                  onClick={handleTestPrintBt}
                  disabled={btState.isPrinting}
                  className="flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-800 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>Tes cetak</span>
                </button>
                <button
                  type="button"
                  onClick={handleDisconnectBt}
                  className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 whitespace-nowrap cursor-pointer"
                >
                  <Power className="h-3.5 w-3.5" />
                  <span>Putus</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleConnectBt}
                disabled={btState.isConnecting}
                className="flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-800 disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                {btState.isConnecting ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    <span>Mencari...</span>
                  </>
                ) : (
                  <>
                    <BluetoothSearching className="h-3.5 w-3.5" />
                    <span>Hubungkan</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsBtModalOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              <Sliders className="h-3.5 w-3.5 text-slate-500" />
              <span>Panduan</span>
            </button>
          </div>
        </div>

        {btState.error && !btState.isConnected && (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
            <p className="leading-snug">{btState.error}</p>
            <button
              type="button"
              onClick={() => setIsBtModalOpen(true)}
              className="text-xs font-semibold text-red-700 underline shrink-0 hover:text-red-900 cursor-pointer"
            >
              Lihat solusi
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3">
            <span className="text-xs font-medium text-slate-700">Lebar kertas</span>
            <div className="flex rounded-md border border-slate-200 bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => bluetoothPrinter.setPaperWidth('58mm')}
                className={`rounded px-2.5 py-1 font-semibold tabular-nums cursor-pointer ${
                  btState.paperWidth === '58mm'
                    ? 'bg-white text-indigo-700 border border-slate-200'
                    : 'text-slate-600 border border-transparent'
                }`}
              >
                58 mm
              </button>
              <button
                type="button"
                onClick={() => bluetoothPrinter.setPaperWidth('80mm')}
                className={`rounded px-2.5 py-1 font-semibold tabular-nums cursor-pointer ${
                  btState.paperWidth === '80mm'
                    ? 'bg-white text-indigo-700 border border-slate-200'
                    : 'text-slate-600 border border-transparent'
                }`}
              >
                80 mm
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div>
              <p className="text-xs font-medium text-slate-700">Cetak otomatis</p>
              <p className="text-[11px] text-slate-500">Langsung cetak saat bayar selesai</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={btState.autoPrintOnCheckout}
                onChange={(e) => bluetoothPrinter.setAutoPrintOnCheckout(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-300 rounded-full peer peer-checked:bg-indigo-700 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all" />
            </label>
          </div>
        </div>
      </div>

      {/* Integrations Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-indigo-700">
              <FileSpreadsheet className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Google Spreadsheet</h3>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Catat transaksi, produk, dan biaya secara otomatis ke Google Sheets.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCurrentTab('google_apps_script')}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
          >
            <span>Buka pengaturan Sheets</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-indigo-700">
              <HardDrive className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Cadangan dan jadwal</h3>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Atur jadwal cadangan ke Google Drive atau pulihkan data dari file JSON.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCurrentTab('backup')}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
          >
            <Cloud className="h-3.5 w-3.5" />
            <span>Kelola cadangan</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* License Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-indigo-700">
              <Key className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-slate-900">Lisensi aplikasi</h3>
                <span className="text-slate-300">·</span>
                <span className="text-xs font-semibold text-indigo-700">
                  {currentLicense.tier}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Data toko Anda disimpan terpisah dari akun toko lain.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 shrink-0">
            <ShieldCheck className="h-4 w-4" />
            <span>{currentLicense.status === 'ACTIVE' ? 'Aktif' : currentLicense.status}</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
            <span className="block text-[11px] text-slate-500">Status</span>
            <span className="font-semibold text-slate-900">
              {currentLicense.status === 'ACTIVE' ? 'Terverifikasi' : currentLicense.status}
            </span>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
            <span className="block text-[11px] text-slate-500">Masa berlaku</span>
            <span className="font-semibold text-slate-900 tabular-nums">
              {currentLicense.expiresAt === null
                ? 'Permanen'
                : new Date(currentLicense.expiresAt).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
            </span>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
            <span className="block text-[11px] text-slate-500">Batas penggunaan</span>
            <span className="font-semibold text-slate-900 tabular-nums">
              {currentLicense.maxCashiers > 100
                ? 'Kasir tanpa batas'
                : `Maks. ${currentLicense.maxCashiers} kasir`}{' '}
              ·{' '}
              {currentLicense.maxProducts > 10000
                ? 'Produk tanpa batas'
                : `${currentLicense.maxProducts} produk`}
            </span>
          </div>
        </div>

        {/* Package Pricing */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-900">Pilihan paket lisensi</span>
            <span className="text-[11px] text-slate-500">Harga resmi terbaru</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                tier: 'STARTER',
                name: 'Starter',
                period: '6 bulan',
                price: tierPricing.STARTER,
                cashiers: '2 kasir',
                products: '1.000 produk',
                highlight: false,
              },
              {
                tier: 'PRO',
                name: 'Pro',
                period: '1 tahun',
                price: tierPricing.PRO,
                cashiers: '10 kasir',
                products: '10.000 produk',
                highlight: true,
              },
              {
                tier: 'ENTERPRISE',
                name: 'Enterprise',
                period: 'Permanen',
                price: tierPricing.ENTERPRISE,
                cashiers: 'Kasir tanpa batas',
                products: 'Produk tanpa batas',
                highlight: false,
              },
            ].map((pkg) => (
              <div
                key={pkg.tier}
                className={`flex flex-col justify-between rounded-lg border p-3.5 text-xs ${
                  pkg.highlight
                    ? 'border-indigo-300 bg-indigo-50/40'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{pkg.name}</span>
                    <span className="text-[11px] text-slate-500">{pkg.period}</span>
                  </div>
                  <p className="text-base font-bold text-slate-900 tabular-nums mt-1">
                    {formatCurrency(pkg.price)}
                  </p>
                  <p className="text-[11px] text-slate-600 mt-1">
                    {pkg.cashiers} · {pkg.products}
                  </p>
                </div>

                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Halo Admin DelPOS,\n\nSaya ingin memesan paket *${pkg.name}* seharga *${formatCurrency(pkg.price)}* untuk toko *${currentLicense.businessName || storeProfile.name}*.\n\nMohon info cara pembayaran dan aktivasinya. Terima kasih.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Phone className="h-3 w-3 text-slate-500" />
                  <span>Pesan via WhatsApp</span>
                  <ExternalLink className="h-2.5 w-2.5 text-slate-400" />
                </a>
              </div>
            ))}
          </div>
        </div>

        {/* Activate Key */}
        <form onSubmit={handleActivateLicense} className="space-y-2 border-t border-slate-100 pt-4">
          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
            <Unlock className="h-3.5 w-3.5 text-slate-500" />
            <span>Aktivasi atau perpanjang serial lisensi</span>
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              placeholder="Masukkan nomor serial lisensi"
              value={activationKeyInput}
              onChange={(e) => setActivationKeyInput(e.target.value.toUpperCase())}
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-semibold text-slate-900 placeholder:text-slate-400 focus:border-indigo-700 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isActivating}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isActivating ? 'Memeriksa...' : 'Aktifkan'}
            </button>
          </div>
        </form>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {/* Store Identity */}
        <div id="settings-store-identity" className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Store className="h-4 w-4 text-slate-600" />
            <h3 className="text-sm font-bold text-slate-900">Profil toko</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nama usaha</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:border-indigo-700 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Cabang</label>
              <input
                type="text"
                value={formData.branch}
                onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:border-indigo-700 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nama pemilik</label>
              <input
                type="text"
                value={formData.owner}
                onChange={(e) => setFormData({ ...formData, owner: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:border-indigo-700 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Telepon / WhatsApp</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:border-indigo-700 focus:outline-none"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Alamat toko</label>
              <textarea
                rows={2}
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:border-indigo-700 focus:outline-none"
                required
              />
            </div>
          </div>
        </div>

        {/* Owner Avatar */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-indigo-700">
                <Camera className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Foto profil</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Unggah dari galeri perangkat atau pilih gambar bawaan.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsEditProfilePhotoModalOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap self-start sm:self-auto cursor-pointer"
            >
              <ImageIcon className="h-3.5 w-3.5 text-slate-500" />
              <span>Buka pilihan foto</span>
            </button>
          </div>

          <input
            ref={avatarFileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                handleAvatarFileUpload(e.target.files[0]);
              }
            }}
            className="hidden"
            id="settings-avatar-file-input"
          />

          <div className="flex flex-col md:flex-row items-start md:items-center gap-5">
            <div className="relative shrink-0">
              <img
                src={formData.avatarUrl}
                alt="Foto profil pemilik"
                className="h-20 w-20 rounded-full border border-slate-200 object-cover"
                referrerPolicy="no-referrer"
              />
              <button
                type="button"
                onClick={() => avatarFileInputRef.current?.click()}
                className="absolute bottom-0 right-0 rounded-full border border-white bg-indigo-700 p-1.5 text-white hover:bg-indigo-800 cursor-pointer"
                title="Pilih foto dari perangkat"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex-1 space-y-3 w-full">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => avatarFileInputRef.current?.click()}
                  className="flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-800 whitespace-nowrap cursor-pointer"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  <span>Unggah foto</span>
                </button>

                {formData.avatarUrl.startsWith('data:image') && (
                  <button
                    type="button"
                    onClick={() => {
                      setFormData({ ...formData, avatarUrl: DEFAULT_AVATAR_PRESETS[0].url });
                      setAvatarUploadInfo(null);
                      showToast('Foto dikembalikan ke bawaan.', 'info');
                    }}
                    className="flex items-center gap-1 px-2.5 py-2 text-xs font-semibold text-red-700 hover:text-red-800 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Reset foto</span>
                  </button>
                )}
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingAvatar(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setIsDraggingAvatar(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingAvatar(false);
                  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                    handleAvatarFileUpload(e.dataTransfer.files[0]);
                  }
                }}
                onClick={() => avatarFileInputRef.current?.click()}
                className={`flex items-center justify-between rounded-lg border border-dashed p-3 cursor-pointer ${
                  isDraggingAvatar
                    ? 'border-indigo-700 bg-indigo-50'
                    : 'border-slate-300 bg-slate-50 hover:border-indigo-400'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Upload className="h-4 w-4 text-slate-500 shrink-0" />
                  <span className="text-xs text-slate-600 truncate">
                    {avatarUploadInfo
                      ? `Terpilih: ${avatarUploadInfo.name} (${avatarUploadInfo.sizeFormatted})`
                      : 'Tarik file gambar ke sini (JPG, PNG, WebP)'}
                  </span>
                </div>
                <span className="text-xs font-semibold text-indigo-700 shrink-0 ml-2">Pilih</span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3 space-y-2">
            <p className="text-xs font-medium text-slate-700">Pilihan foto cepat</p>
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {DEFAULT_AVATAR_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setFormData({ ...formData, avatarUrl: preset.url });
                    setAvatarUploadInfo(null);
                  }}
                  className={`relative shrink-0 rounded-full cursor-pointer ${
                    formData.avatarUrl === preset.url
                      ? 'ring-2 ring-indigo-700 ring-offset-2'
                      : 'opacity-75 hover:opacity-100 ring-1 ring-slate-200'
                  }`}
                  title={preset.name}
                >
                  <img
                    src={preset.url}
                    alt={preset.name}
                    className="h-10 w-10 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  {formData.avatarUrl === preset.url && (
                    <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-indigo-700 text-white ring-1 ring-white">
                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Store Bank Accounts */}
        <StoreBankAccountSettings
          bankAccounts={bankAccounts}
          onChange={handleBankAccountsChange}
          storeName={formData.name}
          storeOwner={formData.owner}
          showToast={showToast}
        />

        {/* Cashier & Tax */}
        <div id="settings-cashier-tax" className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <User className="h-4 w-4 text-slate-600" />
            <h3 className="text-sm font-bold text-slate-900">Kasir dan pajak</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Nama kasir aktif</label>
              <input
                type="text"
                value={currentCashier}
                onChange={(e) => setCurrentCashier(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:border-indigo-700 focus:outline-none"
                required
              />
              <p className="text-[11px] text-slate-500 mt-1">Muncul pada struk belanja pelanggan.</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tarif pajak (%)</label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  max="50"
                  step="0.1"
                  value={formData.taxRate}
                  onChange={(e) => setFormData({ ...formData, taxRate: parseFloat(e.target.value) || 0 })}
                  className="w-full rounded-lg border border-slate-300 bg-white p-2.5 pr-8 text-xs text-slate-900 tabular-nums focus:border-indigo-700 focus:outline-none"
                  required
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500">%</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">Isi 0 jika tidak memakai pajak, atau 10 untuk PPN/PB1.</p>
            </div>
          </div>
        </div>

        {/* Install App Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-indigo-700">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Pasang di perangkat (PWA)</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Tambahkan ke layar utama HP atau komputer supaya bisa dibuka seperti aplikasi biasa.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsPwaInstallModalOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap self-start sm:self-auto cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Cara pasang</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>Ikon di layar utama</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Langsung terbuka layar penuh tanpa bilah alamat browser.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <WifiOff className="h-3.5 w-3.5 text-slate-600" />
                <span>Tetap cepat dibuka</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Tampilan utama disimpan sementara agar tetap ringan saat sinyal lemah.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <ShieldCheck className="h-3.5 w-3.5 text-slate-600" />
                <span>Terpisah per perangkat</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Data sementara disimpan rapi di masing-masing browser kasir.
              </p>
            </div>
          </div>
        </div>

        {/* Notifications & Sound */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-indigo-700">
                <Bell className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Suara dan notifikasi</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Uji bunyi penanda saat transaksi selesai atau ada pesanan baru masuk.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  soundManager.playSuccessChime();
                  showToast('Suara notifikasi sudah diputar.', 'success');
                }}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
              >
                <Volume2 className="h-3.5 w-3.5 text-slate-600" />
                <span>Tes suara</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  const granted = await requestNativeNotificationPermission();
                  if (granted) {
                    sendBrowserNotification('Notifikasi DelPOS Aktif', {
                      body: 'Pemberitahuan transaksi dan pesanan sudah siap.',
                    });
                    soundManager.playSuccessChime();
                    showToast('Notifikasi browser diaktifkan.', 'success');
                  } else {
                    showToast('Izin notifikasi ditolak browser.', 'warning');
                  }
                }}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
              >
                <Bell className="h-3.5 w-3.5 text-slate-600" />
                <span>Aktifkan notifikasi</span>
              </button>
            </div>
          </div>

          <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600">
            <li><strong className="text-slate-800">Transaksi selesai:</strong> Menampilkan ringkasan pembayaran dan tombol cetak struk.</li>
            <li><strong className="text-slate-800">Pesanan baru dari QR:</strong> Membunyikan tanda saat ada pesanan masuk ke antrian.</li>
            <li><strong className="text-slate-800">Stok menipis:</strong> Menampilkan pengingat pada menu produk.</li>
          </ul>
        </div>

        {/* Auto-Lock */}
        <div id="settings-security-lock" className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-amber-700">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900">Kunci layar otomatis</h3>
                  <span className="text-slate-300">·</span>
                  <span className="text-xs font-medium text-slate-600 tabular-nums">
                    {lockDurationMinutes > 0 ? `${lockDurationMinutes} menit` : 'Nonaktif'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  Layar otomatis terkunci jika tidak dipakai agar data kasir tetap aman.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                lockAppNow();
                showToast('Layar kasir dikunci.', 'info');
              }}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap self-start sm:self-auto cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Kunci sekarang</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-2">
                Waktu tunggu sebelum terkunci
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { label: '5 menit', value: 5 },
                  { label: '10 menit', value: 10 },
                  { label: '15 menit', value: 15 },
                  { label: '30 menit', value: 30 },
                ].map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      setLockDurationMinutes(item.value);
                      showToast(`Kunci otomatis diatur ke ${item.value} menit.`, 'success');
                    }}
                    className={`rounded-lg border py-2 px-2 text-xs font-semibold tabular-nums cursor-pointer ${
                      lockDurationMinutes === item.value
                        ? 'border-indigo-700 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                <ShieldCheck className="h-3.5 w-3.5 text-slate-600" />
                <span>Cara membuka kunci</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                Masukkan kata sandi akun atau PIN kasir untuk melanjutkan penggunaan.
              </p>
            </div>
          </div>
        </div>

        {/* SMTP Email Settings */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-indigo-700">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900">Server email (SMTP)</h3>
                  <span className="text-slate-300">·</span>
                  <span
                    className={`text-xs font-medium ${
                      smtpStatus?.configured ? 'text-emerald-700' : 'text-slate-600'
                    }`}
                  >
                    {smtpStatus?.configured ? 'Aktif' : 'Belum diatur'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  Dipakai untuk mengirim kode verifikasi pendaftaran dan pemulihan akun.
                </p>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 ${
                currentUser?.isEmailVerified ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{currentUser?.isEmailVerified ? 'Email terverifikasi' : 'Belum terverifikasi'}</span>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <span className="block text-[11px] text-slate-500 mb-1">Host server</span>
              <span className="font-mono font-semibold text-slate-900 flex items-center gap-1.5">
                <Server className="h-3.5 w-3.5 text-slate-500" />
                {smtpStatus?.smtpHost || 'smtp.gmail.com'}
              </span>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <span className="block text-[11px] text-slate-500 mb-1">Port</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {smtpStatus?.smtpPort || 587} (TLS)
              </span>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <span className="block text-[11px] text-slate-500 mb-1">Pengirim</span>
              <span className="font-semibold text-slate-900 truncate block" title={smtpStatus?.sender}>
                {smtpStatus?.sender || 'DelPOS Security <auth@delpos.id>'}
              </span>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Coba kirim email tes
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="email"
                  placeholder="Email tujuan"
                  value={testEmailTarget}
                  onChange={(e) => setTestEmailTarget(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-700 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleTestSmtp}
                disabled={isTestingSmtp}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isTestingSmtp ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    <span>Menguji...</span>
                  </>
                ) : (
                  <>
                    <Zap className="h-3.5 w-3.5" />
                    <span>Tes koneksi</span>
                  </>
                )}
              </button>
            </div>

            {smtpTestResult && (
              <div
                className={`mt-3 flex items-center gap-2 rounded-lg border p-3 text-xs ${
                  smtpTestResult.success
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-red-200 bg-red-50 text-red-800'
                }`}
              >
                {smtpTestResult.success ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                )}
                <span>{smtpTestResult.message}</span>
              </div>
            )}
          </div>
        </div>

        {/* Account Session & Logout */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-700">
                <LogOut className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900">Keluar dari akun</h3>
                  <span className="text-slate-300">·</span>
                  <span className="text-xs font-medium text-slate-600">
                    {currentUser?.role === 'owner' ? 'Pemilik toko' : 'Kasir'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  Masuk sebagai <strong className="text-slate-800">{currentUser?.fullName || storeProfile.owner}</strong> ({currentUser?.email || storeProfile.branch}).
                </p>
              </div>
            </div>

            <button
              id="settings-logout-btn"
              type="button"
              onClick={() => logoutUser()}
              className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 whitespace-nowrap self-start sm:self-auto cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            className="flex items-center gap-2 rounded-lg bg-indigo-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-800 whitespace-nowrap cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>Simpan pengaturan</span>
          </button>
        </div>
      </form>

      <BluetoothPrinterModal
        isOpen={isBtModalOpen}
        onClose={() => setIsBtModalOpen(false)}
      />
    </div>
  );
};
