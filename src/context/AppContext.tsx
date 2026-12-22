import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  Product,
  CartItem,
  Transaction,
  ExpenseRecord,
  Customer,
  StoreProfile,
  MainTab,
  ReportSubTab,
  PaymentMethod,
  CategoryItem,
  AuthUser,
  DeviceSession,
  BackupData,
  AppLicense,
  InAppNotification,
  CustomerOrder,
  CustomerOrderStatus,
  GoogleSheetsConfig,
  GoogleSheetsSyncLog,
  AutoBackupSchedule,
  AutoBackupLog,
} from '../types';
import {
  initialProducts,
  initialTransactions,
  initialExpenses,
  initialCustomers,
  initialStoreProfile,
  initialCategories,
  initialCustomerOrders,
} from '../data/mockData';
import { SecureVault, generateTenantId, validatePassword, validateEmailAddress, hashPassword, hashPasswordSync, verifyPasswordHash } from '../utils/security';
import { LicenseManager } from '../utils/licenseManager';
import { sendPayloadToGoogleAppsScript } from '../utils/googleAppsScript';
import {
  auth,
  signInWithGoogleFirebase,
  signOutFirebase,
  testConnection,
  fetchRegisteredUsersFromFirestore,
  saveUserToFirestore,
  getUserFromFirestoreByEmail,
  getUserFromFirestoreByPhoneOrEmail,
  setUserActiveSessionInFirestore,
  clearUserActiveSessionInFirestore,
  subscribeToUserSession,
} from '../utils/firebase';
import { getCurrentDeviceInfo, getDeviceId, CurrentDeviceInfo } from '../utils/deviceInfo';
import { sendRealVerificationEmail } from '../utils/emailService';
import {
  sendWhatsAppOtp as sendWhatsAppOtpService,
  cleanWhatsAppNumber,
  formatDisplayPhone,
  validateIndonesianPhoneNumber,
} from '../utils/whatsappService';
import {
  uploadBackupToGoogleDrive,
  uploadBackupToCloudStorage,
  isScheduleDue,
  formatBytes,
} from '../utils/googleDriveBackup';

interface ToastNotification {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  message: string;
}

export interface SimulatedEmail {
  to: string;
  subject: string;
  code: string;
  sentAt: string;
  previewText: string;
  type?: 'verification' | 'reset_password';
  resetLink?: string;
}

interface AppContextType {
  // Navigation & View
  currentTab: MainTab;
  setCurrentTab: (tab: MainTab) => void;
  reportSubTab: ReportSubTab;
  setReportSubTab: (subTab: ReportSubTab) => void;
  isMobileSimulation: boolean;
  setIsMobileSimulation: (val: boolean) => void;
  searchGlobalQuery: string;
  setSearchGlobalQuery: (query: string) => void;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean) => void;

  // Authentication & Users
  currentUser: AuthUser | null;
  isAuthenticated: boolean;
  registeredUsers: AuthUser[];
  registerDirectly: (params: {
    fullName: string;
    businessName: string;
    phone: string;
    email?: string;
    password?: string;
  }) => Promise<{ success: boolean; message: string; user?: AuthUser }>;
  sendVerificationEmail: (
    email: string,
    fullName: string,
    businessName: string,
    phone: string,
    password?: string
  ) => Promise<{
    success: boolean;
    code: string;
    emailSent: boolean;
    configured: boolean;
    error?: string;
    message?: string;
  }>;
  verifyEmailCode: (email: string, code: string) => { success: boolean; message: string };
  confirmEmailVerification: (code: string, emailOverride?: string) => Promise<{ success: boolean; message: string }>;
  resendVerificationCode: (email: string) => Promise<{
    code: string;
    emailSent: boolean;
    configured: boolean;
    error?: string;
    message?: string;
  }>;
  updateUserEmail: (newEmail: string) => Promise<{ success: boolean; message: string }>;
  pendingEmailVerification: { email: string; code: string; expiresAt: number; devCode?: string } | null;
  verifyOtpCode: (identifier: string, code: string) => { success: boolean; message: string };
  sendWhatsAppOtp: (
    phone: string,
    fullName: string,
    businessName: string,
    email: string,
    password?: string
  ) => Promise<{
    success: boolean;
    code: string;
    phone: string;
    waLink: string;
    dispatchedViaApi: boolean;
    apiMessage?: string;
  }>;
  resendWhatsAppOtp: (phone: string, email?: string) => Promise<{
    success: boolean;
    code: string;
    phone: string;
    waLink: string;
    dispatchedViaApi: boolean;
    apiMessage?: string;
  }>;
  sendPasswordResetLink: (email: string) => Promise<{ success: boolean; message: string; resetLink?: string }>;
  resetUserPassword: (email: string, token: string, newPassword: string) => Promise<{ success: boolean; message: string }>;
  loginWithCredentials: (
    email: string,
    passwordOrPin?: string,
    forceOverride?: boolean
  ) => Promise<{
    success: boolean;
    message: string;
    isDeviceConflict?: boolean;
    conflictSession?: DeviceSession;
    userEmail?: string;
  }>;
  loginWithGoogle: () => Promise<{ success: boolean; message: string }>;
  currentDeviceInfo: CurrentDeviceInfo;
  logoutUser: () => Promise<void>;

  // Auto-Lock & Session Security
  isAppLocked: boolean;
  setIsAppLocked: (locked: boolean) => void;
  lockDurationMinutes: number;
  setLockDurationMinutes: (minutes: number) => void;
  lockAppNow: () => void;
  unlockApp: (passwordOrPin: string) => Promise<{ success: boolean; message: string }>;
  lastActiveTimestamp: number;
  updateActivity: () => void;

  // Simulated Email Modal
  isEmailModalOpen: boolean;
  setIsEmailModalOpen: (open: boolean) => void;
  latestSimulatedEmail: SimulatedEmail | null;

  // Store & Profile
  storeProfile: StoreProfile;
  updateStoreProfile: (profile: Partial<StoreProfile>) => void;
  cashierName: string;
  setCashierName: (name: string) => void;

  // Categories
  categories: CategoryItem[];
  addCategory: (cat: Omit<CategoryItem, 'id' | 'slug'>) => void;
  updateCategory: (id: string, updated: Partial<CategoryItem>) => void;
  deleteCategory: (id: string) => void;

  // Products
  products: Product[];
  addProduct: (product: Omit<Product, 'id'>) => void;
  updateProduct: (id: string, updated: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  restockProduct: (id: string, amount: number) => void;

  // Cart (POS)
  cart: CartItem[];
  addToCart: (product: Product) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  selectedCustomer: Customer | null;
  setSelectedCustomer: (cust: Customer | null) => void;

  // Transactions & Checkout
  transactions: Transaction[];
  expenses: ExpenseRecord[];
  addExpense: (expense: Omit<ExpenseRecord, 'id' | 'timestamp'>) => void;
  deleteExpense: (id: string) => void;
  deleteTransaction: (id: string) => void;
  updateTransactionStatus: (id: string, status: 'Selesai' | 'Dibatalkan' | 'Tertunda') => void;
  reprintReceipt: (trx: Transaction) => void;
  // Customers
  customers: Customer[];
  addCustomer: (customer: Omit<Customer, 'id'>) => Customer;
  updateCustomer: (id: string, updated: Partial<Customer>) => void;
  deleteCustomer: (id: string) => void;
  recordCustomerDebtPayment: (customerId: string, amount: number) => void;
  adjustCustomerPoints: (customerId: string, pointsDelta: number) => void;

  // Checkout modal flow
  isPaymentModalOpen: boolean;
  setIsPaymentModalOpen: (open: boolean) => void;
  pendingPaymentMethod: PaymentMethod;
  setPendingPaymentMethod: (method: PaymentMethod) => void;
  completedTransaction: Transaction | null;
  setCompletedTransaction: (trx: Transaction | null) => void;
  isReceiptModalOpen: boolean;
  setIsReceiptModalOpen: (open: boolean) => void;
  processPayment: (
    method: PaymentMethod,
    cashGiven?: number,
    paymentDetails?: {
      bankName?: string;
      bankRefNumber?: string;
      cardLastDigits?: string;
      qrisRefNumber?: string;
    }
  ) => Transaction;

  // Backup & Restore
  exportBackupJson: () => BackupData;
  restoreBackupJson: (backupData: BackupData, mode: 'replace' | 'merge') => { success: boolean; message: string };

  // Notification Toast
  toasts: ToastNotification[];
  showToast: (message: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  dismissToast: (id: string) => void;

  // In-App Notification Center
  notifications: InAppNotification[];
  unreadNotificationCount: number;
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  clearNotifications: () => void;
  deleteNotification: (id: string) => void;
  addCustomNotification: (notif: Omit<InAppNotification, 'id' | 'timestamp' | 'isRead'>) => void;

  // Licensing & Software Monetization
  currentLicense: AppLicense;
  activateLicenseKey: (serialKey: string) => { success: boolean; message: string; license?: AppLicense };
  refreshLicense: () => void;
  isSuperAdminOpen: boolean;
  setIsSuperAdminOpen: (open: boolean) => void;
  openSuperAdminPortal: () => void;

  // Customer Self-Order & Queue System
  customerOrders: CustomerOrder[];
  addCustomerOrder: (
    order: Omit<CustomerOrder, 'id' | 'queueNumber' | 'orderTime' | 'orderTimestamp' | 'status'>
  ) => CustomerOrder;
  updateCustomerOrderStatus: (orderId: string, status: CustomerOrderStatus, isPaid?: boolean) => void;
  deleteCustomerOrder: (orderId: string) => void;
  transferOrderToPOSCart: (order: CustomerOrder) => void;
  isCatalogQRModalOpen: boolean;
  setIsCatalogQRModalOpen: (open: boolean) => void;

  // Google Apps Script & Google Spreadsheet Integration
  googleSheetsConfig: GoogleSheetsConfig;
  updateGoogleSheetsConfig: (config: Partial<GoogleSheetsConfig>) => void;
  googleSheetsSyncLogs: GoogleSheetsSyncLog[];
  syncAllToGoogleSheets: () => Promise<{ success: boolean; message: string }>;
  testGoogleSheetsConnection: () => Promise<{ success: boolean; message: string }>;
  clearGoogleSheetsLogs: () => void;

  // Automated Financial Backup Scheduling & Google Drive / Cloud
  autoBackupSchedule: AutoBackupSchedule;
  updateAutoBackupSchedule: (schedule: Partial<AutoBackupSchedule>) => void;
  autoBackupLogs: AutoBackupLog[];
  runAutoBackupNow: () => Promise<{ success: boolean; message: string; driveLink?: string }>;
  deleteAutoBackupLog: (id: string) => void;
  clearAutoBackupLogs: () => void;
  isAutoBackupRunning: boolean;

  // PWA & Android APK Installation
  isPwaInstallModalOpen: boolean;
  setIsPwaInstallModalOpen: (open: boolean) => void;

  // Owner Profile Photo Management
  isEditProfilePhotoModalOpen: boolean;
  setIsEditProfilePhotoModalOpen: (open: boolean) => void;

  // Utilities
  formatCurrency: (amount: number) => string;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const initialAuthUsers: AuthUser[] = [
  {
    id: 'USR-001',
    fullName: 'Budi Santoso',
    email: 'budi.santoso@tokokita.id',
    phone: '081234567890',
    businessName: 'Kopi & Resto Nusantara',
    role: 'owner',
    isEmailVerified: true,
    avatarUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBJ_UeVtMqix0sJCZHs2TtKM5-d72Pea84EAktZj50a8963OhMvLReqs1NHQ5_GHU31yQIOvnrJgSfVJ_GeiKlPatJEFijCOybVvFFiMGK5NOxgk9QrAVW_iXOt0iW_JoPaZYQPCnyP7yXiRGmSsKfKm7wGSICkKlm5wlq8E4GuzgUAsgAUa1swPQ-m8CDYgnJ9jjXFUt_9CTSEQH_yEVGaOFNO6eA39ylX7lz2CTC7oAh5YPsc0Mc',
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
  },
  {
    id: 'USR-002',
    fullName: 'Siti Aisyah',
    email: 'siti.aisyah@tokokita.id',
    phone: '081298765432',
    businessName: 'Kopi & Resto Nusantara',
    role: 'cashier',
    isEmailVerified: true,
    avatarUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCoLtV3Bv2OBXPlq_WrGjzOKb2hx7Pr3DOTjypa8dkEKduOjjWvN91FeXpeuVJDGRacnpFhqLouF2glsjyg154-ONwKg9-AXq2ylnHCQIAwb0pQ9662t3tt1reJkfrz46PuKvm9rTpygmqRrJUs0iC2FvO13DZ8nlMx-0eSm-8yba6zLFIndlcCVnmVfynCOWQHJRodfFxaOXcZ1AmWZ9mFAugAFABkMmuQ6rlyglKy280HkFHaQKc',
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
  },
];

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Navigation & UI States
  const [currentTab, setCurrentTab] = useState<MainTab>(() => {
    const isExplicitlyLoggedOut = typeof window !== 'undefined' && localStorage.getItem('finansialpro_logged_out') === 'true';
    return isExplicitlyLoggedOut ? 'login' : 'dashboard';
  });
  const [reportSubTab, setReportSubTab] = useState<ReportSubTab>('cashflow');
  const [isMobileSimulation, setIsMobileSimulation] = useState<boolean>(false);
  const [searchGlobalQuery, setSearchGlobalQuery] = useState<string>('');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(() => {
    return typeof window !== 'undefined' ? window.innerWidth >= 1024 : false;
  });

  // Google Apps Script & Google Sheets Sync State
  const [googleSheetsConfig, setGoogleSheetsConfig] = useState<GoogleSheetsConfig>(() => {
    const saved = localStorage.getItem('delpos_google_sheets_config');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // ignore
      }
    }
    return {
      enabled: false,
      webAppUrl: '',
      autoSyncTransactions: true,
      autoSyncProducts: true,
      autoSyncExpenses: true,
      autoSyncOrders: true,
      lastSyncStatus: 'idle',
    };
  });

  const [googleSheetsSyncLogs, setGoogleSheetsSyncLogs] = useState<GoogleSheetsSyncLog[]>(() => {
    try {
      const saved = localStorage.getItem('delpos_google_sheets_logs');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Auto-persist Google Sheets Config & Logs
  useEffect(() => {
    localStorage.setItem('delpos_google_sheets_config', JSON.stringify(googleSheetsConfig));
  }, [googleSheetsConfig]);

  useEffect(() => {
    localStorage.setItem('delpos_google_sheets_logs', JSON.stringify(googleSheetsSyncLogs.slice(0, 50)));
  }, [googleSheetsSyncLogs]);

  // Auth & User Management
  const [registeredUsers, setRegisteredUsers] = useState<AuthUser[]>(() => {
    try {
      const saved = localStorage.getItem('finansialpro_registered_users');
      return saved ? JSON.parse(saved) : initialAuthUsers;
    } catch {
      return initialAuthUsers;
    }
  });

  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    const isExplicitlyLoggedOut = typeof window !== 'undefined' && localStorage.getItem('finansialpro_logged_out') === 'true';
    if (isExplicitlyLoggedOut) {
      return null;
    }
    try {
      const saved = typeof window !== 'undefined' ? localStorage.getItem('finansialpro_current_user') : null;
      return saved ? JSON.parse(saved) : initialAuthUsers[0];
    } catch {
      return initialAuthUsers[0];
    }
  });

  const [currentDeviceInfo] = useState<CurrentDeviceInfo>(() => getCurrentDeviceInfo());

  // Auto-Lock Inactivity Security State (Default 10 minutes)
  const [lockDurationMinutes, setLockDurationMinutes] = useState<number>(() => {
    const saved = localStorage.getItem('delpos_lock_duration_minutes');
    return saved ? parseInt(saved, 10) : 10;
  });
  const [isAppLocked, setIsAppLocked] = useState<boolean>(false);
  const [lastActiveTimestamp, setLastActiveTimestamp] = useState<number>(Date.now());

  // Save lock duration setting
  useEffect(() => {
    localStorage.setItem('delpos_lock_duration_minutes', lockDurationMinutes.toString());
  }, [lockDurationMinutes]);

  // Active Tenant Partition Key
  const currentTenantId = currentUser
    ? generateTenantId(currentUser.id, currentUser.businessName)
    : 'tenant_kopi_resto_nu_001';

  // Super Admin Portal Mode
  const [isSuperAdminOpen, setIsSuperAdminOpen] = useState<boolean>(() => {
    return window.location.hash === '#superadmin' || new URLSearchParams(window.location.search).get('portal') === 'superadmin';
  });

  // Active Software License State
  const [currentLicense, setCurrentLicense] = useState<AppLicense>(() => {
    return LicenseManager.getTenantLicense(currentTenantId, currentUser?.businessName || 'Kopi & Resto Nusantara');
  });

  // Pending OTP verification cache (in-memory, sanitized)
  const [pendingVerifications, setPendingVerifications] = useState<{
    [email: string]: { code: string; expiresAt: number; userData: Partial<AuthUser> };
  }>({});

  // Pending Email Verification State (persisted so page reload retains verification state)
  const [pendingEmailVerification, setPendingEmailVerification] = useState<{
    email: string;
    code: string;
    expiresAt: number;
    devCode?: string;
  } | null>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('delpos_pending_email_verification');
        return saved ? JSON.parse(saved) : null;
      } catch {
        return null;
      }
    }
    return null;
  });

  // Simulated Email State
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [latestSimulatedEmail, setLatestSimulatedEmail] = useState<SimulatedEmail | null>(null);

  // Store & Settings (Isolated per Tenant Vault)
  const [storeProfile, setStoreProfile] = useState<StoreProfile>(() => {
    return SecureVault.getTenantItem<StoreProfile>(currentTenantId, 'store', initialStoreProfile);
  });

  const [cashierName, setCashierName] = useState<string>(() => {
    return currentUser?.fullName || 'Siti Aisyah';
  });

  const [categories, setCategories] = useState<CategoryItem[]>(() => {
    return SecureVault.getTenantItem<CategoryItem[]>(currentTenantId, 'categories', initialCategories);
  });

  const [products, setProducts] = useState<Product[]>(() => {
    return SecureVault.getTenantItem<Product[]>(currentTenantId, 'products', initialProducts);
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    return SecureVault.getTenantItem<Transaction[]>(currentTenantId, 'transactions', initialTransactions);
  });

  const [expenses, setExpenses] = useState<ExpenseRecord[]>(() => {
    return SecureVault.getTenantItem<ExpenseRecord[]>(currentTenantId, 'expenses', initialExpenses);
  });

  const [customers, setCustomers] = useState<Customer[]>(() => {
    return SecureVault.getTenantItem<Customer[]>(currentTenantId, 'customers', initialCustomers);
  });

  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(initialCustomers[0]);

  // Payment flow
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [pendingPaymentMethod, setPendingPaymentMethod] = useState<PaymentMethod>('Tunai');
  const [completedTransaction, setCompletedTransaction] = useState<Transaction | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  // Customer Self-Order & Queue System
  const [customerOrders, setCustomerOrders] = useState<CustomerOrder[]>(() => {
    return SecureVault.getTenantItem<CustomerOrder[]>(currentTenantId, 'customer_orders', initialCustomerOrders);
  });
  const [pendingQueueOrderId, setPendingQueueOrderId] = useState<string | null>(null);
  const [isCatalogQRModalOpen, setIsCatalogQRModalOpen] = useState<boolean>(false);
  const [isPwaInstallModalOpen, setIsPwaInstallModalOpen] = useState<boolean>(false);
  const [isEditProfilePhotoModalOpen, setIsEditProfilePhotoModalOpen] = useState<boolean>(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  // In-App Notification Center
  const [notifications, setNotifications] = useState<InAppNotification[]>(() => {
    return SecureVault.getTenantItem<InAppNotification[]>(currentTenantId, 'notifications', []);
  });

  // Save notifications to tenant vault
  useEffect(() => {
    SecureVault.setTenantItem(currentTenantId, 'notifications', notifications);
  }, [currentTenantId, notifications]);

  // Automated Financial Backup Scheduling (Google Drive & Cloud Firestore)
  const [autoBackupSchedule, setAutoBackupSchedule] = useState<AutoBackupSchedule>(() => {
    return SecureVault.getTenantItem<AutoBackupSchedule>(currentTenantId, 'auto_backup_schedule', {
      enabled: true,
      frequency: 'daily',
      backupTime: '21:00',
      backupDayOfWeek: 0,
      target: 'both',
      lastRunTimestamp: null,
      lastStatus: null,
      lastMessage: null,
    });
  });

  const [autoBackupLogs, setAutoBackupLogs] = useState<AutoBackupLog[]>(() => {
    return SecureVault.getTenantItem<AutoBackupLog[]>(currentTenantId, 'auto_backup_logs', []);
  });

  const [isAutoBackupRunning, setIsAutoBackupRunning] = useState(false);

  useEffect(() => {
    SecureVault.setTenantItem(currentTenantId, 'auto_backup_schedule', autoBackupSchedule);
  }, [currentTenantId, autoBackupSchedule]);

  useEffect(() => {
    SecureVault.setTenantItem(currentTenantId, 'auto_backup_logs', autoBackupLogs);
  }, [currentTenantId, autoBackupLogs]);

  // Automatic Low-Stock & Out-of-Stock Notification Engine
  useEffect(() => {
    if (!products || products.length === 0) return;

    setNotifications((prev) => {
      // Keep existing non-stock notifications or preserved read state
      const readIds = new Set(prev.filter((n) => n.isRead).map((n) => n.id));
      const existingMap = new Map<string, InAppNotification>(prev.map((n) => [n.id, n]));

      const generatedStockNotifs: InAppNotification[] = [];

      products.forEach((p) => {
        const threshold = p.minStockAlert ?? 5;
        if (p.stock <= 0) {
          const id = `notif-stock-empty-${p.id}`;
          const existing = existingMap.get(id);
          generatedStockNotifs.push({
            id,
            type: 'stock_empty',
            title: `Stok Habis: ${p.name}`,
            message: `Stok produk "${p.name}" telah habis (0 unit). Segera lakukan restok agar penjualan tidak terganggu.`,
            timestamp: existing?.timestamp || Date.now(),
            isRead: readIds.has(id),
            actionTab: 'products',
            productId: p.id,
            productName: p.name,
            currentStock: p.stock,
            minStockAlert: threshold,
            urgency: 'critical',
          });
        } else if (p.stock <= threshold) {
          const id = `notif-stock-low-${p.id}`;
          const existing = existingMap.get(id);
          generatedStockNotifs.push({
            id,
            type: 'stock_low',
            title: `Stok Menipis: ${p.name}`,
            message: `Tersisa ${p.stock} unit (Batas minimum: ${threshold} unit). Pertimbangkan untuk memesan kembali.`,
            timestamp: existing?.timestamp || Date.now(),
            isRead: readIds.has(id),
            actionTab: 'products',
            productId: p.id,
            productName: p.name,
            currentStock: p.stock,
            minStockAlert: threshold,
            urgency: 'warning',
          });
        }
      });

      // Keep non-stock notifications (e.g. system, backup, license)
      const nonStockNotifs = prev.filter((n) => n.type !== 'stock_low' && n.type !== 'stock_empty');

      // Combine and sort: critical unread first, then by timestamp descending
      const combined = [...generatedStockNotifs, ...nonStockNotifs].sort((a, b) => b.timestamp - a.timestamp);
      return combined;
    });
  }, [products]);

  const unreadNotificationCount = notifications.filter((n) => !n.isRead).length;

  const markNotificationAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  };

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    showToast('Semua notifikasi ditandai telah dibaca', 'info');
  };

  const clearNotifications = () => {
    setNotifications([]);
    showToast('Daftar notifikasi telah dibersihkan', 'info');
  };

  const deleteNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const addCustomNotification = (notif: Omit<InAppNotification, 'id' | 'timestamp' | 'isRead'>) => {
    const id = `notif-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newNotif: InAppNotification = {
      ...notif,
      id,
      timestamp: Date.now(),
      isRead: false,
    };
    setNotifications((prev) => [newNotif, ...prev]);
  };

  // Startup Security Sanitization
  useEffect(() => {
    SecureVault.sanitizeLegacyGlobalCache();
  }, []);

  // Sync current license when tenant changes
  useEffect(() => {
    const lic = LicenseManager.getTenantLicense(currentTenantId, currentUser?.businessName || storeProfile.name);
    setCurrentLicense(lic);
  }, [currentTenantId, currentUser]);

  // Synchronize Tenant Data Isolation Vaults
  useEffect(() => {
    localStorage.setItem('finansialpro_registered_users', JSON.stringify(registeredUsers));
  }, [registeredUsers]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('finansialpro_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('finansialpro_current_user');
    }
  }, [currentUser]);

  // Fetch and synchronize registered users across devices from Cloud Firestore
  useEffect(() => {
    let isMounted = true;

    async function syncFirestoreAccounts() {
      if (!auth.currentUser) return;
      try {
        await testConnection();
        const cloudUsers = await fetchRegisteredUsersFromFirestore();
        if (!isMounted) return;

        if (cloudUsers && cloudUsers.length > 0) {
          setRegisteredUsers((prevLocal) => {
            const userMap = new Map<string, AuthUser>();
            initialAuthUsers.forEach((u) => userMap.set(u.email.toLowerCase(), u));
            prevLocal.forEach((u) => userMap.set(u.email.toLowerCase(), u));
            cloudUsers.forEach((u) => userMap.set(u.email.toLowerCase(), u));
            const merged = Array.from(userMap.values());
            localStorage.setItem('finansialpro_registered_users', JSON.stringify(merged));
            return merged;
          });
        }
      } catch (err) {
        console.warn('Firestore initial sync notice:', err);
      }
    }

    syncFirestoreAccounts();
    return () => {
      isMounted = false;
    };
  }, []);

  // Real-time Single-Device Active Session Monitor:
  // If user is currently logged in on this device, and session is claimed by another device:
  useEffect(() => {
    if (!currentUser?.email) return;

    const myDeviceId = getDeviceId();
    const unsubscribe = subscribeToUserSession(currentUser.email, (session) => {
      // If another device became active with a different deviceId
      if (session && session.isActive && session.deviceId && session.deviceId !== myDeviceId) {
        showToast(
          `Akun Anda sedang masuk di perangkat lain (${session.deviceName || 'perangkat baru'}). Sesi di perangkat ini dihentikan.`,
          'warning'
        );
        localStorage.setItem('finansialpro_logged_out', 'true');
        localStorage.removeItem('finansialpro_current_user');
        setCurrentUser(null);
        setCurrentTab('login');
        setIsAppLocked(false);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [currentUser?.email]);

  useEffect(() => {
    SecureVault.setTenantItem(currentTenantId, 'store', storeProfile);
  }, [currentTenantId, storeProfile]);

  useEffect(() => {
    SecureVault.setTenantItem(currentTenantId, 'categories', categories);
  }, [currentTenantId, categories]);

  useEffect(() => {
    SecureVault.setTenantItem(currentTenantId, 'products', products);
  }, [currentTenantId, products]);

  useEffect(() => {
    SecureVault.setTenantItem(currentTenantId, 'transactions', transactions);
  }, [currentTenantId, transactions]);

  useEffect(() => {
    SecureVault.setTenantItem(currentTenantId, 'expenses', expenses);
  }, [currentTenantId, expenses]);

  useEffect(() => {
    SecureVault.setTenantItem(currentTenantId, 'customers', customers);
  }, [currentTenantId, customers]);

  useEffect(() => {
    SecureVault.setTenantItem(currentTenantId, 'customer_orders', customerOrders);
  }, [currentTenantId, customerOrders]);

  const showToast = (
    message: string,
    type: 'success' | 'info' | 'warning' | 'error' = 'success'
  ) => {
    const id = Date.now().toString() + Math.random().toString().slice(2, 6);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      dismissToast(id);
    }, 4000);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })
      .format(amount)
      .replace('IDR', 'Rp');
  };

  // Full Version: clear any legacy trial/license notifications if cached
  useEffect(() => {
    setNotifications((prev) => {
      const cleaned = prev.filter((n) => n.type !== 'license' && !n.id.startsWith('notif-license-'));
      return cleaned.length === prev.length ? prev : cleaned;
    });
  }, []);

  // =========================================================
  // AUTHENTICATION & EMAIL VERIFICATION FLOW
  // =========================================================
  const generateOtpCode = (): string => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  };

  const sendVerificationEmail = async (
    email: string,
    fullName: string,
    businessName: string,
    phone: string,
    password?: string
  ): Promise<{
    success: boolean;
    code: string;
    emailSent: boolean;
    configured: boolean;
    error?: string;
    message?: string;
  }> => {
    // Validate password combination if provided
    if (password) {
      const passCheck = validatePassword(password, 8);
      if (!passCheck.isValid) {
        throw new Error(passCheck.message || 'Kata sandi harus mengandung kombinasi huruf besar, kecil, angka, dan karakter.');
      }
    }

    const code = generateOtpCode();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 mins

    const newPending = {
      ...pendingVerifications,
      [email.toLowerCase()]: {
        code,
        expiresAt,
        userData: {
          fullName,
          businessName,
          email: email.toLowerCase(),
          phone,
          role: 'owner' as const,
          password: password || '',
        },
      },
    };
    setPendingVerifications(newPending);

    // Kirim email asli ke inbox email penerima via server
    const emailResult = await sendRealVerificationEmail({
      email: email.toLowerCase(),
      code,
      businessName,
      fullName,
      type: 'register',
    });

    if (emailResult.success) {
      showToast(`Kode verifikasi telah dikirim ke ${email}. Cek kotak masuk Anda.`, 'success');
    } else if (emailResult.configured === false) {
      showToast('Pengaturan SMTP server belum lengkap. Kode verifikasi ditampilkan di layar.', 'info');
    } else {
      showToast(`Pengiriman email ke ${email} gagal: ${emailResult.error || 'periksa pengaturan SMTP'}`, 'warning');
    }

    // Do NOT open simulation modal
    setIsEmailModalOpen(false);

    return {
      success: true,
      code,
      emailSent: !!emailResult.success,
      configured: emailResult.configured ?? false,
      error: emailResult.error,
      message: emailResult.message,
    };
  };

  const resendVerificationCode = async (email: string): Promise<{
    code: string;
    emailSent: boolean;
    configured: boolean;
    error?: string;
    message?: string;
  }> => {
    const code = generateOtpCode();
    const expiresAt = Date.now() + 10 * 60 * 1000;
    const existing = pendingVerifications[email.toLowerCase()];

    setPendingVerifications((prev) => ({
      ...prev,
      [email.toLowerCase()]: {
        code,
        expiresAt,
        userData: existing?.userData || { email: email.toLowerCase() },
      },
    }));

    // Kirim ulang email asli
    const emailResult = await sendRealVerificationEmail({
      email: email.toLowerCase(),
      code,
      businessName: existing?.userData?.businessName,
      fullName: existing?.userData?.fullName,
      type: 'register',
    });

    if (emailResult.success) {
      showToast(`Kode verifikasi baru telah dikirim ke ${email}.`, 'success');
    } else if (emailResult.configured === false) {
      showToast('Pengaturan SMTP server belum aktif. Kode baru ditampilkan di layar.', 'info');
    } else {
      showToast(`Pengiriman email ke ${email} gagal: ${emailResult.error || 'periksa pengaturan SMTP'}`, 'warning');
    }

    setIsEmailModalOpen(false);
    return {
      code,
      emailSent: !!emailResult.success,
      configured: emailResult.configured ?? false,
      error: emailResult.error,
      message: emailResult.message,
    };
  };

  const sendWhatsAppOtp = async (
    phone: string,
    fullName: string,
    businessName: string,
    email: string,
    password?: string
  ): Promise<{
    success: boolean;
    code: string;
    phone: string;
    waLink: string;
    dispatchedViaApi: boolean;
    apiMessage?: string;
  }> => {
    if (password) {
      const passCheck = validatePassword(password, 8);
      if (!passCheck.isValid) {
        throw new Error(passCheck.message || 'Kata sandi harus mengandung kombinasi huruf besar, kecil, angka, dan karakter.');
      }
    }

    const cleanPhone = cleanWhatsAppNumber(phone);
    if (!cleanPhone || cleanPhone.length < 8) {
      throw new Error('Nomor telepon / WhatsApp tidak valid. Masukkan nomor HP aktif (contoh: 081234567890).');
    }

    const code = generateOtpCode();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 mins

    const userData = {
      fullName,
      businessName,
      email: email ? email.toLowerCase() : `user.${cleanPhone}@delpos.local`,
      phone: cleanPhone,
      role: 'owner' as const,
      password: password || '',
    };

    const newPending = {
      ...pendingVerifications,
      [cleanPhone]: {
        code,
        expiresAt,
        userData,
      },
      ...(email ? {
        [email.toLowerCase()]: {
          code,
          expiresAt,
          userData,
        },
      } : {}),
    };
    setPendingVerifications(newPending);

    const waResult = await sendWhatsAppOtpService({
      phone: cleanPhone,
      code,
      businessName,
      fullName,
    });

    if (waResult.dispatchedViaApi) {
      showToast(`📲 Kode OTP resmi berhasil dikirim ke WhatsApp ${formatDisplayPhone(cleanPhone)}.`, 'success');
    } else {
      showToast(`📲 Kode OTP WhatsApp telah disiapkan untuk ${formatDisplayPhone(cleanPhone)}.`, 'info');
    }

    setIsEmailModalOpen(false);

    return {
      success: true,
      code,
      phone: cleanPhone,
      waLink: waResult.waLink,
      dispatchedViaApi: waResult.dispatchedViaApi,
      apiMessage: waResult.apiMessage,
    };
  };

  const resendWhatsAppOtp = async (phone: string, email?: string): Promise<{
    success: boolean;
    code: string;
    phone: string;
    waLink: string;
    dispatchedViaApi: boolean;
    apiMessage?: string;
  }> => {
    const cleanPhone = cleanWhatsAppNumber(phone);
    const existing = pendingVerifications[cleanPhone] || (email ? pendingVerifications[email.toLowerCase()] : undefined);
    const code = generateOtpCode();
    const expiresAt = Date.now() + 10 * 60 * 1000;

    const userData = existing?.userData || {
      fullName: 'Pemilik Usaha',
      businessName: 'Toko UMKM',
      email: email?.toLowerCase() || `user.${cleanPhone}@delpos.local`,
      phone: cleanPhone,
      role: 'owner' as const,
      password: '',
    };

    setPendingVerifications((prev) => ({
      ...prev,
      [cleanPhone]: {
        code,
        expiresAt,
        userData,
      },
      ...(userData.email ? {
        [userData.email.toLowerCase()]: {
          code,
          expiresAt,
          userData,
        },
      } : {}),
    }));

    const waResult = await sendWhatsAppOtpService({
      phone: cleanPhone,
      code,
      businessName: userData.businessName,
      fullName: userData.fullName,
    });

    if (waResult.dispatchedViaApi) {
      showToast(`📲 Kode OTP baru dikirim ke WhatsApp ${formatDisplayPhone(cleanPhone)}.`, 'success');
    } else {
      showToast(`📲 Kode OTP WhatsApp baru disiapkan untuk ${formatDisplayPhone(cleanPhone)}.`, 'info');
    }

    return {
      success: true,
      code,
      phone: cleanPhone,
      waLink: waResult.waLink,
      dispatchedViaApi: waResult.dispatchedViaApi,
      apiMessage: waResult.apiMessage,
    };
  };

  const verifyOtpCode = (
    identifier: string,
    code: string
  ): { success: boolean; message: string } => {
    const keyLower = (identifier || '').trim().toLowerCase();
    const keyPhone = cleanWhatsAppNumber(identifier);
    const pending = pendingVerifications[keyLower] || pendingVerifications[keyPhone];

    // Check code matches
    if (!pending || pending.code !== code.trim()) {
      return { success: false, message: 'Kode OTP tidak cocok. Silakan periksa kembali pesan WhatsApp Anda.' };
    }

    if (Date.now() > pending.expiresAt) {
      return { success: false, message: 'Kode OTP telah kadaluarsa. Silakan kirim ulang kode baru.' };
    }

    // Register current device session
    const currentDev = getCurrentDeviceInfo();
    const newSession: DeviceSession = {
      deviceId: currentDev.deviceId,
      deviceName: currentDev.deviceName,
      loggedInAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
      isActive: true,
    };

    const userEmail = pending.userData.email || `${keyPhone}@delpos.local`;

    // Create & register user
    const newUserId = `USR-${String(registeredUsers.length + 1).padStart(3, '0')}`;
    const userPass = pending.userData.password?.trim() || '';
    const userPassHash = userPass ? hashPasswordSync(userPass) : undefined;
    const newUser: AuthUser = {
      id: newUserId,
      fullName: pending.userData.fullName || 'Pemilik Usaha',
      email: userEmail,
      phone: pending.userData.phone || keyPhone || '081234567890',
      businessName: pending.userData.businessName || 'Toko UMKM',
      role: 'owner',
      isEmailVerified: true,
      avatarUrl:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBJ_UeVtMqix0sJCZHs2TtKM5-d72Pea84EAktZj50a8963OhMvLReqs1NHQ5_GHU31yQIOvnrJgSfVJ_GeiKlPatJEFijCOybVvFFiMGK5NOxgk9QrAVW_iXOt0iW_JoPaZYQPCnyP7yXiRGmSsKfKm7wGSICkKlm5wlq8E4GuzgUAsgAUa1swPQ-m8CDYgnJ9jjXFUt_9CTSEQH_yEVGaOFNO6eA39ylX7lz2CTC7oAh5YPsc0Mc',
      passwordHash: userPassHash,
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
      activeSession: newSession,
    };

    // Update store profile with business name and owner
    setStoreProfile((prev) => ({
      ...prev,
      name: pending.userData.businessName || prev.name,
      owner: pending.userData.fullName || prev.owner,
      phone: pending.userData.phone || prev.phone,
    }));

    setCashierName(newUser.fullName);
    setRegisteredUsers((prev) => [newUser, ...prev.filter((u) => u.email !== userEmail && u.phone !== newUser.phone)]);
    try {
      localStorage.removeItem('finansialpro_logged_out');
      localStorage.setItem('finansialpro_current_user', JSON.stringify(newUser));
    } catch {
      // ignore
    }
    setCurrentUser(newUser);
    setCurrentTab('dashboard');

    // Persist newly registered account and active session to Firestore
    saveUserToFirestore(newUser).catch((err) => console.warn('Could not save user to Firestore:', err));
    setUserActiveSessionInFirestore(userEmail, newSession).catch((err) => console.warn('Could not set session in Firestore:', err));

    // Clean pending
    const updatedPending = { ...pendingVerifications };
    delete updatedPending[keyLower];
    if (keyPhone) delete updatedPending[keyPhone];
    setPendingVerifications(updatedPending);

    return { success: true, message: 'Verifikasi nomor WhatsApp berhasil! Selamat datang di DelPOS.' };
  };

  /**
   * Konfirmasi & verifikasi kode email (6-digit OTP) menggunakan server SMTP
   */
  const confirmEmailVerification = async (
    code: string,
    emailOverride?: string
  ): Promise<{ success: boolean; message: string }> => {
    const targetEmail = (
      emailOverride ||
      currentUser?.email ||
      pendingEmailVerification?.email ||
      ''
    ).trim().toLowerCase();

    if (!targetEmail) {
      return { success: false, message: 'Alamat email tujuan verifikasi tidak ditemukan.' };
    }

    const trimmedCode = (code || '').trim();
    if (trimmedCode.length !== 6) {
      return { success: false, message: 'Harap masukkan 6-digit kode verifikasi lengkap.' };
    }

    // Check pending in memory or in persistent storage
    let pending =
      pendingVerifications[targetEmail] ||
      (pendingEmailVerification && pendingEmailVerification.email.toLowerCase() === targetEmail
        ? pendingEmailVerification
        : null);

    if (!pending && typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('delpos_pending_email_verification');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.email && parsed.email.toLowerCase() === targetEmail) {
            pending = parsed;
          }
        }
      } catch {
        // ignore
      }
    }

    if (!pending || pending.code !== trimmedCode) {
      return {
        success: false,
        message: 'Kode verifikasi tidak sesuai. Silakan periksa kembali pesan di kotak masuk email Anda.',
      };
    }

    if (Date.now() > pending.expiresAt) {
      return {
        success: false,
        message: 'Kode verifikasi telah kadaluarsa (melebihi 10 menit). Silakan klik "Kirim Ulang Kode".',
      };
    }

    // Update active user state to verified
    const userToVerify = currentUser || (pending as any).userData;
    const verifiedUser: AuthUser = {
      ...(userToVerify || {
        id: `USR-${String(registeredUsers.length + 1).padStart(3, '0')}`,
        fullName: 'Pemilik Toko',
        email: targetEmail,
        phone: '081234567890',
        businessName: storeProfile.name,
        role: 'owner',
        createdAt: new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
      }),
      isEmailVerified: true,
      lastLoginAt: new Date().toISOString(),
    };

    setCurrentUser(verifiedUser);
    setRegisteredUsers((prev) => {
      const exists = prev.some((u) => u.id === verifiedUser.id || u.email.toLowerCase() === targetEmail);
      if (exists) {
        return prev.map((u) =>
          u.id === verifiedUser.id || u.email.toLowerCase() === targetEmail ? verifiedUser : u
        );
      }
      return [verifiedUser, ...prev];
    });

    try {
      localStorage.removeItem('delpos_pending_email_verification');
      localStorage.setItem('finansialpro_current_user', JSON.stringify(verifiedUser));
      const updatedList = registeredUsers.map((u) =>
        u.id === verifiedUser.id || u.email.toLowerCase() === targetEmail ? verifiedUser : u
      );
      if (!updatedList.some((u) => u.id === verifiedUser.id)) {
        updatedList.unshift(verifiedUser);
      }
      localStorage.setItem('finansialpro_registered_users', JSON.stringify(updatedList));
    } catch {
      // ignore
    }

    setPendingEmailVerification(null);
    setPendingVerifications((prev) => {
      const copy = { ...prev };
      delete copy[targetEmail];
      return copy;
    });

    // Sync verified state to Firestore
    saveUserToFirestore(verifiedUser).catch((err) =>
      console.warn('Could not save verified user to Firestore:', err)
    );

    showToast(
      'Email berhasil diverifikasi. Seluruh fitur kasir kini siap digunakan.',
      'success'
    );
    setCurrentTab('dashboard');

    return {
      success: true,
      message: 'Email berhasil dikonfirmasi! Akses fitur POS dibuka.',
    };
  };

  const verifyEmailCode = (
    email: string,
    code: string
  ): { success: boolean; message: string } => {
    confirmEmailVerification(code, email);
    return { success: true, message: 'Memproses verifikasi email...' };
  };

  /**
   * Mengubah alamat email akun (jika pengguna salah ketik saat mendaftar)
   */
  const updateUserEmail = async (
    newEmail: string
  ): Promise<{ success: boolean; message: string }> => {
    const val = validateEmailAddress(newEmail);
    if (!val.isValid) {
      return { success: false, message: val.message || 'Format alamat email tidak valid.' };
    }
    const cleanEmail = newEmail.trim().toLowerCase();

    // Pastikan belum dipakai oleh akun lain
    const taken = registeredUsers.some(
      (u) => u.email.toLowerCase() === cleanEmail && u.id !== currentUser?.id
    );
    if (taken) {
      return { success: false, message: 'Alamat email ini sudah digunakan oleh akun terdaftar lainnya.' };
    }

    if (currentUser) {
      const updated: AuthUser = {
        ...currentUser,
        email: cleanEmail,
        isEmailVerified: false,
      };
      setCurrentUser(updated);
      setRegisteredUsers((prev) =>
        prev.map((u) => (u.id === updated.id ? updated : u))
      );
      try {
        localStorage.setItem('finansialpro_current_user', JSON.stringify(updated));
      } catch {
        // ignore
      }
      saveUserToFirestore(updated).catch(console.warn);
    }

    // Generate kode baru dan kirim via SMTP
    const code = generateOtpCode();
    const expiresAt = Date.now() + 10 * 60 * 1000;
    const pendingData = {
      email: cleanEmail,
      code,
      expiresAt,
    };
    setPendingEmailVerification(pendingData);
    try {
      localStorage.setItem('delpos_pending_email_verification', JSON.stringify(pendingData));
    } catch {
      // ignore
    }

    setPendingVerifications((prev) => ({
      ...prev,
      [cleanEmail]: {
        code,
        expiresAt,
        userData: currentUser ? { ...currentUser, email: cleanEmail } : {},
      },
    }));

    const emailResult = await sendRealVerificationEmail({
      email: cleanEmail,
      code,
      businessName: currentUser?.businessName || storeProfile.name,
      fullName: currentUser?.fullName || storeProfile.owner,
      type: 'register',
    });

    if (emailResult.success) {
      showToast(
        `📧 Alamat email diperbarui ke ${cleanEmail}. Kode verifikasi baru dikirim via SMTP.`,
        'success'
      );
    } else if (emailResult.configured === false) {
      showToast(
        `Alamat email diperbarui ke ${cleanEmail}. Kredensial SMTP belum terpasang di server.`,
        'info'
      );
    } else {
      showToast(
        `Email diperbarui, tetapi kode gagal dikirim: ${emailResult.error || 'periksa pengaturan SMTP'}`,
        'warning'
      );
    }

    return {
      success: true,
      message: `Alamat email berhasil diubah ke ${cleanEmail}. Kode baru telah dikirim.`,
    };
  };

  /**
   * Pendaftaran akun toko baru dengan kewajiban verifikasi email via server SMTP
   */
  const registerDirectly = async (params: {
    fullName: string;
    businessName: string;
    phone: string;
    email?: string;
    password?: string;
  }): Promise<{ success: boolean; message: string; user?: AuthUser; code?: string }> => {
    // 1. Validasi Nama dan Toko
    if (!params.fullName.trim() || !params.businessName.trim()) {
      throw new Error('Nama Lengkap dan Nama Usaha / Toko wajib diisi.');
    }

    // 2. Validasi Nomor WhatsApp
    const phoneCheck = validateIndonesianPhoneNumber(params.phone);
    if (!phoneCheck.isValid) {
      throw new Error(phoneCheck.message || 'Nomor WhatsApp tidak valid. Format harus diawali dengan 08 atau 62.');
    }
    const cleanPhone = cleanWhatsAppNumber(params.phone);

    // 3. Validasi Email Wajib untuk Verifikasi SMTP
    if (!params.email || !params.email.trim()) {
      throw new Error('Alamat email wajib diisi untuk verifikasi akun toko Anda via SMTP.');
    }
    const emailCheck = validateEmailAddress(params.email);
    if (!emailCheck.isValid) {
      throw new Error(emailCheck.message || 'Format alamat email tidak valid (contoh: nama@email.com).');
    }
    const userEmail = params.email.trim().toLowerCase();

    // 4. Validasi Kata Sandi
    if (params.password) {
      const passCheck = validatePassword(params.password, 8);
      if (!passCheck.isValid) {
        throw new Error(passCheck.message || 'Kata sandi harus mengandung kombinasi huruf besar, kecil, angka, dan karakter.');
      }
    }

    // 5. Cek apakah nomor telepon atau email sudah terdaftar sebelumnya
    const existingUser = registeredUsers.find(
      (u) =>
        (cleanPhone && cleanWhatsAppNumber(u.phone) === cleanPhone) ||
        (u.email && u.email.toLowerCase() === userEmail)
    );
    if (existingUser) {
      throw new Error('Nomor WhatsApp atau Email sudah terdaftar. Silakan masuk (login) ke akun Anda.');
    }

    // 6. Generate 6-digit verification code & set 10 minutes expiry
    const code = generateOtpCode();
    const expiresAt = Date.now() + 10 * 60 * 1000;

    // Register current device session
    const currentDev = getCurrentDeviceInfo();
    const newSession: DeviceSession = {
      deviceId: currentDev.deviceId,
      deviceName: currentDev.deviceName,
      loggedInAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
      isActive: true,
    };

    const newUserId = `USR-${String(registeredUsers.length + 1).padStart(3, '0')}`;

    // Akun baru dibuat dengan isEmailVerified: false (harus konfirmasi email sebelum buka POS)
    const rawPass = params.password?.trim() || '';
    const passHash = rawPass ? await hashPassword(rawPass) : undefined;
    const newUser: AuthUser = {
      id: newUserId,
      fullName: params.fullName.trim(),
      email: userEmail,
      phone: cleanPhone,
      businessName: params.businessName.trim(),
      role: 'owner',
      isEmailVerified: false,
      avatarUrl:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuBJ_UeVtMqix0sJCZHs2TtKM5-d72Pea84EAktZj50a8963OhMvLReqs1NHQ5_GHU31yQIOvnrJgSfVJ_GeiKlPatJEFijCOybVvFFiMGK5NOxgk9QrAVW_iXOt0iW_JoPaZYQPCnyP7yXiRGmSsKfKm7wGSICkKlm5wlq8E4GuzgUAsgAUa1swPQ-m8CDYgnJ9jjXFUt_9CTSEQH_yEVGaOFNO6eA39ylX7lz2CTC7oAh5YPsc0Mc',
      passwordHash: passHash,
      createdAt: new Date().toISOString(),
      lastLoginAt: new Date().toISOString(),
      activeSession: newSession,
    };

    // 7. Kirim email verifikasi asli via server SMTP yang telah dikonfigurasi
    const emailResult = await sendRealVerificationEmail({
      email: userEmail,
      code,
      businessName: params.businessName.trim(),
      fullName: params.fullName.trim(),
      type: 'register',
    });

    const pendingData = {
      email: userEmail,
      code,
      expiresAt,
      devCode: emailResult.devCode || (emailResult.configured === false ? code : undefined),
    };

    setPendingEmailVerification(pendingData);
    try {
      localStorage.setItem('delpos_pending_email_verification', JSON.stringify(pendingData));
    } catch {
      // ignore
    }

    setPendingVerifications((prev) => ({
      ...prev,
      [userEmail]: {
        code,
        expiresAt,
        userData: newUser,
      },
    }));

    // Update store profile with business name, owner, and phone
    setStoreProfile((prev) => ({
      ...prev,
      name: params.businessName.trim() || prev.name,
      owner: params.fullName.trim() || prev.owner,
      phone: cleanPhone || prev.phone,
    }));

    setCashierName(newUser.fullName);
    setRegisteredUsers((prev) => [newUser, ...prev]);

    try {
      localStorage.removeItem('finansialpro_logged_out');
      localStorage.setItem('finansialpro_current_user', JSON.stringify(newUser));
    } catch {
      // ignore
    }

    // Set user as current user (with isEmailVerified: false)
    setCurrentUser(newUser);

    // Persist to Firestore asynchronously
    saveUserToFirestore(newUser).catch((err) => console.warn('Could not save user to Firestore:', err));
    setUserActiveSessionInFirestore(userEmail, newSession).catch((err) => console.warn('Could not set session in Firestore:', err));

    if (emailResult.success) {
      showToast(
        `📧 Kode verifikasi email berhasil dikirim via server SMTP ke ${userEmail}. Silakan konfirmasi untuk membuka akses fitur POS.`,
        'success'
      );
    } else if (emailResult.configured === false) {
      showToast(
        `📧 Pendaftaran berhasil! Silakan masukkan kode verifikasi email untuk membuka akses fitur POS.`,
        'info'
      );
    } else {
      showToast(
        `Pendaftaran selesai, tetapi email gagal dikirim: ${emailResult.error || 'periksa pengaturan SMTP'}. Anda bisa kirim ulang kode nanti.`,
        'warning'
      );
    }

    return {
      success: true,
      message: 'Pendaftaran berhasil. Silakan konfirmasi email Anda.',
      user: newUser,
      code,
    };
  };

  // Pending Password Resets
  const [pendingPasswordResets, setPendingPasswordResets] = useState<
    Record<string, { token: string; email: string; expiresAt: number }>
  >(() => {
    try {
      const saved = localStorage.getItem('delpos_pending_password_resets');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('delpos_pending_password_resets', JSON.stringify(pendingPasswordResets));
    } catch {
      // ignore
    }
  }, [pendingPasswordResets]);

  const sendPasswordResetLink = async (
    email: string
  ): Promise<{ success: boolean; message: string; resetLink?: string }> => {
    const emailKey = email.toLowerCase().trim();
    if (!emailKey) {
      return { success: false, message: 'Harap masukkan alamat email terdaftar Anda.' };
    }

    // 1. Check in Firestore / local state
    let targetUser: AuthUser | null = null;
    try {
      targetUser = await getUserFromFirestoreByEmail(emailKey);
    } catch (err) {
      console.warn('Firestore user fetch notice:', err);
    }

    if (!targetUser) {
      targetUser = registeredUsers.find((u) => u.email.toLowerCase() === emailKey) || null;
    }

    if (!targetUser) {
      return {
        success: false,
        message: `Email "${emailKey}" tidak terdaftar dalam sistem DelPOS. Periksa kembali penulisan email Anda.`,
      };
    }

    // 2. Generate secure token & reset link
    const token = `rst_${Math.random().toString(36).substring(2, 9)}${Date.now().toString(36)}`;
    const expiresAt = Date.now() + 15 * 60 * 1000; // 15 mins validity
    const origin = window.location.origin + window.location.pathname;
    const resetLink = `${origin}?action=reset_password&email=${encodeURIComponent(targetUser.email)}&token=${token}`;

    setPendingPasswordResets((prev) => ({
      ...prev,
      [emailKey]: { token, email: emailKey, expiresAt },
    }));

    // Dispatch real email via server
    const emailResult = await sendRealVerificationEmail({
      email: targetUser.email,
      fullName: targetUser.fullName,
      businessName: targetUser.businessName,
      resetLink,
      type: 'reset_password',
    });

    if (emailResult.success) {
      showToast(`📧 Link pemulihan kata sandi telah dikirim ke ${targetUser.email}!`, 'success');
    } else {
      showToast(`Tautan perubahan kata sandi telah disiapkan untuk ${targetUser.email}.`, 'info');
    }

    setIsEmailModalOpen(false);

    return {
      success: true,
      message: `Tautan perubahan kata sandi telah dikirim ke ${targetUser.email}. Periksa kotak masuk atau folder spam Anda.`,
      resetLink,
    };
  };

  const resetUserPassword = async (
    email: string,
    token: string,
    newPassword: string
  ): Promise<{ success: boolean; message: string }> => {
    const emailKey = email.toLowerCase().trim();
    const pending = pendingPasswordResets[emailKey];

    if (!pending || pending.token !== token) {
      return {
        success: false,
        message: 'Token perubahan kata sandi tidak valid atau telah digunakan.',
      };
    }

    if (Date.now() > pending.expiresAt) {
      return {
        success: false,
        message: 'Tautan perubahan kata sandi telah kadaluarsa (berlaku 15 menit). Silakan ajukan ulang.',
      };
    }

    const passCheck = validatePassword(newPassword, 8);
    if (!passCheck.isValid) {
      return {
        success: false,
        message: passCheck.message || 'Kata sandi baru harus memiliki kombinasi huruf besar, kecil, angka, dan karakter.',
      };
    }

    // Update in registered users (store hash only, clear legacy plaintext password)
    const newPassHash = await hashPassword(newPassword);
    let updatedTargetUser: AuthUser | null = null;
    setRegisteredUsers((prev) => {
      const updated = prev.map((u) => {
        if (u.email.toLowerCase() === emailKey) {
          const { password: _removedPlain, ...safeUser } = u;
          updatedTargetUser = {
            ...safeUser,
            passwordHash: newPassHash,
          };
          return updatedTargetUser;
        }
        return u;
      });
      return updated;
    });

    if (updatedTargetUser) {
      saveUserToFirestore(updatedTargetUser).catch((e) => console.warn('Failed saving updated password to Firestore:', e));
    }

    // Clear pending reset
    setPendingPasswordResets((prev) => {
      const copy = { ...prev };
      delete copy[emailKey];
      return copy;
    });

    showToast('Kata sandi berhasil diubah. Silakan masuk dengan sandi baru.', 'success');
    return { success: true, message: 'Kata sandi berhasil diubah!' };
  };

  const loginWithCredentials = async (
    email: string,
    passwordOrPin?: string,
    forceOverride?: boolean
  ): Promise<{
    success: boolean;
    message: string;
    isDeviceConflict?: boolean;
    conflictSession?: DeviceSession;
    userEmail?: string;
  }> => {
    const emailKey = email.toLowerCase().trim();
    const cleanPhone = cleanWhatsAppNumber(email);

    // 1. Fetch latest user doc from Cloud Firestore for cross-device support
    let targetUser: AuthUser | null = null;
    try {
      targetUser = await getUserFromFirestoreByPhoneOrEmail(emailKey);
    } catch (err) {
      console.warn('Could not retrieve user from Firestore, checking local storage:', err);
    }

    if (!targetUser) {
      targetUser =
        registeredUsers.find(
          (u) =>
            u.email.toLowerCase() === emailKey ||
            (cleanPhone && u.phone && cleanWhatsAppNumber(u.phone) === cleanPhone)
        ) || null;
    }

    if (!targetUser) {
      return {
        success: false,
        message: 'Akun dengan email atau nomor WhatsApp ini belum terdaftar. Silakan lakukan pendaftaran terlebih dahulu.',
      };
    }

    // 2. Validate Password / PIN if set on the account
    const hasCredential = Boolean(targetUser.password || targetUser.passwordHash || targetUser.pinCode);
    if (hasCredential) {
      if (!passwordOrPin) {
        return {
          success: false,
          message: 'Kata sandi atau PIN akun wajib dimasukkan.',
        };
      }
      const trimmed = passwordOrPin.trim();
      const isPassValid = targetUser.password ? targetUser.password === trimmed : false;
      const isHashValid = targetUser.passwordHash ? await verifyPasswordHash(trimmed, targetUser.passwordHash) : false;
      const isPinValid = targetUser.pinCode ? targetUser.pinCode === trimmed : false;
      if (!isPassValid && !isHashValid && !isPinValid) {
        return {
          success: false,
          message: 'Kata sandi atau PIN salah. Silakan periksa kembali.',
        };
      }
    }

    // 3. Multi-Device Single Active Session Verification
    const currentDev = getCurrentDeviceInfo();
    const activeSession = targetUser.activeSession;

    // Check if session is active on another device and not overridden
    if (
      activeSession &&
      activeSession.isActive &&
      activeSession.deviceId &&
      activeSession.deviceId !== currentDev.deviceId
    ) {
      if (!forceOverride) {
        return {
          success: false,
          message: `Akun ini sedang aktif di perangkat lain (${activeSession.deviceName}). Anda harus log out terlebih dahulu dari perangkat tersebut jika mau pindah perangkat.`,
          isDeviceConflict: true,
          conflictSession: activeSession,
          userEmail: targetUser.email,
        };
      }
    }

    // 4. Session approved: Register current device as active session
    const newSession: DeviceSession = {
      deviceId: currentDev.deviceId,
      deviceName: currentDev.deviceName,
      loggedInAt: new Date().toISOString(),
      lastActiveAt: new Date().toISOString(),
      isActive: true,
    };

    const updatedUser: AuthUser = {
      ...targetUser,
      lastLoginAt: new Date().toISOString(),
      activeSession: newSession,
    };

    try {
      await saveUserToFirestore(updatedUser);
      if (updatedUser.email) {
        await setUserActiveSessionInFirestore(updatedUser.email, newSession);
      }
      if (emailKey && (!updatedUser.email || emailKey !== updatedUser.email.toLowerCase())) {
        await setUserActiveSessionInFirestore(emailKey, newSession);
      }
    } catch (err) {
      console.warn('Could not write active session to Firestore:', err);
    }

    // Update local state
    setRegisteredUsers((prev) => [
      updatedUser,
      ...prev.filter(
        (u) =>
          u.id !== updatedUser.id &&
          u.email.toLowerCase() !== updatedUser.email.toLowerCase() &&
          (!cleanPhone || !u.phone || cleanWhatsAppNumber(u.phone) !== cleanPhone)
      ),
    ]);
    try {
      localStorage.removeItem('finansialpro_logged_out');
      localStorage.setItem('finansialpro_current_user', JSON.stringify(updatedUser));
    } catch {
      // ignore
    }
    setCurrentUser(updatedUser);
    setCashierName(updatedUser.fullName);
    setStoreProfile((prev) => ({
      ...prev,
      name: updatedUser.businessName || prev.name,
      owner: updatedUser.fullName || prev.owner,
      phone: updatedUser.phone || prev.phone,
    }));
    setCurrentTab('dashboard');

    return {
      success: true,
      message: forceOverride
        ? 'Berhasil beralih perangkat! Sesi perangkat lama telah dipindahkan ke sini.'
        : 'Masuk berhasil! Selamat bertugas.',
    };
  };

  const loginWithGoogle = async (): Promise<{ success: boolean; message: string }> => {
    try {
      const cred = await signInWithGoogleFirebase();
      const fbUser = cred.user;
      if (!fbUser || !fbUser.email) {
        return { success: false, message: 'Gagal mendapatkan alamat email dari akun Google.' };
      }
      const emailKey = fbUser.email.toLowerCase().trim();
      const currentDev = getCurrentDeviceInfo();
      const newSession: DeviceSession = {
        deviceId: currentDev.deviceId,
        deviceName: currentDev.deviceName,
        loggedInAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString(),
        isActive: true,
      };

      let existingCloud: AuthUser | null = null;
      try {
        existingCloud = await getUserFromFirestoreByEmail(emailKey);
      } catch {
        // fallback to local
      }

      const existingLocal = registeredUsers.find((u) => u.email.toLowerCase() === emailKey);
      const baseUser = existingCloud || existingLocal;
      const safeUser: AuthUser = {
        id: baseUser?.id || `USR-${fbUser.uid.slice(0, 8).toUpperCase()}`,
        fullName: baseUser?.fullName || fbUser.displayName || 'Pemilik Usaha',
        email: emailKey,
        phone: baseUser?.phone || '',
        businessName: baseUser?.businessName || storeProfile.name || 'Toko UMKM',
        role: baseUser?.role === 'cashier' ? 'cashier' : 'owner',
        isEmailVerified: Boolean(fbUser.emailVerified),
        avatarUrl: baseUser?.avatarUrl || fbUser.photoURL || undefined,
        passwordHash: baseUser?.passwordHash,
        createdAt: baseUser?.createdAt || new Date().toISOString(),
        lastLoginAt: new Date().toISOString(),
        activeSession: newSession,
      };

      await saveUserToFirestore(safeUser);
      await testConnection();

      setRegisteredUsers((prev) => [
        safeUser,
        ...prev.filter((u) => u.email.toLowerCase() !== emailKey),
      ]);
      try {
        localStorage.removeItem('finansialpro_logged_out');
        localStorage.setItem('finansialpro_current_user', JSON.stringify(safeUser));
      } catch {
        // ignore
      }
      setCurrentUser(safeUser);
      setCashierName(safeUser.fullName);
      setCurrentTab('dashboard');
      return { success: true, message: 'Berhasil masuk dengan Google. Sinkronisasi cloud aktif!' };
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return { success: false, message: 'Login Google dibatalkan.' };
      }
      return {
        success: false,
        message: 'Tidak dapat masuk dengan Google saat ini. Coba lagi atau gunakan login lokal.',
      };
    }
  };

  const logoutUser = async () => {
    const userEmail = currentUser?.email;

    // 1. Immediately persist logged out state to localStorage so refreshes don't auto-login
    try {
      localStorage.setItem('finansialpro_logged_out', 'true');
      localStorage.removeItem('finansialpro_current_user');
    } catch {
      // ignore
    }

    // 2. Instantly update React state so UI immediately transitions to Login screen
    setCurrentUser(null);
    setIsAppLocked(false);
    setIsSidebarOpen(false);
    setCurrentTab('login');
    showToast('Anda telah keluar dari akun. Sesi di perangkat ini telah ditutup.', 'info');

    // 3. Clear cloud session & sign out Firebase Auth asynchronously in background
    if (userEmail) {
      clearUserActiveSessionInFirestore(userEmail).catch((err) => {
        console.warn('Notice: Firestore active session clearing on logout:', err);
      });
    }
    if (auth.currentUser) {
      signOutFirebase().catch(() => {});
    }
  };

  // Activity tracking and auto-lock after specified minutes (default 10 minutes)
  const updateActivity = () => {
    setLastActiveTimestamp(Date.now());
  };

  const lockAppNow = () => {
    setIsAppLocked(true);
  };

  const unlockApp = async (
    accountPassword: string
  ): Promise<{ success: boolean; message: string }> => {
    const input = accountPassword.trim();
    if (!input) {
      return { success: false, message: 'Password akun login tidak boleh kosong.' };
    }

    const checkMatch = async (u?: AuthUser | null): Promise<boolean> => {
      if (!u) return false;
      if (u.passwordHash && (await verifyPasswordHash(input, u.passwordHash))) return true;
      if (u.password && u.password === input) return true;
      if (u.pinCode && u.pinCode === input) return true;
      return false;
    };

    // 1. Cek apakah cocok dengan password/PIN akun kasir/admin yang sedang aktif
    if (await checkMatch(currentUser)) {
      setIsAppLocked(false);
      setLastActiveTimestamp(Date.now());
      return {
        success: true,
        message: `Kunci POS berhasil dibuka untuk akun ${currentUser?.fullName || 'Pengguna'}!`,
      };
    }

    // 2. Cek apakah cocok dengan password akun kasir atau admin terdaftar lainnya di sistem
    let matchedUser: AuthUser | undefined;
    for (const u of registeredUsers) {
      if (await checkMatch(u)) {
        matchedUser = u;
        break;
      }
    }

    if (matchedUser) {
      setIsAppLocked(false);
      setLastActiveTimestamp(Date.now());
      return {
        success: true,
        message: `Kunci POS berhasil dibuka dengan otentikasi ${matchedUser.fullName} (${
          matchedUser.role === 'owner' ? 'Pemilik / Admin' : 'Kasir'
        })!`,
      };
    }

    // 3. Jika belum pernah disetel password pada akun
    const hasAnySecurity = Boolean(
      currentUser?.password ||
      currentUser?.passwordHash ||
      currentUser?.pinCode ||
      registeredUsers.some((u) => u.password || u.passwordHash || u.pinCode)
    );

    if (!hasAnySecurity) {
      setIsAppLocked(false);
      setLastActiveTimestamp(Date.now());
      return {
        success: true,
        message: 'Kunci POS dibuka. Silakan atur kata sandi akun di Pengaturan untuk proteksi maksimal.',
      };
    }

    return {
      success: false,
      message:
        'Password salah! Masukkan password akun login kasir atau admin yang sudah terdaftar untuk melanjutkan transaksi POS.',
    };
  };

  // Global Inactivity Listener: Auto-locks when idle for lockDurationMinutes (10 mins)
  useEffect(() => {
    if (!currentUser || isAppLocked || lockDurationMinutes <= 0) return;

    const handleUserInteraction = () => {
      setLastActiveTimestamp(Date.now());
    };

    const events = ['mousedown', 'mousemove', 'keydown', 'touchstart', 'scroll', 'click'];
    events.forEach((ev) => window.addEventListener(ev, handleUserInteraction, { passive: true }));

    // Check inactivity every 5 seconds
    const interval = setInterval(() => {
      const now = Date.now();
      const inactiveDuration = now - lastActiveTimestamp;
      const targetThresholdMs = lockDurationMinutes * 60 * 1000;

      if (inactiveDuration >= targetThresholdMs) {
        setIsAppLocked(true);
      }
    }, 5000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, handleUserInteraction));
      clearInterval(interval);
    };
  }, [currentUser, isAppLocked, lockDurationMinutes, lastActiveTimestamp]);

  // =========================================================
  // SOFTWARE LICENSING & ACTIVATION FLOW
  // =========================================================
  const activateLicenseKey = (
    serialKey: string
  ): { success: boolean; message: string; license?: AppLicense } => {
    const res = LicenseManager.activateLicense(
      currentTenantId,
      serialKey,
      currentUser?.businessName || storeProfile.name
    );
    if (res.success && res.license) {
      setCurrentLicense(res.license);
      showToast(res.message, 'success');
    } else {
      showToast(res.message, 'error');
    }
    return res;
  };

  const refreshLicense = () => {
    const lic = LicenseManager.getTenantLicense(
      currentTenantId,
      currentUser?.businessName || storeProfile.name
    );
    setCurrentLicense(lic);
  };

  const openSuperAdminPortal = () => {
    setIsSuperAdminOpen(true);
    window.location.hash = '#superadmin';
  };

  // =========================================================
  // BACKUP & RESTORE JSON ENGINE
  // =========================================================
  const exportBackupJson = (): BackupData => {
    const totalRev = transactions.reduce((sum, t) => sum + (t.total || 0), 0);
    const totalExp = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

    const backupObj: BackupData = {
      app: 'DelPOS',
      version: '1.2.0',
      exportedAt: new Date().toISOString(),
      exportedTimestamp: Date.now(),
      exportedBy: currentUser?.fullName || storeProfile.owner,
      store: storeProfile,
      summary: {
        totalProducts: products.length,
        totalCategories: categories.length,
        totalTransactions: transactions.length,
        totalExpenses: expenses.length,
        totalCustomers: customers.length,
        totalRevenue: totalRev,
        totalExpenseAmount: totalExp,
      },
      data: {
        products,
        categories,
        transactions,
        expenses,
        customers,
      },
    };

    return backupObj;
  };

  const restoreBackupJson = (
    backupData: BackupData,
    mode: 'replace' | 'merge' = 'replace'
  ): { success: boolean; message: string } => {
    try {
      if (!backupData || !backupData.data) {
        return { success: false, message: 'Format data cadangan tidak valid.' };
      }

      if (mode === 'replace') {
        if (backupData.data.products) setProducts(backupData.data.products);
        if (backupData.data.categories) setCategories(backupData.data.categories);
        if (backupData.data.transactions) setTransactions(backupData.data.transactions);
        if (backupData.data.expenses) setExpenses(backupData.data.expenses);
        if (backupData.data.customers) setCustomers(backupData.data.customers);
        if (backupData.store) setStoreProfile(backupData.store);
      } else {
        // Merge mode
        if (backupData.data.products) {
          const existingIds = new Set(products.map((p) => p.id));
          const newProds = backupData.data.products.filter((p) => !existingIds.has(p.id));
          setProducts((prev) => [...newProds, ...prev]);
        }
        if (backupData.data.categories) {
          const existingIds = new Set(categories.map((c) => c.id));
          const newCats = backupData.data.categories.filter((c) => !existingIds.has(c.id));
          setCategories((prev) => [...prev, ...newCats]);
        }
        if (backupData.data.transactions) {
          const existingIds = new Set(transactions.map((t) => t.id));
          const newTrxs = backupData.data.transactions.filter((t) => !existingIds.has(t.id));
          setTransactions((prev) => [...newTrxs, ...prev]);
        }
        if (backupData.data.expenses) {
          const existingIds = new Set(expenses.map((e) => e.id));
          const newExps = backupData.data.expenses.filter((e) => !existingIds.has(e.id));
          setExpenses((prev) => [...newExps, ...prev]);
        }
        if (backupData.data.customers) {
          const existingIds = new Set(customers.map((c) => c.id));
          const newCusts = backupData.data.customers.filter((c) => !existingIds.has(c.id));
          setCustomers((prev) => [...prev, ...newCusts]);
        }
      }

      showToast('Data cadangan berhasil dipulihkan.', 'success');
      return { success: true, message: 'Pemulihan data berhasil' };
    } catch (err: any) {
      return { success: false, message: err.message || 'Gagal memulihkan cadangan data.' };
    }
  };

  // =========================================================
  // STORE PROFILE & MASTER DATA ACTIONS
  // =========================================================
  const updateStoreProfile = (newProfile: Partial<StoreProfile>) => {
    setStoreProfile((prev) => {
      const updated = { ...prev, ...newProfile };
      // Also sync currentUser if avatarUrl or owner or business name was updated
      if (currentUser) {
        let userUpdated = false;
        const updatedUser: AuthUser = { ...currentUser };
        if (newProfile.avatarUrl && newProfile.avatarUrl !== currentUser.avatarUrl) {
          updatedUser.avatarUrl = newProfile.avatarUrl;
          userUpdated = true;
        }
        if (newProfile.owner && newProfile.owner !== currentUser.fullName) {
          updatedUser.fullName = newProfile.owner;
          userUpdated = true;
        }
        if (newProfile.name && newProfile.name !== currentUser.businessName) {
          updatedUser.businessName = newProfile.name;
          userUpdated = true;
        }
        if (userUpdated) {
          setCurrentUser(updatedUser);
          try {
            localStorage.setItem('finansialpro_current_user', JSON.stringify(updatedUser));
            setRegisteredUsers((prevUsers) =>
              prevUsers.map((u) => (u.id === updatedUser.id ? updatedUser : u))
            );
          } catch {
            // ignore
          }
          saveUserToFirestore(updatedUser).catch((err) =>
            console.warn('Could not update user avatar in Firestore:', err)
          );
        }
      }
      return updated;
    });
    showToast('Profil toko & foto pemilik berhasil diperbarui', 'success');
  };

  const addCategory = (catData: Omit<CategoryItem, 'id' | 'slug'>) => {
    const slug = catData.name
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '');
    const newId = `CAT-${String(categories.length + 1).padStart(3, '0')}`;
    const newCategory: CategoryItem = {
      ...catData,
      id: newId,
      slug,
      displayOrder: categories.length + 1,
    };
    setCategories((prev) => [...prev, newCategory]);
    showToast(`Kategori "${catData.name}" berhasil ditambahkan`, 'success');
  };

  const updateCategory = (id: string, updated: Partial<CategoryItem>) => {
    const prevCat = categories.find((c) => c.id === id);
    if (prevCat && updated.name && updated.name !== prevCat.name) {
      setProducts((prev) =>
        prev.map((p) =>
          p.category === prevCat.name ? { ...p, category: updated.name! } : p
        )
      );
    }
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updated } : c))
    );
    showToast('Kategori berhasil diperbarui', 'success');
  };

  const deleteCategory = (id: string) => {
    const target = categories.find((c) => c.id === id);
    if (!target) return;
    setCategories((prev) => prev.filter((c) => c.id !== id));
    showToast(`Kategori "${target.name}" telah dihapus`, 'info');
  };

  const addProduct = (prodData: Omit<Product, 'id'>) => {
    const newId = `PROD-${String(products.length + 1).padStart(3, '0')}`;
    const newProduct: Product = {
      ...prodData,
      id: newId,
      soldCount: 0,
    };
    setProducts((prev) => [newProduct, ...prev]);
    showToast(`Produk "${newProduct.name}" berhasil ditambahkan`, 'success');
    triggerBackgroundSync('PRODUCT', newProduct, `Tambah Produk ${newProduct.name}`);
  };

  const updateProduct = (id: string, updated: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          const merged = { ...p, ...updated };
          triggerBackgroundSync('PRODUCT', merged, `Update Produk ${merged.name}`);
          return merged;
        }
        return p;
      })
    );
    showToast('Produk berhasil diperbarui', 'success');
  };

  const deleteProduct = (id: string) => {
    const prod = products.find((p) => p.id === id);
    setProducts((prev) => prev.filter((p) => p.id !== id));
    setCart((prev) => prev.filter((c) => c.product.id !== id));
    showToast(`Produk "${prod?.name || id}" telah dihapus`, 'info');
  };

  const restockProduct = (id: string, amount: number) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          const newStock = Math.max(0, p.stock + amount);
          return {
            ...p,
            stock: newStock,
            isAvailable: newStock > 0,
          };
        }
        return p;
      })
    );
    showToast('Stok berhasil diperbarui', 'success');
  };

  const addToCart = (product: Product) => {
    if (product.stock <= 0 || !product.isAvailable) {
      showToast(`Stok ${product.name} habis!`, 'warning');
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          showToast(`Jumlah pesanan mencapai batas stok (${product.stock})`, 'warning');
          return prev;
        }
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      } else {
        return [...prev, { product, quantity: 1 }];
      }
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    const product = products.find((p) => p.id === productId);
    if (product && quantity > product.stock) {
      showToast(`Maksimal stok tersedia adalah ${product.stock}`, 'warning');
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
    setPendingQueueOrderId(null);
  };

  const addExpense = (expData: Omit<ExpenseRecord, 'id' | 'timestamp'>) => {
    const newId = `EXP-${String(expenses.length + 1).padStart(3, '0')}`;
    const newExpense: ExpenseRecord = {
      ...expData,
      id: newId,
      timestamp: Date.now(),
    };
    setExpenses((prev) => [newExpense, ...prev]);
    showToast(`Pengeluaran Rp ${expData.amount.toLocaleString()} berhasil dicatat`, 'success');
    triggerBackgroundSync('EXPENSE', newExpense, `Beban Kas Rp ${expData.amount.toLocaleString()}`);
  };

  const deleteExpense = (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    showToast('Catatan pengeluaran berhasil dihapus', 'info');
  };

  const addCustomer = (custData: Omit<Customer, 'id'>): Customer => {
    const newId = `CUST-${String(customers.length + 1).padStart(3, '0')}`;
    const newCustomer: Customer = {
      ...custData,
      id: newId,
      tier: custData.tier || 'Reguler',
      totalOrders: custData.totalOrders || 0,
      totalSpent: custData.totalSpent || 0,
      points: custData.points || 0,
      debt: custData.debt || 0,
      createdAt: custData.createdAt || new Date().toISOString().split('T')[0],
    };
    setCustomers((prev) => [newCustomer, ...prev]);
    setSelectedCustomer(newCustomer);
    showToast(`Pelanggan "${newCustomer.name}" berhasil ditambahkan`, 'success');
    return newCustomer;
  };

  const updateCustomer = (id: string, updated: Partial<Customer>) => {
    setCustomers((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...updated } : c))
    );
    if (selectedCustomer?.id === id) {
      setSelectedCustomer((prev) => (prev ? { ...prev, ...updated } : null));
    }
    showToast('Data pelanggan berhasil diperbarui', 'success');
  };

  const deleteCustomer = (id: string) => {
    const target = customers.find((c) => c.id === id);
    setCustomers((prev) => prev.filter((c) => c.id !== id));
    if (selectedCustomer?.id === id) {
      setSelectedCustomer(null);
    }
    showToast(`Pelanggan "${target?.name || id}" telah dihapus`, 'info');
  };

  const recordCustomerDebtPayment = (customerId: string, amount: number) => {
    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id === customerId) {
          const currentDebt = c.debt || 0;
          const newDebt = Math.max(0, currentDebt - amount);
          return { ...c, debt: newDebt };
        }
        return c;
      })
    );
    showToast(`Pembayaran piutang Rp ${amount.toLocaleString()} dicatat`, 'success');
  };

  const adjustCustomerPoints = (customerId: string, pointsDelta: number) => {
    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id === customerId) {
          const currentPoints = c.points || 0;
          const newPoints = Math.max(0, currentPoints + pointsDelta);
          return { ...c, points: newPoints };
        }
        return c;
      })
    );
    showToast(
      pointsDelta > 0
        ? `+${pointsDelta} Poin ditambahkan ke pelanggan`
        : `${pointsDelta} Poin disesuaikan`,
      'info'
    );
  };

  const processPayment = (
    method: PaymentMethod,
    cashGiven?: number,
    paymentDetails?: {
      bankName?: string;
      bankRefNumber?: string;
      cardLastDigits?: string;
      qrisRefNumber?: string;
    }
  ): Transaction => {
    const taxRate = Number.isFinite(storeProfile.taxRate) ? storeProfile.taxRate : 0;
    const subtotal = cart.reduce(
      (acc, item) => acc + item.product.sellingPrice * item.quantity,
      0
    );
    const tax = Math.round(subtotal * taxRate);
    const discount = 0;
    const total = subtotal + tax - discount;

    const now = new Date();
    const dateFormatted = now.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    const timeFormatted = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')} WIB`;

    const dateStamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}${String(now.getDate()).padStart(2, '0')}`;

    // Generate collision-resistant ID and order number (safe after deletions)
    const maxTrxNum = transactions.reduce((max, t) => {
      const match = t.id?.match(/^TRX-(\d+)$/);
      const num = match ? parseInt(match[1], 10) : 0;
      return num > max ? num : max;
    }, 1000);
    const nextTrxSeq = maxTrxNum + 1;

    const todayOrderPrefix = `#ORD-${dateStamp}-`;
    const maxDailyOrderSeq = transactions.reduce((max, t) => {
      if (t.orderNumber?.startsWith(todayOrderPrefix)) {
        const suffix = parseInt(t.orderNumber.slice(todayOrderPrefix.length), 10);
        if (!isNaN(suffix) && suffix > max) return suffix;
      }
      return max;
    }, 0);
    const orderNum = `${todayOrderPrefix}${String(maxDailyOrderSeq + 1).padStart(3, '0')}`;

    const linkedOrder = pendingQueueOrderId
      ? customerOrders.find((o) => o.id === pendingQueueOrderId)
      : undefined;

    const normalizedCashGiven =
      method === 'Tunai'
        ? (cashGiven !== undefined && Number.isFinite(cashGiven) ? Math.max(0, cashGiven) : total)
        : undefined;

    const newTransaction: Transaction = {
      id: `TRX-${String(nextTrxSeq)}`,
      orderNumber: orderNum,
      date: dateFormatted,
      time: timeFormatted,
      timestamp: Date.now(),
      customer: selectedCustomer || undefined,
      cashierName: cashierName,
      items: cart.map((item) => ({
        productId: item.product.id,
        productName: item.product.name,
        price: item.product.sellingPrice,
        quantity: item.quantity,
        image: item.product.image,
      })),
      subtotal,
      tax,
      discount,
      total,
      paymentMethod: method,
      cashGiven: normalizedCashGiven,
      change: method === 'Tunai' && normalizedCashGiven !== undefined
        ? Math.max(0, normalizedCashGiven - total)
        : 0,
      bankName: method === 'Transfer Bank' ? paymentDetails?.bankName : undefined,
      bankRefNumber: method === 'Transfer Bank' ? paymentDetails?.bankRefNumber : undefined,
      cardLastDigits: method === 'Kartu Debit' ? paymentDetails?.cardLastDigits : undefined,
      qrisRefNumber: method === 'QRIS' ? paymentDetails?.qrisRefNumber : undefined,
      status: 'Selesai',
      type: 'Penjualan',
      queueNumber: linkedOrder?.queueNumber,
      tableOrRoom: linkedOrder?.tableOrRoom,
    };

    // Guard against empty cart submission
    if (cart.length === 0) {
      showToast('Keranjang belanja masih kosong!', 'warning');
      setIsPaymentModalOpen(false);
      return newTransaction;
    }

    // Deduct stock and increment sold count
    setProducts((prev) =>
      prev.map((p) => {
        const cartItem = cart.find((item) => item.product.id === p.id);
        if (cartItem) {
          const newStock = Math.max(0, p.stock - cartItem.quantity);
          return {
            ...p,
            stock: newStock,
            isAvailable: newStock > 0,
            soldCount: (p.soldCount || 0) + cartItem.quantity,
          };
        }
        return p;
      })
    );

    // Update customer spending, loyalty points & order count
    if (selectedCustomer) {
      setCustomers((prev) =>
        prev.map((c) => {
          if (c.id === selectedCustomer.id) {
            const newOrders = (c.totalOrders || 0) + 1;
            const newSpent = (c.totalSpent || 0) + total;
            const earnedPoints = Math.floor(total / 10000);
            const newPoints = (c.points || 0) + earnedPoints;

            let updatedTier = c.tier || 'Reguler';
            if (newSpent >= 2500000) {
              updatedTier = 'VIP';
            } else if (newSpent >= 1000000) {
              updatedTier = 'Gold';
            } else if (newSpent >= 350000) {
              updatedTier = 'Silver';
            }

            return {
              ...c,
              totalOrders: newOrders,
              totalSpent: newSpent,
              points: newPoints,
              tier: updatedTier,
              lastOrderDate: dateFormatted,
            };
          }
          return c;
        })
      );
    }

    // Mark linked queue order as paid & completed
    if (pendingQueueOrderId) {
      setCustomerOrders((prev) =>
        prev.map((o) =>
          o.id === pendingQueueOrderId
            ? { ...o, status: 'SELESAI', isPaid: true }
            : o
        )
      );
      setSelectedCustomer(null);
    }

    // Save transaction
    setTransactions((prev) => [newTransaction, ...prev]);

    // Clear cart and prepare receipt
    setCompletedTransaction(newTransaction);
    clearCart();
    setIsPaymentModalOpen(false);
    setIsReceiptModalOpen(true);
    showToast(`Transaksi ${orderNum} berhasil!`, 'success');

    // Trigger auto-sync to Google Spreadsheet
    triggerBackgroundSync('TRANSACTION', newTransaction, `Transaksi ${orderNum}`);

    return newTransaction;
  };

  const reprintReceipt = (trx: Transaction) => {
    setCompletedTransaction(trx);
    setIsReceiptModalOpen(true);
    showToast(`Membuka struk pesanan ${trx.orderNumber} untuk dicetak ulang`, 'info');
  };

  const deleteTransaction = (id: string) => {
    const target = transactions.find((t) => t.id === id);
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    showToast(`Transaksi ${target?.orderNumber || id} telah dihapus dari riwayat`, 'info');
  };

  const updateTransactionStatus = (
    id: string,
    status: 'Selesai' | 'Dibatalkan' | 'Tertunda'
  ) => {
    setTransactions((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status } : t))
    );
    showToast(`Status transaksi diperbarui menjadi "${status}"`, 'success');
  };

  // Customer Self-Order Queue Handlers
  const addCustomerOrder = (
    orderData: Omit<CustomerOrder, 'id' | 'queueNumber' | 'orderTime' | 'orderTimestamp' | 'status'>
  ): CustomerOrder => {
    const todayOrdersCount = customerOrders.filter((o) => {
      const d = new Date(o.orderTimestamp);
      const now = new Date();
      return d.toDateString() === now.toDateString();
    }).length;

    const queueNumber = `ANT-${String(todayOrdersCount + 1).padStart(3, '0')}`;
    const now = new Date();
    const orderTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} WIB`;
    const uniqueId = `ORD-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    const newOrder: CustomerOrder = {
      ...orderData,
      id: uniqueId,
      queueNumber,
      orderTime,
      orderTimestamp: Date.now(),
      status: 'MENUNGGU',
    };

    setCustomerOrders((prev) => [newOrder, ...prev]);

    // Send in-app notification for cashier
    addCustomNotification({
      title: `📢 Pesanan Masuk #${queueNumber} (${newOrder.customerName})`,
      message: `${newOrder.items.length} menu dipesan via QR Katalog (${newOrder.tableOrRoom || 'Meja'}). Total: ${formatCurrency(newOrder.total)}`,
      type: 'new_order',
      urgency: 'critical',
    });

    // Auto-sync customer order to Google Sheets
    triggerBackgroundSync('ORDER', newOrder, `Antrian #${queueNumber}`);

    return newOrder;
  };

  const updateCustomerOrderStatus = (
    orderId: string,
    status: CustomerOrderStatus,
    isPaid?: boolean
  ) => {
    setCustomerOrders((prev) =>
      prev.map((o) => {
        if (o.id === orderId) {
          return {
            ...o,
            status,
            isPaid: isPaid !== undefined ? isPaid : o.isPaid,
          };
        }
        return o;
      })
    );
    showToast(`Status antrian diperbarui: ${status}`, 'success');
  };

  const deleteCustomerOrder = (orderId: string) => {
    setCustomerOrders((prev) => prev.filter((o) => o.id !== orderId));
    showToast('Pesanan berhasil dihapus dari antrian', 'info');
  };

  const transferOrderToPOSCart = (order: CustomerOrder) => {
    const newCartItems: CartItem[] = [];
    order.items.forEach((item) => {
      const prod = products.find((p) => p.id === item.productId);
      if (prod) {
        newCartItems.push({
          product: prod,
          quantity: item.quantity,
        });
      } else {
        newCartItems.push({
          product: {
            id: item.productId,
            name: item.productName,
            sku: 'ORD-AUTO',
            category: 'Menu',
            purchasePrice: Math.round(item.price * 0.6),
            sellingPrice: item.price,
            stock: 99,
            unit: 'Porsi',
            image: item.image,
            isAvailable: true,
          },
          quantity: item.quantity,
        });
      }
    });

    setCart(newCartItems);

    const existingCustomer = customers.find(
      (c) => c.name.toLowerCase() === order.customerName.toLowerCase()
    );
    if (existingCustomer) {
      setSelectedCustomer(existingCustomer);
    } else {
      const tempCust: Customer = {
        id: `CUST-AUTO-${Date.now().toString(36)}`,
        name: order.customerName,
        phone: order.customerPhone || '08123456789',
        tier: 'Reguler',
        totalOrders: 1,
        totalSpent: order.total,
        points: 0,
        createdAt: new Date().toISOString().split('T')[0],
      };
      setSelectedCustomer(tempCust);
    }

    setPendingQueueOrderId(order.id);
    setCurrentTab('pos');
    setPendingPaymentMethod(
      order.paymentMethod === 'Transfer Bank'
        ? 'Transfer Bank'
        : order.paymentMethod === 'Kartu Debit'
        ? 'Kartu Debit'
        : 'Tunai'
    );
    setIsPaymentModalOpen(true);
    showToast(`Pesanan #${order.queueNumber} (${order.customerName}) dimuat ke Kasir POS`, 'success');
  };

  // =========================================================
  // GOOGLE APPS SCRIPT / GOOGLE SHEETS INTEGRATION METHODS
  // =========================================================
  const updateGoogleSheetsConfig = (cfg: Partial<GoogleSheetsConfig>) => {
    setGoogleSheetsConfig((prev) => ({ ...prev, ...cfg }));
    showToast('Konfigurasi Google Sheets berhasil diperbarui', 'success');
  };

  const clearGoogleSheetsLogs = () => {
    setGoogleSheetsSyncLogs([]);
    showToast('Riwayat sinkronisasi telah dibersihkan', 'info');
  };

  const logSyncActivity = (
    action: GoogleSheetsSyncLog['action'],
    status: GoogleSheetsSyncLog['status'],
    summary: string,
    details?: string,
    itemsCount?: number
  ) => {
    const newLog: GoogleSheetsSyncLog = {
      id: `SYNC-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`,
      timestamp: Date.now(),
      action,
      status,
      summary,
      details,
      itemsCount,
    };
    setGoogleSheetsSyncLogs((prev) => [newLog, ...prev.slice(0, 49)]);
  };

  const triggerBackgroundSync = async (
    action: 'TRANSACTION' | 'PRODUCT' | 'EXPENSE' | 'ORDER',
    data: any,
    label: string
  ) => {
    if (!googleSheetsConfig.enabled || !googleSheetsConfig.webAppUrl) return;

    if (action === 'TRANSACTION' && !googleSheetsConfig.autoSyncTransactions) return;
    if (action === 'PRODUCT' && !googleSheetsConfig.autoSyncProducts) return;
    if (action === 'EXPENSE' && !googleSheetsConfig.autoSyncExpenses) return;
    if (action === 'ORDER' && !googleSheetsConfig.autoSyncOrders) return;

    try {
      const res = await sendPayloadToGoogleAppsScript(
        googleSheetsConfig.webAppUrl,
        action,
        data,
        storeProfile
      );
      if (res.success) {
        logSyncActivity(action, 'SUCCESS', `Auto-sync: ${label} tercatat di Google Sheets`);
        setGoogleSheetsConfig((prev) => ({
          ...prev,
          lastSyncTimestamp: Date.now(),
          lastSyncStatus: 'success',
          lastSyncMessage: `${label} tersinkron`,
        }));
      } else {
        logSyncActivity(action, 'FAILED', `Gagal auto-sync ${label}`, res.message);
        setGoogleSheetsConfig((prev) => ({
          ...prev,
          lastSyncTimestamp: Date.now(),
          lastSyncStatus: 'error',
          lastSyncMessage: res.message,
        }));
      }
    } catch (e: any) {
      logSyncActivity(action, 'FAILED', `Error auto-sync ${label}`, e.message);
    }
  };

  const syncAllToGoogleSheets = async (): Promise<{ success: boolean; message: string }> => {
    if (!googleSheetsConfig.webAppUrl) {
      showToast('Harap masukkan URL Web App Google Apps Script terlebih dahulu', 'warning');
      return { success: false, message: 'URL Web App belum diisi' };
    }

    showToast('Memulai sinkronisasi seluruh data ke Google Spreadsheet...', 'info');
    const fullPayload = {
      store: storeProfile,
      products,
      transactions,
      expenses,
      customerOrders,
    };

    const res = await sendPayloadToGoogleAppsScript(
      googleSheetsConfig.webAppUrl,
      'FULL_SYNC',
      fullPayload,
      storeProfile
    );

    if (res.success) {
      const msg = 'Data produk, transaksi, dan kas berhasil disinkronkan ke Google Spreadsheet.';
      showToast(msg, 'success');
      logSyncActivity(
        'FULL_SYNC',
        'SUCCESS',
        'Sinkronisasi Massal Lengkap Berhasil',
        `${products.length} Produk, ${transactions.length} Transaksi, ${expenses.length} Biaya`,
        products.length + transactions.length + expenses.length
      );
      setGoogleSheetsConfig((prev) => ({
        ...prev,
        enabled: true,
        lastSyncTimestamp: Date.now(),
        lastSyncStatus: 'success',
        lastSyncMessage: 'Sinkronisasi penuh sukses',
      }));
      return { success: true, message: msg };
    } else {
      showToast(res.message, 'error');
      logSyncActivity('FULL_SYNC', 'FAILED', 'Sinkronisasi Massal Gagal', res.message);
      setGoogleSheetsConfig((prev) => ({
        ...prev,
        lastSyncTimestamp: Date.now(),
        lastSyncStatus: 'error',
        lastSyncMessage: res.message,
      }));
      return { success: false, message: res.message };
    }
  };

  const testGoogleSheetsConnection = async (): Promise<{ success: boolean; message: string }> => {
    if (!googleSheetsConfig.webAppUrl) {
      return { success: false, message: 'Harap masukkan URL Web App Google Apps Script.' };
    }

    const res = await sendPayloadToGoogleAppsScript(
      googleSheetsConfig.webAppUrl,
      'TEST_PING',
      { ping: true, store: storeProfile.name },
      storeProfile
    );

    if (res.success) {
      logSyncActivity('TEST_PING', 'SUCCESS', 'Tes koneksi Google Apps Script berhasil aktif');
      setGoogleSheetsConfig((prev) => ({
        ...prev,
        enabled: true,
        lastSyncTimestamp: Date.now(),
        lastSyncStatus: 'success',
        lastSyncMessage: 'Koneksi terhubung optimal',
      }));
      return { success: true, message: 'Koneksi Google Apps Script berhasil. Spreadsheet siap menerima data.' };
    } else {
      logSyncActivity('TEST_PING', 'FAILED', 'Tes koneksi gagal', res.message);
      setGoogleSheetsConfig((prev) => ({
        ...prev,
        lastSyncTimestamp: Date.now(),
        lastSyncStatus: 'error',
        lastSyncMessage: res.message,
      }));
      return { success: false, message: res.message };
    }
  };

  // =========================================================
  // AUTOMATED FINANCIAL BACKUP SCHEDULING (GOOGLE DRIVE & CLOUD)
  // =========================================================
  const runAutoBackupNow = async (): Promise<{ success: boolean; message: string; driveLink?: string }> => {
    setIsAutoBackupRunning(true);
    try {
      const backupData = exportBackupJson();
      const cleanStoreName = (storeProfile.name || 'Toko').replace(/[^a-zA-Z0-9_-]/g, '_');
      const now = new Date();
      const timestampStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
      const filename = `DelPOS_Backup_${cleanStoreName}_${timestampStr}.json`;

      let driveSuccess = false;
      let driveLink: string | undefined = undefined;
      let driveFileId: string | undefined = undefined;
      let cloudSuccess = false;
      const errors: string[] = [];

      // 1. Target: Google Drive
      if (autoBackupSchedule.target === 'google_drive' || autoBackupSchedule.target === 'both') {
        const driveRes = await uploadBackupToGoogleDrive(backupData, filename);
        if (driveRes.success) {
          driveSuccess = true;
          driveLink = driveRes.webViewLink;
          driveFileId = driveRes.fileId;
        } else {
          errors.push(`Google Drive: ${driveRes.error || 'Gagal unggah'}`);
        }
      }

      // 2. Target: Cloud Storage (Firestore Secure Collection)
      if (autoBackupSchedule.target === 'cloud_storage' || autoBackupSchedule.target === 'both') {
        const cloudRes = await uploadBackupToCloudStorage(currentTenantId, backupData);
        if (cloudRes.success) {
          cloudSuccess = true;
        } else {
          errors.push(`Cloud: ${cloudRes.error || 'Gagal simpan'}`);
        }
      }

      const isSuccessful =
        autoBackupSchedule.target === 'google_drive'
          ? driveSuccess
          : autoBackupSchedule.target === 'cloud_storage'
          ? cloudSuccess
          : driveSuccess || cloudSuccess;

      const summaryMsg = isSuccessful
        ? `Cadangan berhasil disimpan (${driveSuccess ? 'Google Drive' : ''}${driveSuccess && cloudSuccess ? ' & ' : ''}${cloudSuccess ? 'Cloud Firestore' : ''})`
        : `Gagal mencadangkan: ${errors.join(', ')}`;

      const jsonStr = JSON.stringify(backupData);
      const sizeFormatted = formatBytes(new Blob([jsonStr]).size);
      const newLog: AutoBackupLog = {
        id: `BACKUP-${Date.now()}`,
        timestamp: Date.now(),
        filename,
        sizeFormatted,
        target: autoBackupSchedule.target,
        status: isSuccessful ? 'success' : 'failed',
        driveFileId,
        driveViewLink: driveLink,
        itemCount: {
          transactions: backupData.summary.totalTransactions,
          expenses: backupData.summary.totalExpenses,
          products: backupData.summary.totalProducts,
        },
        notes: summaryMsg,
      };

      setAutoBackupLogs((prev) => [newLog, ...prev.slice(0, 29)]);
      setAutoBackupSchedule((prev) => ({
        ...prev,
        lastRunTimestamp: Date.now(),
        lastStatus: isSuccessful ? 'success' : 'failed',
        lastMessage: summaryMsg,
      }));

      if (isSuccessful) {
        showToast(summaryMsg, 'success');
        addCustomNotification({
          type: 'system',
          title: 'Cadangan Keuangan Otomatis Berhasil',
          message: `Salinan data keuangan "${filename}" (${sizeFormatted}) berhasil disimpan ke ${driveSuccess ? 'Google Drive' : ''}${driveSuccess && cloudSuccess ? ' & ' : ''}${cloudSuccess ? 'Cloud Storage' : ''}.`,
          actionTab: 'backup',
          urgency: 'info',
        });
        return { success: true, message: summaryMsg, driveLink };
      } else {
        showToast(`❌ ${summaryMsg}`, 'error');
        return { success: false, message: summaryMsg };
      }
    } catch (err: any) {
      const msg = err?.message || 'Terjadi kesalahan sistem saat pencadangan otomatis.';
      showToast(`❌ ${msg}`, 'error');
      return { success: false, message: msg };
    } finally {
      setIsAutoBackupRunning(false);
    }
  };

  const updateAutoBackupSchedule = (updated: Partial<AutoBackupSchedule>) => {
    setAutoBackupSchedule((prev) => ({ ...prev, ...updated }));
    showToast('Jadwal pencadangan otomatis disimpan', 'success');
  };

  const deleteAutoBackupLog = (id: string) => {
    setAutoBackupLogs((prev) => prev.filter((l) => l.id !== id));
    showToast('Catatan riwayat cadangan dihapus', 'info');
  };

  const clearAutoBackupLogs = () => {
    setAutoBackupLogs([]);
    showToast('Semua riwayat cadangan telah dibersihkan', 'info');
  };

  // Background Auto-Backup Scheduler Check (runs every minute while app is open)
  useEffect(() => {
    if (!autoBackupSchedule.enabled) return;

    const checkSchedule = () => {
      if (isAutoBackupRunning) return;
      if (isScheduleDue(autoBackupSchedule)) {
        console.log('[DelPOS] Scheduled auto-backup is due. Triggering automatic backup...');
        runAutoBackupNow();
      }
    };

    checkSchedule();
    const intervalId = setInterval(checkSchedule, 60000);
    return () => clearInterval(intervalId);
  }, [autoBackupSchedule, isAutoBackupRunning]);

  return (
    <AppContext.Provider
      value={{
        currentTab,
        setCurrentTab,
        reportSubTab,
        setReportSubTab,
        isMobileSimulation,
        setIsMobileSimulation,
        searchGlobalQuery,
        setSearchGlobalQuery,
        isSidebarOpen,
        setIsSidebarOpen,
        currentUser,
        currentDeviceInfo,
        isAuthenticated: !!currentUser,
        registeredUsers,
        registerDirectly,
        sendVerificationEmail,
        verifyEmailCode,
        confirmEmailVerification,
        updateUserEmail,
        pendingEmailVerification,
        verifyOtpCode,
        sendWhatsAppOtp,
        resendWhatsAppOtp,
        resendVerificationCode,
        sendPasswordResetLink,
        resetUserPassword,
        loginWithCredentials,
        logoutUser,
        isEmailModalOpen,
        setIsEmailModalOpen,
        latestSimulatedEmail,
        storeProfile,
        updateStoreProfile,
        cashierName,
        setCashierName,
        categories,
        addCategory,
        updateCategory,
        deleteCategory,
        products,
        addProduct,
        updateProduct,
        deleteProduct,
        restockProduct,
        cart,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        selectedCustomer,
        setSelectedCustomer,
        transactions,
        expenses,
        addExpense,
        deleteExpense,
        deleteTransaction,
        updateTransactionStatus,
        reprintReceipt,
        customers,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        recordCustomerDebtPayment,
        adjustCustomerPoints,
        isPaymentModalOpen,
        setIsPaymentModalOpen,
        pendingPaymentMethod,
        setPendingPaymentMethod,
        completedTransaction,
        setCompletedTransaction,
        isReceiptModalOpen,
        setIsReceiptModalOpen,
        processPayment,
        exportBackupJson,
        restoreBackupJson,
        toasts,
        showToast,
        dismissToast,
        notifications,
        unreadNotificationCount,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        clearNotifications,
        deleteNotification,
        addCustomNotification,
        formatCurrency,
        currentLicense,
        activateLicenseKey,
        refreshLicense,
        isSuperAdminOpen,
        setIsSuperAdminOpen,
        openSuperAdminPortal,
        customerOrders,
        addCustomerOrder,
        updateCustomerOrderStatus,
        deleteCustomerOrder,
        transferOrderToPOSCart,
        isCatalogQRModalOpen,
        setIsCatalogQRModalOpen,
        googleSheetsConfig,
        updateGoogleSheetsConfig,
        googleSheetsSyncLogs,
        syncAllToGoogleSheets,
        testGoogleSheetsConnection,
        clearGoogleSheetsLogs,
        autoBackupSchedule,
        updateAutoBackupSchedule,
        autoBackupLogs,
        runAutoBackupNow,
        deleteAutoBackupLog,
        clearAutoBackupLogs,
        isAutoBackupRunning,
        isPwaInstallModalOpen,
        setIsPwaInstallModalOpen,
        isEditProfilePhotoModalOpen,
        setIsEditProfilePhotoModalOpen,
        isAppLocked,
        setIsAppLocked,
        lockDurationMinutes,
        setLockDurationMinutes,
        lockAppNow,
        unlockApp,
        loginWithGoogle,
        lastActiveTimestamp,
        updateActivity,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
