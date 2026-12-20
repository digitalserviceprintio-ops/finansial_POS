import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { InteractiveNotificationModal, InteractivePopupData } from './modals/InteractiveNotificationModal';
import { soundManager, sendBrowserNotification } from '../utils/soundAlert';

export const NotificationPopupManager: React.FC = () => {
  const {
    completedTransaction,
    setCompletedTransaction,
    isReceiptModalOpen,
    setIsReceiptModalOpen,
    customerOrders,
    products,
    setCurrentTab,
    formatCurrency,
  } = useApp();

  const [activePopup, setActivePopup] = useState<InteractivePopupData | null>(null);

  // Keep track of processed transaction & order IDs to avoid duplicate popups
  const lastProcessedTrxId = useRef<string | null>(null);
  const lastProcessedOrderId = useRef<string | null>(null);
  const lastStockAlertTime = useRef<number>(0);

  // 1. Listen for new completed transaction
  useEffect(() => {
    if (completedTransaction && completedTransaction.id !== lastProcessedTrxId.current) {
      lastProcessedTrxId.current = completedTransaction.id;

      // Play success audio chime
      soundManager.playSuccessChime();

      // Trigger Browser Web Notification
      sendBrowserNotification('Transaksi Kasir Berhasil!', {
        body: `No: ${completedTransaction.orderNumber} • Total: ${formatCurrency(completedTransaction.total)} • ${completedTransaction.paymentMethod}`,
      });

      // Avoid covering the receipt modal when it is already open
      if (!isReceiptModalOpen) {
        setActivePopup({
          id: completedTransaction.id,
          type: 'success',
          title: 'Transaksi Kasir Berhasil Disimpan!',
          message: `Faktur ${completedTransaction.orderNumber} senilai ${formatCurrency(completedTransaction.total)} telah tercatat ke dalam laporan pembukuan.`,
          subMessage: `Kasir: ${completedTransaction.cashierName} • Metode: ${completedTransaction.paymentMethod} • Item: ${completedTransaction.items.length} jenis barang.`,
          actionLabel: 'Cetak Struk Transaksi',
          onAction: () => {
            setIsReceiptModalOpen(true);
          },
          secondaryActionLabel: 'Transaksi Baru',
          onSecondaryAction: () => {
            setCompletedTransaction(null);
          },
        });
      }
    }
  }, [completedTransaction, isReceiptModalOpen, formatCurrency, setIsReceiptModalOpen, setCompletedTransaction]);

  // 2. Listen for new incoming customer orders (from Catalog QR)
  useEffect(() => {
    const pendingOrders = customerOrders.filter((o) => o.status === 'MENUNGGU');
    if (pendingOrders.length > 0) {
      const latestOrder = pendingOrders[0];
      if (latestOrder && latestOrder.id !== lastProcessedOrderId.current) {
        lastProcessedOrderId.current = latestOrder.id;

        // Play alert audio chime
        soundManager.playAlertChime();

        // Browser Web Notification
        sendBrowserNotification('Pesanan Pelanggan Baru Masuk!', {
          body: `Antrian #${latestOrder.queueNumber} oleh ${latestOrder.customerName} (${latestOrder.tableOrRoom || 'Pesanan'})`,
        });

        // Show interactive popup
        setActivePopup({
          id: latestOrder.id,
          type: 'order',
          title: `Pesanan Baru Masuk: Antrian #${latestOrder.queueNumber}`,
          message: `Pelanggan ${latestOrder.customerName} baru saja memesan ${latestOrder.items.length} item melalui Menu QR Mandiri.`,
          subMessage: `${latestOrder.tableOrRoom || 'Pesanan'} • Total: ${formatCurrency(latestOrder.total)}`,
          actionLabel: 'Lihat Antrian Pesanan',
          onAction: () => {
            setCurrentTab('orders');
          },
          secondaryActionLabel: 'Tutup',
        });
      }
    }
  }, [customerOrders, formatCurrency, setCurrentTab]);

  return (
    <InteractiveNotificationModal
      data={activePopup}
      onClose={() => setActivePopup(null)}
    />
  );
};
