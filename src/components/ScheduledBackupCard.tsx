import React, { useState, useEffect } from 'react';
import {
  CloudUpload,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Trash2,
  Play,
  LogOut,
  Check,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLottieLoader } from './brand/BrandLottieLoader';
import {
  connectGoogleDrive,
  disconnectGoogleDrive,
  subscribeToGoogleDriveAuth,
  getNextScheduledRunText,
  getCurrentGoogleDriveUser,
  getCachedDriveAccessToken,
} from '../utils/googleDriveBackup';

export const ScheduledBackupCard: React.FC = () => {
  const {
    autoBackupSchedule,
    updateAutoBackupSchedule,
    autoBackupLogs,
    runAutoBackupNow,
    deleteAutoBackupLog,
    clearAutoBackupLogs,
    isAutoBackupRunning,
    showToast,
  } = useApp();

  const [googleUser, setGoogleUser] = useState(getCurrentGoogleDriveUser());
  const [isDriveConnected, setIsDriveConnected] = useState(
    !!(getCachedDriveAccessToken() && getCurrentGoogleDriveUser())
  );
  const [isConnectingDrive, setIsConnectingDrive] = useState(false);

  const [enabled, setEnabled] = useState(autoBackupSchedule.enabled);
  const [frequency, setFrequency] = useState(autoBackupSchedule.frequency);
  const [backupTime, setBackupTime] = useState(autoBackupSchedule.backupTime);
  const [backupDayOfWeek, setBackupDayOfWeek] = useState(autoBackupSchedule.backupDayOfWeek);
  const [target, setTarget] = useState(autoBackupSchedule.target);

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [isClearAllConfirmOpen, setIsClearAllConfirmOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToGoogleDriveAuth((user, connected) => {
      setGoogleUser(user);
      setIsDriveConnected(connected);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    setEnabled(autoBackupSchedule.enabled);
    setFrequency(autoBackupSchedule.frequency);
    setBackupTime(autoBackupSchedule.backupTime);
    setBackupDayOfWeek(autoBackupSchedule.backupDayOfWeek);
    setTarget(autoBackupSchedule.target);
  }, [autoBackupSchedule]);

  const handleConnectGoogleDrive = async () => {
    setIsConnectingDrive(true);
    try {
      const res = await connectGoogleDrive();
      if (res.success && res.user) {
        showToast(`Google Drive terhubung ke ${res.user.email || 'akun Google'}.`, 'success');
      } else if (res.cancelled) {
        showToast(res.error || 'Sambungan Google dibatalkan.', 'info');
      } else {
        showToast(res.error || 'Belum berhasil menghubungkan Google Drive.', 'error');
      }
    } catch (err: any) {
      const msg = err?.message || '';
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || msg.includes('popup-closed-by-user')) {
        showToast('Sambungan Google dibatalkan.', 'info');
      } else {
        showToast(msg || 'Belum berhasil menghubungkan Google Drive.', 'error');
      }
    } finally {
      setIsConnectingDrive(false);
    }
  };

  const handleDisconnectGoogleDrive = () => {
    const confirmed = window.confirm('Putuskan sambungan akun Google Drive dari aplikasi ini?');
    if (!confirmed) return;

    disconnectGoogleDrive();
    showToast('Sambungan Google Drive diputuskan.', 'info');
  };

  const handleSaveSchedule = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    updateAutoBackupSchedule({
      enabled,
      frequency,
      backupTime,
      backupDayOfWeek,
      target,
    });
  };

  const handleToggleEnabled = (newVal: boolean) => {
    setEnabled(newVal);
    updateAutoBackupSchedule({ enabled: newVal });
  };

  const handleManualTrigger = async () => {
    if (target !== 'cloud_storage' && !isDriveConnected) {
      const wantConnect = window.confirm(
        'Google Drive belum terhubung. Hubungkan akun Google Drive sekarang sebelum mencadangkan?'
      );
      if (wantConnect) {
        setIsConnectingDrive(true);
        try {
          const res = await connectGoogleDrive();
          if (res.success && res.user) {
            showToast(`Google Drive terhubung ke ${res.user.email || 'akun Google'}.`, 'success');
          } else if (res.cancelled) {
            showToast('Sambungan Google Drive dibatalkan.', 'info');
            if (target === 'google_drive') return;
          } else if (res.error) {
            showToast(res.error, 'error');
            if (target === 'google_drive') return;
          }
        } finally {
          setIsConnectingDrive(false);
        }
      } else if (target === 'google_drive') {
        return;
      }
    }
    await runAutoBackupNow();
  };

  const handleConfirmDeleteLog = (id: string) => {
    deleteAutoBackupLog(id);
    setDeleteConfirmId(null);
  };

  const handleConfirmClearAll = () => {
    clearAutoBackupLogs();
    setIsClearAllConfirmOpen(false);
  };

  const dayNames = [
    { value: 0, label: 'Minggu' },
    { value: 1, label: 'Senin' },
    { value: 2, label: 'Selasa' },
    { value: 3, label: 'Rabu' },
    { value: 4, label: 'Kamis' },
    { value: 5, label: 'Jumat' },
    { value: 6, label: 'Sabtu' },
  ];

  return (
    <div className="space-y-4">
      {/* Main Schedule Card */}
      <div className="bg-white dark:bg-[#15171C] rounded-xl border border-slate-200 dark:border-zinc-800 p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-zinc-800">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Cadangan otomatis</h2>
            <p className="text-xs text-slate-600 dark:text-zinc-300 mt-0.5">
              Simpan salinan data transaksi, produk, dan pengeluaran sesuai jadwal ke Google Drive atau cloud.
            </p>
          </div>

          <button
            id="btn-run-auto-backup-now"
            type="button"
            onClick={handleManualTrigger}
            disabled={isAutoBackupRunning}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-orange-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {isAutoBackupRunning ? (
              <>
                <BrandLottieLoader size="xs" variant="white" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-white" />
                <span>Cadangkan Sekarang</span>
              </>
            )}
          </button>
        </div>

        {/* Google Drive Connection */}
        <div className="rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 shrink-0">
              <svg className="h-5 w-5" viewBox="0 0 87.3 78" xmlns="http://www.w3.org/2000/svg">
                <path d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z" fill="#0066da"/>
                <path d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44c-.8 1.4-1.2 2.95-1.2 4.5h27.5z" fill="#00ac47"/>
                <path d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.502l5.852 11.5z" fill="#ea4335"/>
                <path d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z" fill="#00832d"/>
                <path d="m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h55.5c1.6 0 3.15-.45 4.5-1.2z" fill="#2684fc"/>
                <path d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z" fill="#ffba00"/>
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-xs font-semibold text-slate-900 dark:text-white">Google Drive</h3>
                <span
                  className={`text-[11px] font-medium ${
                    isDriveConnected ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-600 dark:text-zinc-300'
                  }`}
                >
                  · {isDriveConnected ? 'Terhubung' : 'Belum terhubung'}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-zinc-300 mt-0.5">
                {isDriveConnected && googleUser?.email
                  ? `Menyimpan ke akun ${googleUser.email}`
                  : 'Sambungkan akun Google supaya salinan file tersimpan langsung ke Drive Anda.'}
              </p>
            </div>
          </div>

          <div className="shrink-0">
            {isDriveConnected ? (
              <div className="flex items-center gap-2">
                {googleUser?.photoURL && (
                  <img
                    src={googleUser.photoURL}
                    alt={googleUser.displayName || 'Google User'}
                    className="h-7 w-7 rounded-full border border-slate-200 dark:border-zinc-700"
                    referrerPolicy="no-referrer"
                  />
                )}
                <button
                  type="button"
                  onClick={handleDisconnectGoogleDrive}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-500/40 bg-white dark:bg-zinc-900 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium transition-colors cursor-pointer"
                  title="Putuskan sambungan Google Drive"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Putuskan</span>
                </button>
              </div>
            ) : (
              <button
                id="btn-connect-google-drive"
                type="button"
                onClick={handleConnectGoogleDrive}
                disabled={isConnectingDrive}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-700 text-slate-800 dark:text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {isConnectingDrive ? (
                  <>
                    <BrandLottieLoader size="xs" variant="brand" />
                    <span>Menghubungkan...</span>
                  </>
                ) : (
                  <>
                    <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    <span>Hubungkan Google Drive</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Schedule Settings */}
        <form onSubmit={handleSaveSchedule} className="space-y-4">
          <div className="flex items-center justify-between py-3 px-4 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60">
            <div className="space-y-0.5 pr-4">
              <label
                htmlFor="auto-backup-toggle"
                className="text-xs font-semibold text-slate-900 dark:text-white cursor-pointer"
              >
                Aktifkan jadwal otomatis
              </label>
              <p className="text-[11px] text-slate-600 dark:text-zinc-300">
                {enabled
                  ? 'Data akan dicadangkan otomatis sesuai waktu yang Anda pilih.'
                  : 'Saat ini pencadangan otomatis sedang dimatikan.'}
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                id="auto-backup-toggle"
                type="checkbox"
                checked={enabled}
                onChange={(e) => handleToggleEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-10 h-5 bg-slate-200 dark:bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-orange-700" />
            </label>
          </div>

          <div
            className={`space-y-4 transition-opacity ${
              enabled ? 'opacity-100' : 'opacity-50 pointer-events-none'
            }`}
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-200">Frekuensi</label>
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => {
                      setFrequency('daily');
                      updateAutoBackupSchedule({ frequency: 'daily' });
                    }}
                    className={`py-1.5 px-2.5 rounded-md text-xs font-medium transition-colors inline-flex items-center justify-center gap-1 cursor-pointer ${
                      frequency === 'daily'
                        ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Harian</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setFrequency('weekly');
                      updateAutoBackupSchedule({ frequency: 'weekly' });
                    }}
                    className={`py-1.5 px-2.5 rounded-md text-xs font-medium transition-colors inline-flex items-center justify-center gap-1 cursor-pointer ${
                      frequency === 'weekly'
                        ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    <span>Mingguan</span>
                  </button>
                </div>
              </div>

              {frequency === 'weekly' ? (
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-200">Hari</label>
                  <select
                    value={backupDayOfWeek}
                    onChange={(e) => {
                      const dayVal = Number(e.target.value);
                      setBackupDayOfWeek(dayVal);
                      updateAutoBackupSchedule({ backupDayOfWeek: dayVal });
                    }}
                    className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-medium text-slate-900 dark:text-white focus:border-orange-600 focus:outline-none focus:ring-1 focus:ring-orange-600"
                  >
                    {dayNames.map((d) => (
                      <option key={d.value} value={d.value} className="bg-white dark:bg-[#15171C] text-slate-900 dark:text-white">
                        Setiap {d.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-zinc-200">Jarak waktu</label>
                  <div className="py-2 px-3 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-900 text-xs text-slate-700 dark:text-zinc-200 flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Setiap 24 jam</span>
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700 dark:text-zinc-200">Jam (WIB)</label>
                <input
                  type="time"
                  value={backupTime}
                  onChange={(e) => {
                    setBackupTime(e.target.value);
                    updateAutoBackupSchedule({ backupTime: e.target.value });
                  }}
                  className="w-full rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-medium text-slate-900 dark:text-white tabular-nums focus:border-orange-600 focus:outline-none focus:ring-1 focus:ring-orange-600"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700 dark:text-zinc-200">Simpan ke</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <label
                  onClick={() => {
                    setTarget('google_drive');
                    updateAutoBackupSchedule({ target: 'google_drive' });
                  }}
                  className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                    target === 'google_drive'
                      ? 'border-orange-600 bg-orange-50/50 dark:bg-orange-950/50'
                      : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 hover:bg-slate-50 dark:hover:bg-zinc-800'
                  }`}
                >
                  <input
                    type="radio"
                    name="backupTarget"
                    value="google_drive"
                    checked={target === 'google_drive'}
                    onChange={() => {}}
                    className="mt-0.5 accent-orange-700"
                  />
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">Google Drive</p>
                    <p className="text-[11px] text-slate-600 dark:text-zinc-300 mt-0.5">
                      File .json langsung masuk ke Drive Anda.
                    </p>
                  </div>
                </label>

                <label
                  onClick={() => {
                    setTarget('cloud_storage');
                    updateAutoBackupSchedule({ target: 'cloud_storage' });
                  }}
                  className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                    target === 'cloud_storage'
                      ? 'border-orange-600 bg-orange-50/50 dark:bg-orange-950/50'
                      : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 hover:bg-slate-50 dark:hover:bg-zinc-800'
                  }`}
                >
                  <input
                    type="radio"
                    name="backupTarget"
                    value="cloud_storage"
                    checked={target === 'cloud_storage'}
                    onChange={() => {}}
                    className="mt-0.5 accent-orange-700"
                  />
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">Cloud aplikasi</p>
                    <p className="text-[11px] text-slate-600 dark:text-zinc-300 mt-0.5">
                      Tersimpan aman di penyimpanan cloud DelPOS.
                    </p>
                  </div>
                </label>

                <label
                  onClick={() => {
                    setTarget('both');
                    updateAutoBackupSchedule({ target: 'both' });
                  }}
                  className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                    target === 'both'
                      ? 'border-orange-600 bg-orange-50/50 dark:bg-orange-950/50'
                      : 'border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 hover:bg-slate-50 dark:hover:bg-zinc-800'
                  }`}
                >
                  <input
                    type="radio"
                    name="backupTarget"
                    value="both"
                    checked={target === 'both'}
                    onChange={() => {}}
                    className="mt-0.5 accent-orange-700"
                  />
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">Keduanya · Disarankan</p>
                    <p className="text-[11px] text-slate-600 dark:text-zinc-300 mt-0.5">
                      Simpan di Google Drive dan cloud sekaligus.
                    </p>
                  </div>
                </label>
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-slate-700 dark:text-zinc-200">
                <Clock className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400 shrink-0" />
                <span>
                  Jadwal berikutnya:{' '}
                  <strong className="font-semibold text-slate-900 dark:text-white">
                    {getNextScheduledRunText({
                      enabled,
                      frequency,
                      backupTime,
                      backupDayOfWeek,
                      target,
                      lastRunTimestamp: autoBackupSchedule.lastRunTimestamp,
                      lastStatus: autoBackupSchedule.lastStatus,
                      lastMessage: autoBackupSchedule.lastMessage,
                    })}
                  </strong>
                </span>
              </div>

              {autoBackupSchedule.lastRunTimestamp && (
                <span className="text-[11px] text-slate-600 dark:text-zinc-300 tabular-nums">
                  Terakhir:{' '}
                  {new Date(autoBackupSchedule.lastRunTimestamp).toLocaleString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              )}
            </div>
          </div>
        </form>
      </div>

      {/* Backup Logs */}
      <div className="bg-white dark:bg-[#15171C] rounded-xl border border-slate-200 dark:border-zinc-800 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-zinc-800">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
              Riwayat cadangan ({autoBackupLogs.length})
            </h3>
            <p className="text-[11px] text-slate-600 dark:text-zinc-300 mt-0.5">
              Daftar file yang sudah pernah disimpan otomatis.
            </p>
          </div>

          {autoBackupLogs.length > 0 && (
            <button
              type="button"
              onClick={() => setIsClearAllConfirmOpen(true)}
              className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Hapus semua</span>
            </button>
          )}
        </div>

        {autoBackupLogs.length === 0 ? (
          <div className="text-center py-10 px-4 space-y-1.5">
            <CloudUpload className="mx-auto h-7 w-7 text-slate-400 dark:text-zinc-500" />
            <p className="text-xs font-semibold text-slate-800 dark:text-zinc-100">Belum ada riwayat cadangan</p>
            <p className="text-[11px] text-slate-600 dark:text-zinc-300 max-w-sm mx-auto">
              Tekan Cadangkan Sekarang atau tunggu jadwal otomatis berikutnya berjalan.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-zinc-800/80">
            {autoBackupLogs.map((log) => (
              <div
                key={log.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-zinc-800/50 transition-colors"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                        log.status === 'success' ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'
                      }`}
                    >
                      {log.status === 'success' ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <AlertCircle className="h-3.5 w-3.5" />
                      )}
                      {log.status === 'success' ? 'Berhasil' : 'Gagal'}
                    </span>
                    <span className="text-slate-300 dark:text-zinc-600">·</span>
                    <span className="text-xs font-medium text-slate-900 dark:text-white truncate max-w-xs sm:max-w-md">
                      {log.filename}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-zinc-300 tabular-nums">
                    {new Date(log.timestamp).toLocaleString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    · {log.sizeFormatted} · {log.itemCount.transactions} transaksi,{' '}
                    {log.itemCount.expenses} biaya, {log.itemCount.products} produk ·{' '}
                    {log.target === 'both'
                      ? 'Google Drive & Cloud'
                      : log.target === 'google_drive'
                      ? 'Google Drive'
                      : 'Cloud'}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {log.driveViewLink && (
                    <a
                      href={log.driveViewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-800 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800 text-[11px] font-medium transition-colors"
                    >
                      <span>Buka di Drive</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => setDeleteConfirmId(log.id)}
                    className="p-1.5 rounded-md text-slate-500 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                    title="Hapus catatan"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Single Log Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#15171C] rounded-xl p-6 space-y-4 border border-slate-200 dark:border-zinc-800">
            <h4 className="text-base font-bold text-slate-900 dark:text-white">Hapus catatan ini?</h4>
            <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
              Catatan ini akan dihapus dari daftar riwayat di perangkat Anda. File yang sudah masuk
              ke Google Drive tidak ikut terhapus.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 text-xs font-medium text-slate-800 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleConfirmDeleteLog(deleteConfirmId)}
                className="px-3.5 py-2 rounded-lg bg-red-600 text-xs font-semibold text-white hover:bg-red-700 transition-colors cursor-pointer"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Logs Modal */}
      {isClearAllConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md bg-white dark:bg-[#15171C] rounded-xl p-6 space-y-4 border border-slate-200 dark:border-zinc-800">
            <h4 className="text-base font-bold text-slate-900 dark:text-white">Hapus semua riwayat?</h4>
            <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
              Seluruh daftar riwayat cadangan di aplikasi akan dibersihkan. File yang tersimpan di
              Google Drive maupun cloud tetap aman.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsClearAllConfirmOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-zinc-700 text-xs font-medium text-slate-800 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmClearAll}
                className="px-3.5 py-2 rounded-lg bg-red-600 text-xs font-semibold text-white hover:bg-red-700 transition-colors cursor-pointer"
              >
                Hapus Semua
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
