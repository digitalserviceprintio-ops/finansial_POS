import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AppProvider, useApp } from './context/AppContext';
import { TopHeader } from './components/TopHeader';
import { Sidebar } from './components/Sidebar';
import { BottomNav } from './components/BottomNav';
import { ToastContainer } from './components/ToastContainer';

// Views
import { DashboardView } from './views/DashboardView';
import { POSView } from './views/POSView';
import { TransactionsView } from './views/TransactionsView';
import { ProductsView } from './views/ProductsView';
import { CategoriesView } from './views/CategoriesView';
import { CashflowView } from './views/CashflowView';
import { FinanceReportView } from './views/FinanceReportView';
import { CustomersView } from './views/CustomersView';
import { AboutView } from './views/AboutView';
import { SettingsView } from './views/SettingsView';
import { BackupView } from './views/BackupView';
import { AuthView } from './views/AuthView';
import { VerifyEmailView } from './views/VerifyEmailView';
import { SuperAdminView } from './views/SuperAdminView';
import { OrdersQueueView } from './views/OrdersQueueView';
import { CustomerCatalogView } from './views/CustomerCatalogView';
import { GoogleAppsScriptView } from './views/GoogleAppsScriptView';
import { GmailView } from './views/GmailView';

// Modals
import { PaymentModal } from './components/modals/PaymentModal';
import { ReceiptModal } from './components/modals/ReceiptModal';
import { AddProductModal } from './components/modals/AddProductModal';
import { AddExpenseModal } from './components/modals/AddExpenseModal';
import { CustomerCatalogQRModal } from './components/modals/CustomerCatalogQRModal';
import { PwaInstallModal } from './components/modals/PwaInstallModal';
import { EditProfilePhotoModal } from './components/modals/EditProfilePhotoModal';
import { AppLockModal } from './components/modals/AppLockModal';
import { NotificationPopupManager } from './components/NotificationPopupManager';
import { LicenseExpirationAlert } from './components/LicenseExpirationAlert';
import { Footer } from './components/Footer';
import { useGlobalCardSpotlight } from './components/ui/SpotlightCard';
import { Product } from './types';

const MainAppContent: React.FC = () => {
  const {
    currentTab,
    setCurrentTab,
    isMobileSimulation,
    currentUser,
    isSuperAdminOpen,
    setIsSuperAdminOpen,
    isCatalogQRModalOpen,
    setIsCatalogQRModalOpen,
    isPwaInstallModalOpen,
    setIsPwaInstallModalOpen,
    isEditProfilePhotoModalOpen,
    setIsEditProfilePhotoModalOpen,
    currentLicense,
  } = useApp();

  // Modals state
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const mainScrollRef = React.useRef<HTMLElement | null>(null);

  // Activate smooth cursor-following spotlight & glowing border on all matte cards
  useGlobalCardSpotlight();

  // Smooth scroll content template back to top when switching views
  React.useEffect(() => {
    if (mainScrollRef.current) {
      mainScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentTab]);

  // Secret shortcut for Super Admin (Ctrl+Shift+S or Cmd+Shift+S or hash #superadmin)
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'S' || e.key === 's' || e.key === 'A' || e.key === 'a')) {
        e.preventDefault();
        setIsSuperAdminOpen(true);
        window.location.hash = '#superadmin';
      }
    };

    const handleHashChange = () => {
      if (window.location.hash === '#superadmin') {
        setIsSuperAdminOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, [setIsSuperAdminOpen]);

  // If Super Admin portal is triggered, show dedicated Super Admin Suite
  if (isSuperAdminOpen) {
    return (
      <div className="min-h-screen bg-slate-950 p-3 sm:p-6 md:p-8 text-slate-200">
        <div className="max-w-7xl mx-auto">
          <SuperAdminView
            onExitSuperAdmin={() => {
              setIsSuperAdminOpen(false);
              window.location.hash = '';
            }}
          />
        </div>
        <ToastContainer />
      </div>
    );
  }

  // Direct customer catalog mode (when scanning QR with ?mode=katalog or #katalog)
  const isDirectCatalogMode =
    currentTab === 'customer_catalog' ||
    (typeof window !== 'undefined' &&
      (window.location.hash === '#katalog' ||
        new URLSearchParams(window.location.search).get('mode') === 'katalog'));

  if (isDirectCatalogMode) {
    return (
      <div className="min-h-screen bg-[#f8f9fe]">
        <CustomerCatalogView
          onBackToApp={
            currentUser
              ? () => {
                  setCurrentTab('pos');
                  if (window.location.hash === '#katalog') {
                    window.location.hash = '';
                  }
                }
              : undefined
          }
        />
        <ToastContainer />
      </div>
    );
  }

  // If user is not logged in or in login tab, show full Auth gateway
  if (!currentUser || currentTab === 'login') {
    return (
      <>
        <AuthView />
        <ToastContainer />
      </>
    );
  }

  // If user has not verified their email, enforce verification before accessing POS features
  if (!currentUser.isEmailVerified) {
    return (
      <>
        <VerifyEmailView />
        <ToastContainer />
      </>
    );
  }

  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setIsAddProductOpen(true);
  };

  const handleOpenEditProduct = (product: Product) => {
    setEditingProduct(product);
    setIsAddProductOpen(true);
  };

  const renderActiveView = () => {
    switch (currentTab) {
      case 'dashboard':
        return <DashboardView />;
      case 'pos':
        return <POSView />;
      case 'orders':
        return (
          <OrdersQueueView
            onOpenQRModal={() => setIsCatalogQRModalOpen(true)}
          />
        );
      case 'customer_catalog':
        return (
          <CustomerCatalogView
            onBackToApp={() => setCurrentTab('pos')}
          />
        );
      case 'transactions':
        return <TransactionsView />;
      case 'products':
        return (
          <ProductsView
            onOpenAddModal={handleOpenAddProduct}
            onOpenEditModal={handleOpenEditProduct}
          />
        );
      case 'categories':
        return (
          <CategoriesView
            onOpenAddProductModal={handleOpenAddProduct}
            onOpenEditProductModal={handleOpenEditProduct}
          />
        );
      case 'customers':
        return <CustomersView />;
      case 'cashflow':
        return <CashflowView onOpenAddExpenseModal={() => setIsAddExpenseOpen(true)} />;
      case 'reports':
        return <FinanceReportView onOpenAddExpenseModal={() => setIsAddExpenseOpen(true)} />;
      case 'backup':
        return <BackupView />;
      case 'google_apps_script':
        return <GoogleAppsScriptView />;
      case 'gmail':
        return <GmailView />;
      case 'about':
        return <AboutView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="flex min-h-screen lg:h-[100dvh] lg:overflow-hidden flex-col bg-[#F1EDE7] text-[#141210] dark:bg-[#0B0C0F] dark:text-[#F4F5F7] font-sans antialiased transition-colors duration-300">
      {/* Top Header (strictly z-40 shrink-0 above sidebar and content) */}
      <TopHeader />

      {/* Main Workspace Frame - Clean Separated Desktop Shell */}
      <div className="flex flex-1 min-h-0 min-w-0 relative lg:p-3.5 lg:gap-3.5 overflow-x-clip lg:overflow-visible">
        <Sidebar />

        <main
          ref={mainScrollRef}
          className="relative z-10 flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden no-scrollbar lg:rounded-2xl lg:border lg:border-[#E5DFD6] lg:bg-[#FAF8F5]/95 lg:dark:border-white/[0.07] lg:dark:bg-[#111216]/95 lg:shadow-[0_1px_4px_rgba(20,18,16,0.04)] p-3.5 sm:p-5 md:p-7 lg:p-8 xl:p-9 pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-10 flex flex-col justify-between transition-colors duration-300"
        >
          <div className="mx-auto w-full max-w-[1380px] min-w-0">
            <LicenseExpirationAlert />
            <AnimatePresence mode="wait">
              <motion.div
                key={currentTab}
                initial={{ opacity: 0, y: 12, scale: 0.992 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.995 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                className="w-full min-w-0 will-change-transform"
              >
                {renderActiveView()}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Clean Plain Footer */}
          <div className="mx-auto w-full max-w-[1400px] min-w-0">
            <Footer />
          </div>
        </main>

        <BottomNav />
      </div>

      {/* Global Modals */}
      <PaymentModal />
      <ReceiptModal />
      <CustomerCatalogQRModal
        isOpen={isCatalogQRModalOpen}
        onClose={() => setIsCatalogQRModalOpen(false)}
      />
      <AddProductModal
        isOpen={isAddProductOpen}
        onClose={() => {
          setIsAddProductOpen(false);
          setEditingProduct(null);
        }}
        editingProduct={editingProduct}
      />
      <AddExpenseModal
        isOpen={isAddExpenseOpen}
        onClose={() => setIsAddExpenseOpen(false)}
      />
      <PwaInstallModal
        isOpen={isPwaInstallModalOpen}
        onClose={() => setIsPwaInstallModalOpen(false)}
      />
      <EditProfilePhotoModal
        isOpen={isEditProfilePhotoModalOpen}
        onClose={() => setIsEditProfilePhotoModalOpen(false)}
      />

      {/* Auto-Lock Inactivity Security Pop-up Modal (10 Menit) */}
      <AppLockModal />

      {/* Interactive Global Pop-up Notification Engine */}
      <NotificationPopupManager />

      {/* Global Notifications Toast */}
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainAppContent />
    </AppProvider>
  );
}
