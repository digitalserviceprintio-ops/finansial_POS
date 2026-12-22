import React, { useState } from 'react';
import {
  ShieldCheck,
  PackageCheck,
  FileSpreadsheet,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Mail,
  Phone,
  PieChart,
  Monitor,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DelPOSLogo } from '../components/brand/DelPOSLogo';
import { APP_CONFIG } from '../utils/appConfig';

export const AboutView: React.FC = () => {
  const { setCurrentTab } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const faqs = [
    {
      q: `Bagaimana cara mencatat penjualan di ${APP_CONFIG.brand}?`,
      a: 'Buka menu Kasir (POS), pilih produk atau scan barcode, lalu pilih metode pembayaran Tunai, Transfer Bank, atau Kartu Debit. Struk bisa langsung dicetak ke printer thermal Bluetooth atau RawBT.',
    },
    {
      q: 'Apakah pelanggan bisa pesan sendiri lewat QR katalog?',
      a: 'Ya. Pelanggan cukup memindai QR katalog dari HP mereka, memilih menu, lalu mengirim pesanan. Pesanan masuk otomatis ke halaman Antrian supaya kasir bisa langsung memproses dan mencetak struknya.',
    },
    {
      q: 'Bagaimana laporan laba rugi dihitung?',
      a: 'Laporan keuangan menghitung penjualan bersih, modal barang (HPP), laba kotor, dan pengeluaran operasional secara otomatis dari transaksi dan catatan biaya yang Anda masukkan.',
    },
    {
      q: 'Bagaimana cara menambah produk baru?',
      a: 'Masuk ke menu Produk, lalu tekan tombol Tambah Produk. Isi nama barang, kategori, harga modal, harga jual, dan jumlah stok awal.',
    },
    {
      q: 'Apakah data usaha tersimpan dengan aman?',
      a: 'Ya. Seluruh transaksi, daftar produk, dan catatan arus kas tersimpan di perangkat Anda dan dapat dicadangkan kapan saja ke file JSON, CSV, atau Google Spreadsheet.',
    },
  ];

  const features = [
    {
      icon: Monitor,
      title: 'Kasir harian yang cepat',
      desc: 'Cari produk berdasarkan kategori atau scan barcode, hitung pajak otomatis, dan cetak struk thermal Bluetooth maupun RawBT.',
    },
    {
      icon: PackageCheck,
      title: 'Kontrol stok otomatis',
      desc: 'Stok barang langsung berkurang setiap transaksi selesai, dilengkapi pengingat saat persediaan mulai menipis.',
    },
    {
      icon: PieChart,
      title: 'Ringkasan laba dan rugi',
      desc: 'Lihat penjualan bersih, HPP, laba kotor, biaya operasional, dan margin usaha per bulan tanpa hitung manual.',
    },
    {
      icon: FileSpreadsheet,
      title: 'Arus kas dan ekspor laporan',
      desc: 'Catat pemasukan dan pengeluaran harian, lalu ekspor laporan ke PDF, CSV, atau file cadangan JSON.',
    },
  ];

  return (
    <div id="about-view" className="space-y-6 max-w-5xl mx-auto">
      {/* Intro Header */}
      <section className="rounded-xl bg-white dark:bg-[#15171C] border border-slate-200 dark:border-zinc-800 p-6 sm:p-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-8 space-y-3">
            <p className="text-xs font-medium text-slate-600 dark:text-zinc-300">
              {APP_CONFIG.brand} · Versi {APP_CONFIG.version}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
              Kasir dan pembukuan harian untuk usaha kecil
            </h1>
            <p className="text-sm text-slate-600 dark:text-zinc-300 leading-relaxed max-w-2xl">
              Membantu Anda melayani pembeli lebih cepat, merapikan antrian pesanan, memantau stok,
              dan membaca laporan keuangan usaha setiap bulan dari satu tempat.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setCurrentTab('pos')}
                className="rounded-lg bg-slate-900 dark:bg-orange-500 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600 dark:hover:bg-orange-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Buka Kasir
              </button>
              <button
                type="button"
                onClick={() => setCurrentTab('orders')}
                className="rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Lihat Antrian Pesanan
              </button>
            </div>
          </div>

          <div className="md:col-span-4 flex justify-start md:justify-end">
            <div className="flex items-center justify-center p-5 rounded-xl bg-slate-50 dark:bg-zinc-900/80 border border-slate-200 dark:border-zinc-700/80">
              <DelPOSLogo variant="default" size="lg" showPoweredBy={false} />
            </div>
          </div>
        </div>
      </section>

      {/* Feature List */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Fitur utama</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {features.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="p-5 rounded-xl bg-white dark:bg-[#15171C] border border-slate-200 dark:border-zinc-800 space-y-2"
              >
                <div className="h-9 w-9 rounded-lg bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 flex items-center justify-center">
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Security Notice */}
      <section className="flex items-start gap-3.5 p-5 rounded-xl bg-slate-50 dark:bg-[#181B22] border border-slate-200 dark:border-zinc-800">
        <div className="h-9 w-9 rounded-lg bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 flex items-center justify-center shrink-0">
          <ShieldCheck className="h-4.5 w-4.5" />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Penyimpanan dan privasi data</h3>
          <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed">
            Data transaksi, harga barang, dan pembukuan Anda dikelola oleh sistem{' '}
            <strong className="font-semibold text-slate-900 dark:text-white">microdata2r</strong> dan dapat dicadangkan
            secara rutin agar riwayat usaha tetap aman saat berpindah perangkat.
          </p>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#15171C] overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-4 border-b border-slate-200 dark:border-zinc-800">
          <HelpCircle className="h-4 w-4 text-slate-500 dark:text-zinc-400" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Pertanyaan umum</h2>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-zinc-800/80">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx} className="px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 text-left text-xs font-semibold text-slate-900 dark:text-zinc-100 hover:text-orange-700 dark:hover:text-orange-300 transition-colors cursor-pointer"
                >
                  <span>{faq.q}</span>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 text-slate-500 dark:text-zinc-400 shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500 dark:text-zinc-400 shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <p className="mt-2 text-xs text-slate-600 dark:text-zinc-300 leading-relaxed pr-6">{faq.a}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Contact Support */}
      <section
        id="about-support-card"
        className="p-5 rounded-xl bg-white dark:bg-[#15171C] border border-slate-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
      >
        <div className="flex items-center gap-3">
          <DelPOSLogo variant="icon-only" size="md" />
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">Butuh bantuan?</p>
            <p className="text-slate-600 dark:text-zinc-300">Hubungi dukungan {APP_CONFIG.brand} bila ada kendala penggunaan</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            id="link-support-email"
            href="mailto:digitalserviceprint.io@gmail.com"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2 font-medium text-slate-800 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            title="Kirim email ke digitalserviceprint.io@gmail.com"
          >
            <Mail className="h-3.5 w-3.5 text-slate-500 dark:text-zinc-400" />
            <span>digitalserviceprint.io@gmail.com</span>
          </a>
          <a
            id="link-support-phone"
            href="tel:082186371356"
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-white px-3.5 py-2 font-semibold text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0 tabular-nums"
            title="Hubungi telepon atau WhatsApp 082186371356"
          >
            <Phone className="h-3.5 w-3.5" />
            <span>082186371356</span>
          </a>
        </div>
      </section>
    </div>
  );
};
