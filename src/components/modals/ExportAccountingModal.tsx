import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Download,
  FileSpreadsheet,
  Copy,
  Check,
  Calendar,
  Settings2,
  Table as TableIcon,
  TrendingUp,
  Wallet,
  ShoppingBag,
  BarChart3,
  FileText,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  AccountingReportType,
  ExportDelimiter,
  generateAccountingCSV,
  downloadCSV,
} from '../../utils/accountingExport';

interface ExportAccountingModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultReportType?: AccountingReportType;
  initialStartDate?: string;
  initialEndDate?: string;
}

export const ExportAccountingModal: React.FC<ExportAccountingModalProps> = ({
  isOpen,
  onClose,
  defaultReportType = 'sales_journal',
  initialStartDate,
  initialEndDate,
}) => {
  const {
    storeProfile,
    transactions,
    expenses,
    products,
    customers,
    currentUser,
    formatCurrency,
    showToast,
  } = useApp();

  const [reportType, setReportType] = useState<AccountingReportType>(defaultReportType);
  const [delimiter, setDelimiter] = useState<ExportDelimiter>(';');
  const [periodPreset, setPeriodPreset] = useState<string>(() =>
    initialStartDate && initialEndDate ? 'custom' : 'this_month'
  );
  const [customStartDate, setCustomStartDate] = useState<string>(initialStartDate || '');
  const [customEndDate, setCustomEndDate] = useState<string>(initialEndDate || '');
  const [isCopied, setIsCopied] = useState(false);
  const [previewTab, setPreviewTab] = useState<'table' | 'raw'>('table');

  useEffect(() => {
    if (isOpen) {
      if (initialStartDate && initialEndDate) {
        setPeriodPreset('custom');
        setCustomStartDate(initialStartDate);
        setCustomEndDate(initialEndDate);
      }
      if (defaultReportType) {
        setReportType(defaultReportType);
      }
    }
  }, [isOpen, initialStartDate, initialEndDate, defaultReportType]);

  // Compute actual start & end date based on period preset
  const { startDate, endDate, dateFilterName } = useMemo(() => {
    const today = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const todayStr = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;

    if (periodPreset === 'today') {
      return { startDate: todayStr, endDate: todayStr, dateFilterName: `Hari Ini (${todayStr})` };
    }

    if (periodPreset === 'last_7_days') {
      const pastDate = new Date(today);
      pastDate.setDate(today.getDate() - 6);
      const pastStr = `${pastDate.getFullYear()}-${pad(pastDate.getMonth() + 1)}-${pad(pastDate.getDate())}`;
      return { startDate: pastStr, endDate: todayStr, dateFilterName: `7 Hari Terakhir (${pastStr} s/d ${todayStr})` };
    }

    if (periodPreset === 'this_month') {
      const monthStart = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-01`;
      return { startDate: monthStart, endDate: todayStr, dateFilterName: `Bulan Ini (${today.toLocaleString('id-ID', { month: 'long', year: 'numeric' })})` };
    }

    if (periodPreset === 'last_month') {
      const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);
      const s = `${lastMonth.getFullYear()}-${pad(lastMonth.getMonth() + 1)}-01`;
      const e = `${lastMonthEnd.getFullYear()}-${pad(lastMonthEnd.getMonth() + 1)}-${pad(lastMonthEnd.getDate())}`;
      return { startDate: s, endDate: e, dateFilterName: `Bulan Lalu (${lastMonth.toLocaleString('id-ID', { month: 'long', year: 'numeric' })})` };
    }

    if (periodPreset === 'this_year') {
      const yearStart = `${today.getFullYear()}-01-01`;
      return { startDate: yearStart, endDate: todayStr, dateFilterName: `Tahun ${today.getFullYear()}` };
    }

    if (periodPreset === 'custom' && customStartDate && customEndDate) {
      return {
        startDate: customStartDate,
        endDate: customEndDate,
        dateFilterName: `${customStartDate} s/d ${customEndDate}`,
      };
    }

    return { startDate: undefined, endDate: undefined, dateFilterName: 'Semua Periode Transaksi' };
  }, [periodPreset, customStartDate, customEndDate]);

  // Generate the CSV data & preview
  const generated = useMemo(() => {
    return generateAccountingCSV({
      reportType,
      delimiter,
      startDate,
      endDate,
      dateFilterName,
      storeProfile,
      transactions,
      expenses,
      products,
      customers,
      cashierName: currentUser?.fullName || 'Administrator Toko',
    });
  }, [
    reportType,
    delimiter,
    startDate,
    endDate,
    dateFilterName,
    storeProfile,
    transactions,
    expenses,
    products,
    customers,
    currentUser,
  ]);

  // Parse lines for table preview
  const parsedPreviewRows = useMemo(() => {
    // Strip BOM for preview
    const cleanContent = generated.csvContent.replace(/^\uFEFF/, '');
    const lines = cleanContent.split('\r\n').filter((l) => l.trim().length > 0);
    return lines.map((line) => {
      // Split by delimiter considering quotes
      const regex = new RegExp(`(?:"([^"]*(?:""[^"]*)*)"|([^"${delimiter}\\r\\n]+))`, 'g');
      const cells: string[] = [];
      // Simple splitting if no special quotes or tab
      if (delimiter === '\t' || !line.includes('"')) {
        return line.split(delimiter);
      }
      // Accurate CSV regex parse
      let match;
      const rowPattern = delimiter === ';' ? /("([^"]|"")*"|[^;]*)(;|$)/g : /("([^"]|"")*"|[^,]*)(,|$)/g;
      const rowCells: string[] = [];
      let entry: RegExpExecArray | null;
      while ((entry = rowPattern.exec(line)) !== null) {
        let cell = entry[1];
        if (cell === undefined || cell === '') {
          rowCells.push('');
        } else if (cell.startsWith('"') && cell.endsWith('"')) {
          rowCells.push(cell.slice(1, -1).replace(/""/g, '"'));
        } else {
          rowCells.push(cell);
        }
        if (entry.index + entry[0].length >= line.length) break;
      }
      return rowCells.length > 0 ? rowCells : line.split(delimiter);
    });
  }, [generated.csvContent, delimiter]);

  if (!isOpen) return null;

  const handleDownload = () => {
    downloadCSV(generated.csvContent, generated.filename);
    showToast(`File ${generated.filename} berhasil diunduh.`, 'success');
    onClose();
  };

  const handleCopyClipboard = async () => {
    try {
      // For clipboard, TSV is the gold standard that pastes flawlessly into Excel & Google Sheets
      const tsvData = generateAccountingCSV({
        reportType,
        delimiter: '\t',
        startDate,
        endDate,
        dateFilterName,
        storeProfile,
        transactions,
        expenses,
        products,
        customers,
        cashierName: currentUser?.fullName || 'Administrator Toko',
      });
      await navigator.clipboard.writeText(tsvData.csvContent.replace(/^\uFEFF/, ''));
      setIsCopied(true);
      showToast('Tabel disalin. Buka Excel lalu tempel (Ctrl+V).', 'success');
      setTimeout(() => setIsCopied(false), 3000);
    } catch (err) {
      showToast('Gagal menyalin ke clipboard', 'error');
    }
  };

  const reportOptions: { id: AccountingReportType; title: string; desc: string; icon: any }[] = [
    {
      id: 'sales_journal',
      title: 'Jurnal Penjualan',
      desc: 'Daftar nota, kasir, pelanggan, produk, diskon, pajak, omzet, dan margin.',
      icon: ShoppingBag,
    },
    {
      id: 'profit_loss',
      title: 'Laba dan Rugi',
      desc: 'Pendapatan bersih, HPP, laba kotor, biaya operasional, dan laba bersih.',
      icon: TrendingUp,
    },
    {
      id: 'cashflow_ledger',
      title: 'Buku Kas dan Arus Kas',
      desc: 'Mutasi kas masuk dan keluar, keterangan, pihak terkait, serta saldo berjalan.',
      icon: Wallet,
    },
    {
      id: 'product_sales',
      title: 'Rekap per Produk',
      desc: 'Harga beli, harga jual, jumlah terjual, omzet, laba kotor, dan margin tiap produk.',
      icon: BarChart3,
    },
    {
      id: 'all_in_one',
      title: 'Laporan Lengkap',
      desc: 'Ringkasan usaha, laba rugi, dan jurnal penjualan dalam satu file.',
      icon: FileText,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="flex flex-col w-full max-w-5xl rounded-xl border border-slate-200 bg-white overflow-hidden max-h-[92vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700">
              <FileSpreadsheet className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-slate-900 truncate">
                Ekspor Laporan ke Spreadsheet
              </h2>
              <p className="text-xs text-slate-500">
                Format CSV siap dibuka di Microsoft Excel, Google Sheets, atau aplikasi pembukuan.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela ekspor"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body: Controls & Preview */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Step 1: Select Report Type */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2.5">
              1. Pilih jenis laporan
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {reportOptions.map((opt) => {
                const Icon = opt.icon;
                const isSelected = reportType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setReportType(opt.id)}
                    className={`flex flex-col text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-indigo-700 bg-indigo-50/70'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 mb-1.5">
                      <div
                        className={`p-1.5 rounded-lg ${
                          isSelected ? 'bg-indigo-700 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          isSelected ? 'text-indigo-800' : 'text-slate-900'
                        }`}
                      >
                        {opt.title}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2">
                      {opt.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2 & 3: Filter & Format Settings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
            {/* Periode Filter */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-slate-500" />
                <span>2. Periode transaksi</span>
              </label>
              <select
                value={periodPreset}
                onChange={(e) => setPeriodPreset(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-indigo-700 focus:outline-none"
              >
                <option value="this_month">Bulan ini</option>
                <option value="last_month">Bulan lalu</option>
                <option value="today">Hari ini</option>
                <option value="last_7_days">7 hari terakhir</option>
                <option value="this_year">Tahun ini</option>
                <option value="all">Semua periode</option>
                <option value="custom">Pilih tanggal sendiri</option>
              </select>

              {periodPreset === 'custom' && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <span className="text-[11px] text-slate-500 block mb-1">Dari tanggal</span>
                    <input
                      type="date"
                      value={customStartDate}
                      onChange={(e) => setCustomStartDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500 block mb-1">Sampai tanggal</span>
                    <input
                      type="date"
                      value={customEndDate}
                      onChange={(e) => setCustomEndDate(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-700 focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Separator / Delimiter Settings */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Settings2 className="h-3.5 w-3.5 text-slate-500" />
                <span>3. Pemisah kolom file</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setDelimiter(';')}
                  className={`p-2 rounded-lg text-xs font-medium border transition-colors text-center cursor-pointer ${
                    delimiter === ';'
                      ? 'bg-indigo-700 text-white border-indigo-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Titik koma (;)
                  <span className="block text-[10px] font-normal opacity-80 mt-0.5">Excel Windows</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDelimiter(',')}
                  className={`p-2 rounded-lg text-xs font-medium border transition-colors text-center cursor-pointer ${
                    delimiter === ','
                      ? 'bg-indigo-700 text-white border-indigo-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Koma (,)
                  <span className="block text-[10px] font-normal opacity-80 mt-0.5">Google Sheets</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDelimiter('\t')}
                  className={`p-2 rounded-lg text-xs font-medium border transition-colors text-center cursor-pointer ${
                    delimiter === '\t'
                      ? 'bg-indigo-700 text-white border-indigo-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  Tab (\t)
                  <span className="block text-[10px] font-normal opacity-80 mt-0.5">Salin tempel</span>
                </button>
              </div>
              <p className="text-[11px] text-slate-500 leading-snug">
                Pilih titik koma (;) agar kolom langsung terpisah rapi saat dibuka di Microsoft Excel.
              </p>
            </div>
          </div>

          {/* Step 4: Live Table Preview */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <TableIcon className="h-3.5 w-3.5 text-slate-500" />
                <span>Pratinjau isi laporan</span>
              </label>
              <div className="inline-flex items-center bg-slate-100 border border-slate-200 rounded-lg p-1 gap-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewTab('table')}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    previewTab === 'table'
                      ? 'bg-white text-slate-900 border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tabel
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('raw')}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    previewTab === 'raw'
                      ? 'bg-white text-slate-900 border border-slate-200'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Teks CSV
                </button>
              </div>
            </div>

            {previewTab === 'table' ? (
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                <div className="max-h-64 overflow-x-auto overflow-y-auto scrollbar-thin">
                  <table className="w-full text-left text-xs border-collapse font-sans">
                    <tbody>
                      {parsedPreviewRows.slice(0, 15).map((row, rIdx) => {
                        const isHeader = rIdx === 7 || row[0]?.toString().includes('---') || row[0]?.toString().startsWith('===');
                        const isTotal = row[0]?.toString().includes('TOTAL') || row[0]?.toString().includes('LABA BERSIH');

                        return (
                          <tr
                            key={rIdx}
                            className={`border-b border-slate-100 ${
                              isHeader
                                ? 'bg-slate-50 font-semibold text-slate-900 uppercase text-[10px]'
                                : isTotal
                                ? 'bg-amber-50/70 font-semibold text-slate-900'
                                : 'hover:bg-slate-50/70 text-slate-600'
                            }`}
                          >
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={`px-3 py-2 whitespace-nowrap border-r border-slate-100 last:border-r-0 ${
                                  !isNaN(Number(cell)) && cell !== '' && cell.length < 15
                                    ? 'text-right font-mono tabular-nums text-[11px]'
                                    : ''
                                }`}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {parsedPreviewRows.length > 15 && (
                  <div className="bg-slate-50 px-4 py-2 border-t border-slate-200 text-[11px] text-slate-500 text-center">
                    Menampilkan 15 dari {parsedPreviewRows.length} baris. Seluruh baris tetap ikut saat diunduh.
                  </div>
                )}
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl bg-slate-900 p-3.5 max-h-60 overflow-auto font-mono text-[11px] text-slate-200">
                <pre>{generated.csvContent.replace(/^\uFEFF/, '').slice(0, 2000)}</pre>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50">
          <div className="text-xs text-slate-500 truncate max-w-full">
            Nama file: <strong className="text-slate-900 font-mono font-medium">{generated.filename}</strong>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleCopyClipboard}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isCopied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              <span>{isCopied ? 'Tersalin' : 'Salin tabel'}</span>
            </button>

            <button
              id="btn-confirm-download-csv"
              type="button"
              onClick={handleDownload}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 rounded-lg bg-indigo-700 px-5 py-2 text-xs sm:text-sm font-medium text-white hover:bg-indigo-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" />
              <span>Unduh CSV</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
