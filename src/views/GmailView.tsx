import React, { useState, useEffect } from 'react';
import {
  Mail,
  Send,
  RefreshCw,
  Search,
  CheckCircle2,
  AlertCircle,
  FileText,
  Trash2,
  Inbox,
  LogOut,
  ExternalLink,
  Receipt,
  Info,
  ShieldCheck,
  ChevronRight,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLottieLoader } from '../components/brand/BrandLottieLoader';
import {
  connectGmail,
  disconnectGmail,
  subscribeToGmailAuth,
  getGmailProfile,
  listGmailMessages,
  sendGmailMessage,
  createGmailDraft,
  trashGmailMessage,
  buildReceiptHtml,
  GmailUserProfile,
  GmailProfileStats,
  GmailMessageSummary,
} from '../utils/gmailService';

export const GmailView: React.FC = () => {
  const { transactions, storeProfile, formatCurrency, showToast } = useApp();

  // Auth State
  const [currentUser, setCurrentUser] = useState<GmailUserProfile | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [profileStats, setProfileStats] = useState<GmailProfileStats | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState<boolean>(false);

  // Message List State
  const [messages, setMessages] = useState<GmailMessageSummary[]>([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeFolder, setActiveFolder] = useState<'INBOX' | 'SENT' | 'ALL'>('INBOX');
  const [selectedMessage, setSelectedMessage] = useState<GmailMessageSummary | null>(null);

  // Compose Email State
  const [isComposeOpen, setIsComposeOpen] = useState<boolean>(false);
  const [composeTo, setComposeTo] = useState<string>('');
  const [composeSubject, setComposeSubject] = useState<string>('');
  const [composeBody, setComposeBody] = useState<string>('');
  const [composeType, setComposeType] = useState<'custom' | 'receipt' | 'report'>('custom');
  const [selectedTransactionId, setSelectedTransactionId] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);

  // Mandatory Confirmation Dialog for sending/trashing/disconnecting
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    actionType: 'send' | 'trash' | 'disconnect';
    targetId?: string;
    payload?: unknown;
  }>({
    isOpen: false,
    title: '',
    description: '',
    actionType: 'send',
  });

  useEffect(() => {
    const unsubscribe = subscribeToGmailAuth((user, connected) => {
      setCurrentUser(user);
      setIsConnected(connected);
      if (connected && user) {
        loadProfile();
        loadMessages();
      } else {
        setProfileStats(null);
        setMessages([]);
      }
    });

    return () => unsubscribe();
  }, []);

  const loadProfile = async () => {
    setIsLoadingProfile(true);
    try {
      const stats = await getGmailProfile();
      setProfileStats(stats);
    } catch (err: unknown) {
      console.warn('Could not load profile stats:', err);
    } finally {
      setIsLoadingProfile(false);
    }
  };

  const loadMessages = async (folder = activeFolder, query = searchQuery) => {
    setIsLoadingMessages(true);
    try {
      let labelIds: string[] | undefined = undefined;
      if (folder === 'INBOX') {
        labelIds = ['INBOX'];
      } else if (folder === 'SENT') {
        labelIds = ['SENT'];
      }

      const res = await listGmailMessages({
        query: query || undefined,
        labelIds,
        maxResults: 12,
      });
      setMessages(res.messages);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat pesan.';
      showToast(msg, 'error');
    } finally {
      setIsLoadingMessages(false);
    }
  };

  const handleConnect = async () => {
    setIsConnecting(true);
    try {
      const res = await connectGmail();
      if (res.success && res.user) {
        showToast(`Terhubung ke Gmail: ${res.user.email}`, 'success');
      } else if (!res.cancelled) {
        showToast(res.error || 'Gagal menghubungkan ke Gmail.', 'warning');
      }
    } catch (err: unknown) {
      console.warn('Google auth handling notice:', err);
      showToast(
        'Proses masuk Google terhenti. Coba lagi atau buka aplikasi di tab baru jika jendela popup diblokir.',
        'warning'
      );
    } finally {
      setIsConnecting(false);
    }
  };

  const handleOpenDisconnectConfirm = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Putuskan akun Gmail?',
      description: `Akses ke ${currentUser?.email || 'akun ini'} akan dihapus dari sesi aplikasi. Anda bisa menghubungkannya kembali kapan saja.`,
      actionType: 'disconnect',
    });
  };

  const handleExecuteDisconnect = async () => {
    await disconnectGmail();
    setConfirmModal((prev) => ({ ...prev, isOpen: false }));
    showToast('Koneksi Gmail sudah diputuskan.', 'info');
  };

  const handleSelectTransactionForReceipt = (txId: string) => {
    setSelectedTransactionId(txId);
    const tx = transactions.find((t) => t.id === txId);
    if (tx) {
      setComposeSubject(`Struk Pembelian ${storeProfile.name || 'DelPOS'} - ${tx.orderNumber || tx.id}`);
      if (tx.customer?.email) {
        setComposeTo(tx.customer.email);
      }
      const html = buildReceiptHtml(tx, storeProfile, formatCurrency);
      setComposeBody(html);
    }
  };

  const handleSelectDailyReport = () => {
    const todayStr = new Date().toISOString().split('T')[0];
    const todayTxs = transactions.filter(
      (t) =>
        (t.date && t.date.startsWith(todayStr)) ||
        new Date(t.timestamp).toISOString().startsWith(todayStr)
    );
    const totalSales = todayTxs.reduce((sum, t) => sum + (t.total || 0), 0);
    const cashSales = todayTxs
      .filter((t) => t.paymentMethod === 'Tunai')
      .reduce((sum, t) => sum + (t.total || 0), 0);
    const transferSales = todayTxs
      .filter((t) => t.paymentMethod === 'Transfer Bank')
      .reduce((sum, t) => sum + (t.total || 0), 0);
    const debitSales = todayTxs
      .filter((t) => t.paymentMethod === 'Kartu Debit')
      .reduce((sum, t) => sum + (t.total || 0), 0);

    setComposeSubject(
      `Laporan Penjualan Harian ${storeProfile.name || 'DelPOS'} - ${new Date().toLocaleDateString('id-ID')}`
    );
    setComposeTo(currentUser?.email || '');

    const escapeEmailText = (value: string) =>
      String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    const safeStoreName = escapeEmailText(storeProfile.name || 'DelPOS');
    const reportHtml = `
      <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #0f172a; margin-top: 0;">Laporan Penjualan Harian</h2>
        <p style="color: #475569; font-size: 14px;">Toko: <strong>${safeStoreName}</strong><br/>Tanggal: <strong>${new Date().toLocaleDateString('id-ID')}</strong></p>
        <hr style="border: 0; border-top: 1px solid #e2e8f0;" />
        <table style="width: 100%; font-size: 14px; margin: 16px 0;">
          <tr><td>Total Transaksi</td><td style="text-align: right; font-weight: bold;">${todayTxs.length} transaksi</td></tr>
          <tr><td>Total Penjualan</td><td style="text-align: right; font-weight: bold; color: #047857;">${formatCurrency(totalSales)}</td></tr>
          <tr><td>Tunai</td><td style="text-align: right;">${formatCurrency(cashSales)}</td></tr>
          <tr><td>Transfer Bank</td><td style="text-align: right;">${formatCurrency(transferSales)}</td></tr>
          <tr><td>Kartu Debit</td><td style="text-align: right;">${formatCurrency(debitSales)}</td></tr>
        </table>
        <p style="font-size: 12px; color: #64748b; text-align: center;">Dikirim dari aplikasi ${safeStoreName} melalui Gmail.</p>
      </div>
    `;
    setComposeBody(reportHtml);
  };

  const handleInitiateSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!composeTo.trim()) {
      showToast('Email penerima wajib diisi.', 'warning');
      return;
    }
    if (!composeSubject.trim()) {
      showToast('Subjek email wajib diisi.', 'warning');
      return;
    }

    setConfirmModal({
      isOpen: true,
      title: 'Kirim email ini?',
      description: `Email dengan subjek "${composeSubject}" akan dikirim ke ${composeTo} menggunakan akun ${currentUser?.email || 'Gmail Anda'}.`,
      actionType: 'send',
    });
  };

  const handleExecuteSend = async () => {
    setIsSending(true);
    setConfirmModal((prev) => ({ ...prev, isOpen: false }));

    let finalBody = composeBody;
    if (composeType === 'custom') {
      finalBody = `<div style="font-family: sans-serif; font-size: 14px; color: #1e293b; line-height: 1.6; white-space: pre-wrap;">${composeBody}</div>`;
    }

    try {
      const res = await sendGmailMessage({
        to: composeTo.trim(),
        subject: composeSubject.trim(),
        htmlBody: finalBody,
        fromName: storeProfile.name || 'DelPOS Store',
      });

      if (res.success) {
        showToast(`Email terkirim ke ${composeTo}.`, 'success');
        setIsComposeOpen(false);
        setComposeTo('');
        setComposeSubject('');
        setComposeBody('');
        loadMessages('SENT');
        setActiveFolder('SENT');
      } else {
        showToast(res.error || 'Gagal mengirim email lewat Gmail.', 'error');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Terjadi kendala saat mengirim email.';
      showToast(msg, 'error');
    } finally {
      setIsSending(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!composeTo.trim() && !composeSubject.trim()) {
      showToast('Isi penerima atau subjek dulu untuk menyimpan draf.', 'warning');
      return;
    }
    try {
      const res = await createGmailDraft({
        to: composeTo.trim(),
        subject: composeSubject.trim(),
        htmlBody: composeBody || '<p>(Draf kosong)</p>',
        fromName: storeProfile.name,
      });
      if (res.success) {
        showToast('Draf tersimpan di Gmail.', 'success');
        setIsComposeOpen(false);
      } else {
        showToast(res.error || 'Gagal menyimpan draf.', 'error');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan draf.';
      showToast(msg, 'error');
    }
  };

  const handleInitiateTrash = (msgId: string, subject?: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Pindahkan ke sampah?',
      description: `Email "${subject || 'Tanpa subjek'}" akan dipindahkan ke folder Sampah di Gmail Anda.`,
      actionType: 'trash',
      targetId: msgId,
    });
  };

  const handleExecuteTrash = async (msgId: string) => {
    setConfirmModal((prev) => ({ ...prev, isOpen: false }));
    try {
      const ok = await trashGmailMessage(msgId);
      if (ok) {
        showToast('Email dipindahkan ke sampah.', 'info');
        setMessages((prev) => prev.filter((m) => m.id !== msgId));
        if (selectedMessage?.id === msgId) {
          setSelectedMessage(null);
        }
      } else {
        showToast('Gagal memindahkan email ke sampah.', 'error');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal menghapus pesan.';
      showToast(msg, 'error');
    }
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#15171C] p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-orange-700 dark:text-orange-300">
            <Mail className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">Gmail</h1>
            <p className="text-xs text-slate-600 dark:text-zinc-300 mt-0.5">
              Kirim struk belanja, laporan harian, dan cek pesan langsung dari akun Gmail Anda.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isConnected && currentUser ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setComposeType('custom');
                  setComposeSubject('');
                  setComposeTo('');
                  setComposeBody('');
                  setIsComposeOpen(true);
                }}
                className="flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-600 dark:hover:bg-orange-400 whitespace-nowrap cursor-pointer transition-colors"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Tulis email</span>
              </button>

              <button
                type="button"
                onClick={handleOpenDisconnectConfirm}
                className="flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-500/40 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 whitespace-nowrap cursor-pointer"
                title="Putuskan akun"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Putuskan</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleConnect}
                disabled={isConnecting}
                className="flex items-center justify-center gap-2.5 rounded-lg border border-[#dadce0] dark:border-zinc-700 bg-white dark:bg-zinc-800 px-4 py-2 text-xs font-semibold text-[#3c4043] dark:text-white hover:bg-[#f8f9fa] dark:hover:bg-zinc-700 disabled:opacity-50 whitespace-nowrap cursor-pointer"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 48 48">
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
                <span>{isConnecting ? 'Menghubungkan...' : 'Masuk dengan Google'}</span>
              </button>

              {typeof window !== 'undefined' && window.self !== window.top && (
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-xs font-medium text-slate-800 dark:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-700 whitespace-nowrap"
                  title="Buka aplikasi di tab baru jika jendela masuk Google dibatasi"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
                  <span className="hidden md:inline">Tab baru</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Connected Account Strip */}
      {isConnected && currentUser && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3 min-w-0">
            {currentUser.photoURL ? (
              <img
                src={currentUser.photoURL}
                alt={currentUser.displayName || 'Akun Google'}
                className="h-10 w-10 rounded-full border border-slate-200 object-cover shrink-0"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-700 text-sm font-bold text-white">
                {(currentUser.displayName || currentUser.email || 'G').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-slate-900">
                  {currentUser.displayName || 'Akun Google'}
                </span>
                <span className="text-slate-300">·</span>
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Terhubung</span>
                </span>
              </div>
              <p className="text-xs text-slate-600 font-mono truncate mt-0.5">
                {currentUser.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs shrink-0">
            {profileStats && !isLoadingProfile && (
              <div className="flex items-center gap-4 border-r border-slate-200 pr-4">
                <div>
                  <span className="block text-[11px] text-slate-500">Total pesan</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {profileStats.messagesTotal.toLocaleString('id-ID')}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-slate-500">Percakapan</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {profileStats.threadsTotal.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                loadProfile();
                loadMessages();
              }}
              disabled={isLoadingMessages}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
            >
              {isLoadingMessages ? (
                <BrandLottieLoader size="xs" variant="brand" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>Muat ulang</span>
            </button>
          </div>
        </div>
      )}

      {/* Not Connected Overview */}
      {!isConnected && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-orange-700">
              <Receipt className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">Struk lewat email</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Kirim struk belanja langsung dari alamat Gmail toko ke email pelanggan.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-orange-700">
              <FileText className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">Laporan harian</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Kirim ringkasan penjualan harian beserta rincian tunai, transfer bank, dan kartu debit ke email pemilik.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-orange-700">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">Akses aman</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Token akses hanya aktif selama sesi berjalan, dan setiap pengiriman email selalu meminta konfirmasi dulu.
            </p>
          </div>
        </div>
      )}

      {/* Quick Actions (Connected) */}
      {isConnected && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <h3 className="text-sm font-bold text-slate-900">Kirim struk terakhir</h3>
                <span className="text-[11px] text-slate-500">Riwayat kasir</span>
              </div>
              <p className="text-xs text-slate-600 mb-3">
                Pilih transaksi untuk langsung menyiapkan struk email.
              </p>

              {transactions.length > 0 ? (
                <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                  {transactions.slice(0, 3).map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center justify-between gap-3 p-3 text-xs hover:bg-slate-50"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono font-semibold text-slate-900">
                            {tx.orderNumber || tx.id}
                          </span>
                          {tx.customer?.name && (
                            <span className="text-slate-500 truncate">{tx.customer.name}</span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                          {new Date(tx.timestamp).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}{' '}
                          · {formatCurrency(tx.total)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setComposeType('receipt');
                          handleSelectTransactionForReceipt(tx.id);
                          setIsComposeOpen(true);
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-orange-700 hover:bg-orange-50 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Kirim struk
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500">
                  Belum ada transaksi kasir hari ini.
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <h3 className="text-sm font-bold text-slate-900">Laporan harian</h3>
                <span className="text-[11px] text-slate-500 tabular-nums">
                  {new Date().toLocaleDateString('id-ID')}
                </span>
              </div>
              <p className="text-xs text-slate-600 mb-3">
                Kirim ringkasan jumlah transaksi dan total penjualan ke email pemilik.
              </p>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-2 mb-4">
                <div className="flex justify-between">
                  <span className="text-slate-600">Total transaksi</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {transactions.length} transaksi
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Total penjualan</span>
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    {formatCurrency(transactions.reduce((s, t) => s + (t.total || 0), 0))}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setComposeType('report');
                handleSelectDailyReport();
                setIsComposeOpen(true);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Siapkan laporan</span>
            </button>
          </div>
        </div>
      )}

      {/* Message Browser (Connected) */}
      {isConnected && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2">
              <Inbox className="h-4 w-4 text-slate-600" />
              <h2 className="text-sm font-bold text-slate-900">Pesan Gmail</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setActiveFolder('INBOX');
                    loadMessages('INBOX');
                  }}
                  className={`rounded-md px-3 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    activeFolder === 'INBOX'
                      ? 'bg-white text-orange-700 border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  Masuk
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveFolder('SENT');
                    loadMessages('SENT');
                  }}
                  className={`rounded-md px-3 py-1 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                    activeFolder === 'SENT'
                      ? 'bg-white text-orange-700 border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900 border border-transparent'
                  }`}
                >
                  Terkirim
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  loadMessages(activeFolder, searchQuery);
                }}
                className="relative"
              >
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari pesan..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-40 sm:w-48 rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-orange-700 focus:outline-none"
                />
              </form>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {isLoadingMessages ? (
              <div className="p-10 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
                <BrandLottieLoader size="lg" variant="brand" label="Memuat pesan..." />
              </div>
            ) : messages.length === 0 ? (
              <div className="p-10 flex flex-col items-center justify-center gap-1.5 text-center text-xs text-slate-500">
                <Mail className="h-7 w-7 text-slate-400" />
                <p className="font-medium text-slate-700">Belum ada pesan di folder ini.</p>
                <p className="text-[11px]">Klik tombol Tulis email untuk mengirim pesan baru.</p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  onClick={() => setSelectedMessage(msg)}
                  className="flex items-start justify-between gap-3 p-4 hover:bg-slate-50 cursor-pointer group"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      {msg.isUnread && (
                        <span className="h-2 w-2 rounded-full bg-orange-700 shrink-0" title="Belum dibaca" />
                      )}
                      <span
                        className={`text-xs truncate ${
                          msg.isUnread ? 'font-bold text-slate-900' : 'font-medium text-slate-700'
                        }`}
                      >
                        {activeFolder === 'SENT'
                          ? `Ke: ${msg.to || '(Tanpa penerima)'}`
                          : msg.from || '(Tanpa pengirim)'}
                      </span>
                      <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                        {msg.date
                          ? new Date(msg.date).toLocaleDateString('id-ID', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : ''}
                      </span>
                    </div>
                    <p
                      className={`text-xs truncate ${
                        msg.isUnread ? 'font-semibold text-slate-900' : 'text-slate-800'
                      }`}
                    >
                      {msg.subject || '(Tanpa subjek)'}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {msg.snippet || ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleInitiateTrash(msg.id, msg.subject);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                      title="Pindahkan ke sampah"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Detail Message Modal */}
      {selectedMessage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4">
          <div className="w-full max-w-xl rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 p-4">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 truncate">
                  {selectedMessage.subject || '(Tanpa subjek)'}
                </h3>
                <p className="text-[11px] text-slate-600 truncate mt-0.5">
                  Dari: {selectedMessage.from}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMessage(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 cursor-pointer"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 max-h-[65vh] overflow-y-auto">
              <div className="text-[11px] text-slate-600 space-y-1 border-b border-slate-200 pb-3">
                <div>
                  <strong className="text-slate-800">Kepada:</strong> {selectedMessage.to || '-'}
                </div>
                <div>
                  <strong className="text-slate-800">Tanggal:</strong> {selectedMessage.date || '-'}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                {selectedMessage.snippet || '(Tidak ada cuplikan isi pesan)'}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 p-3.5">
              <button
                type="button"
                onClick={() => handleInitiateTrash(selectedMessage.id, selectedMessage.subject)}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Pindahkan ke sampah</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedMessage(null)}
                className="rounded-lg bg-orange-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-orange-800 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compose Email Modal */}
      {isComposeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 p-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Tulis email baru</h3>
                <p className="text-[11px] text-slate-500">
                  Dari: {currentUser?.email || 'Akun Gmail Anda'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsComposeOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 cursor-pointer"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleInitiateSend} className="flex-1 overflow-y-auto p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Jenis pesan
                </label>
                <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setComposeType('custom');
                      setComposeBody('');
                    }}
                    className={`rounded-md py-1.5 text-xs font-semibold cursor-pointer ${
                      composeType === 'custom'
                        ? 'bg-white text-orange-700 border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900 border border-transparent'
                    }`}
                  >
                    Pesan biasa
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setComposeType('receipt');
                      if (transactions.length > 0) {
                        handleSelectTransactionForReceipt(transactions[0].id);
                      }
                    }}
                    className={`rounded-md py-1.5 text-xs font-semibold cursor-pointer ${
                      composeType === 'receipt'
                        ? 'bg-white text-orange-700 border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900 border border-transparent'
                    }`}
                  >
                    Struk belanja
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setComposeType('report');
                      handleSelectDailyReport();
                    }}
                    className={`rounded-md py-1.5 text-xs font-semibold cursor-pointer ${
                      composeType === 'report'
                        ? 'bg-white text-orange-700 border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900 border border-transparent'
                    }`}
                  >
                    Laporan harian
                  </button>
                </div>
              </div>

              {composeType === 'receipt' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Pilih transaksi
                  </label>
                  <select
                    value={selectedTransactionId}
                    onChange={(e) => handleSelectTransactionForReceipt(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 focus:border-orange-700 focus:outline-none"
                  >
                    <option value="">Pilih transaksi</option>
                    {transactions.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.orderNumber || t.id} · {t.date || new Date(t.timestamp).toLocaleDateString('id-ID')} · {formatCurrency(t.total)}
                        {t.customer?.name ? ` (${t.customer.name})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Email penerima <span className="text-red-600">*</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="pelanggan@email.com"
                  value={composeTo}
                  onChange={(e) => setComposeTo(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-orange-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Subjek <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Subjek email"
                  value={composeSubject}
                  onChange={(e) => setComposeSubject(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-orange-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Isi pesan {composeType !== 'custom' ? '(pratinjau)' : ''}
                </label>
                {composeType === 'custom' ? (
                  <textarea
                    rows={6}
                    required
                    placeholder="Tulis pesan Anda di sini..."
                    value={composeBody}
                    onChange={(e) => setComposeBody(e.target.value)}
                    className="w-full resize-y rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-orange-700 focus:outline-none"
                  />
                ) : (
                  <div className="max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-700 whitespace-pre-wrap break-words">
                      {composeBody || 'Pratinjau pesan masih kosong.'}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900">
                <Info className="h-4 w-4 shrink-0 text-amber-700 mt-0.5" />
                <span>
                  Sebelum dikirim, Anda akan diminta mengonfirmasi tujuan dan subjek email terlebih dahulu.
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-slate-200 pt-3">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                >
                  Simpan draf
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsComposeOpen(false)}
                    className="rounded-lg px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSending}
                    className="flex items-center gap-1.5 rounded-lg bg-orange-700 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-800 disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Lanjut kirim</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mandatory Confirmation Modal */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                  confirmModal.actionType === 'send'
                    ? 'bg-orange-50 text-orange-700'
                    : confirmModal.actionType === 'trash'
                    ? 'bg-red-50 text-red-700'
                    : 'bg-amber-50 text-amber-700'
                }`}
              >
                {confirmModal.actionType === 'send' ? (
                  <Send className="h-4 w-4" />
                ) : confirmModal.actionType === 'trash' ? (
                  <Trash2 className="h-4 w-4" />
                ) : (
                  <AlertCircle className="h-4 w-4" />
                )}
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">{confirmModal.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed mt-1">
                  {confirmModal.description}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-3">
              <button
                type="button"
                onClick={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmModal.actionType === 'send') {
                    handleExecuteSend();
                  } else if (confirmModal.actionType === 'trash' && confirmModal.targetId) {
                    handleExecuteTrash(confirmModal.targetId);
                  } else if (confirmModal.actionType === 'disconnect') {
                    handleExecuteDisconnect();
                  }
                }}
                className={`rounded-lg px-4 py-2 text-xs font-semibold text-white cursor-pointer ${
                  confirmModal.actionType === 'send'
                    ? 'bg-orange-700 hover:bg-orange-800'
                    : confirmModal.actionType === 'trash'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                {confirmModal.actionType === 'send'
                  ? 'Ya, kirim'
                  : confirmModal.actionType === 'trash'
                  ? 'Ya, pindahkan'
                  : 'Ya, putuskan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
