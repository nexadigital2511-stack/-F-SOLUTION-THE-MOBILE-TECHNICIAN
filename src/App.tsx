import { FilePlus2, Wrench } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useState } from 'react';
import { DashboardView } from './components/DashboardView';
import { HistoryView } from './components/HistoryView';
import { LandingPage } from './components/LandingPage';
import { MobileBottomBar, MobileTopHeader, SidebarNav } from './components/Navigation';
import { NewInvoiceForm } from './components/NewInvoiceForm';
import { NewRepairForm } from './components/NewRepairForm';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallModal } from './components/PWAInstallButton';
import { ReceiptView } from './components/ReceiptView';
import { SettingsView } from './components/SettingsView';
import { SplashScreen } from './components/SplashScreen';
import { ToastContainer, type ToastItem } from './components/Toast';
import type {
  ActiveReceipt,
  NavSection,
  RepairBillDraft,
  RepairBillRecord,
  SalesInvoiceDraft,
  SalesInvoiceRecord,
  ShopSettings,
} from './types/billing';
import {
  createRepairBill,
  createSalesInvoice,
  deleteRepairBill,
  deleteSalesInvoice,
  loadRepairBills,
  loadSalesInvoices,
  loadSettings,
  restoreBackupPayload,
  saveSettings,
} from './utils/storage';

const SECTION_META: Record<NavSection, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Overview of your mobile shop sales and repairing revenue',
  },
  'new-invoice': {
    title: 'New Sales Invoice',
    subtitle: 'Create a mobile or accessory sales bill with automatic INV numbering',
  },
  'new-repair': {
    title: 'New Repairing Bill',
    subtitle: 'Record repair diagnostics, parts, labour charges, and advance payment',
  },
  'invoice-history': {
    title: 'Invoice History',
    subtitle: 'Search, preview, print, and export past sales invoices',
  },
  'repair-history': {
    title: 'Repairing History',
    subtitle: 'Search, preview, print, and track repairing bills and balances',
  },
  settings: {
    title: 'Shop Settings',
    subtitle: 'Configure shop profile, logo, GST rules, and local data backup',
  },
};

function isStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export default function App() {
  const [showSplash, setShowSplash] = useState<boolean>(() => isStandaloneDisplay());
  const [viewMode, setViewMode] = useState<'landing' | 'app'>(() =>
    isStandaloneDisplay() ? 'app' : 'landing'
  );
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [settings, setSettings] = useState<ShopSettings>(() => loadSettings());
  const [salesInvoices, setSalesInvoices] = useState<SalesInvoiceRecord[]>(() =>
    loadSalesInvoices()
  );
  const [repairBills, setRepairBills] = useState<RepairBillRecord[]>(() => loadRepairBills());
  const [activeReceipt, setActiveReceipt] = useState<ActiveReceipt | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  const notify = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleEnterApp = (targetSection: NavSection = 'dashboard') => {
    setActiveReceipt(null);
    setActiveSection(targetSection);
    setViewMode('app');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToLanding = () => {
    setActiveReceipt(null);
    setViewMode('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSection = (section: NavSection) => {
    setActiveReceipt(null);
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGenerateInvoice = (draft: SalesInvoiceDraft) => {
    const created = createSalesInvoice(draft, settings);
    setSalesInvoices(loadSalesInvoices());
    setActiveReceipt({ kind: 'sale', record: created, returnTo: 'new-invoice' });
    notify(`Invoice ${created.invoiceNumber} generated`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGenerateRepairBill = (draft: RepairBillDraft) => {
    const created = createRepairBill(draft, settings);
    setRepairBills(loadRepairBills());
    setActiveReceipt({ kind: 'repair', record: created, returnTo: 'new-repair' });
    notify(`Repairing bill ${created.billNumber} generated`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenSale = (record: SalesInvoiceRecord, origin: NavSection) => {
    setActiveReceipt({ kind: 'sale', record, returnTo: origin });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenRepair = (record: RepairBillRecord, origin: NavSection) => {
    setActiveReceipt({ kind: 'repair', record, returnTo: origin });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteReceipt = (kind: 'sale' | 'repair', id: string) => {
    if (kind === 'sale') {
      setSalesInvoices(deleteSalesInvoice(id));
      notify('Invoice deleted');
    } else {
      setRepairBills(deleteRepairBill(id));
      notify('Repairing bill deleted');
    }
    const target = activeReceipt?.returnTo || 'dashboard';
    setActiveReceipt(null);
    setActiveSection(target);
  };

  const handleUpdateSettings = (next: ShopSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleRestoreBackup = (rawPayload: unknown) => {
    const restored = restoreBackupPayload(rawPayload);
    setSettings(restored.settings);
    setSalesInvoices(restored.salesInvoices);
    setRepairBills(restored.repairBills);
  };

  const currentMeta = activeReceipt
    ? {
        title:
          activeReceipt.kind === 'sale'
            ? activeReceipt.record.invoiceNumber
            : activeReceipt.record.billNumber,
        subtitle:
          activeReceipt.kind === 'sale'
            ? `Sales invoice for ${activeReceipt.record.customerName}`
            : `Repairing bill for ${activeReceipt.record.customerName}`,
      }
    : SECTION_META[activeSection];

  const viewKey = activeReceipt
    ? `receipt-${activeReceipt.kind}-${activeReceipt.record.id}`
    : activeSection;

  if (viewMode === 'landing') {
    return (
      <>
        <SplashScreen visible={showSplash} onComplete={handleSplashComplete} />
        <OfflineIndicator />
        <LandingPage
          settings={settings}
          salesInvoices={salesInvoices}
          repairBills={repairBills}
          onGetStarted={handleEnterApp}
        />
        <PWAInstallModal />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="min-h-dvh bg-[#050505] text-white flex flex-col lg:flex-row">
      <SplashScreen visible={showSplash} onComplete={handleSplashComplete} />
      <OfflineIndicator />

      {/* Desktop Sidebar */}
      <SidebarNav
        activeSection={activeSection}
        hasActiveReceipt={Boolean(activeReceipt)}
        settings={settings}
        onSelectSection={handleSelectSection}
        onBackToLanding={handleBackToLanding}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <MobileTopHeader
          activeSection={activeSection}
          hasActiveReceipt={Boolean(activeReceipt)}
          settings={settings}
          onSelectSection={handleSelectSection}
          onBackToLanding={handleBackToLanding}
        />

        {/* Desktop Top Bar */}
        <header className="no-print hidden lg:flex items-center justify-between gap-6 border-b border-white/10 glass-surface sticky top-0 z-20 px-8 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold text-white">{currentMeta.title}</h2>
            <p className="truncate text-xs text-[#A1A1AA]">{currentMeta.subtitle}</p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleSelectSection('new-invoice')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl brand-orange-gradient px-4 py-2 text-xs font-bold text-white transition hover:brightness-110 active:scale-[0.98] whitespace-nowrap"
            >
              <FilePlus2 className="h-4 w-4" />
              <span>New Invoice</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectSection('new-repair')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#00BFFF]/40 bg-[#00BFFF]/10 px-4 py-2 text-xs font-bold text-[#00BFFF] transition hover:bg-[#00BFFF]/20 active:scale-[0.98] whitespace-nowrap"
            >
              <Wrench className="h-4 w-4" />
              <span>New Repair Bill</span>
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-5 pb-24 sm:px-6 lg:px-8 lg:py-8">
          {/* Mobile Section Heading */}
          {!activeReceipt && activeSection !== 'dashboard' && (
            <div className="no-print mb-5 lg:hidden">
              <h1 className="text-xl font-extrabold tracking-tight text-white">
                {currentMeta.title}
              </h1>
              <p className="mt-1 text-xs text-[#A1A1AA]">{currentMeta.subtitle}</p>
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={viewKey}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeReceipt ? (
                <ReceiptView
                  activeReceipt={activeReceipt}
                  onBackToDashboard={() => handleSelectSection('dashboard')}
                  onBackToOrigin={() => {
                    const target = activeReceipt.returnTo;
                    setActiveReceipt(null);
                    setActiveSection(target);
                  }}
                  onDelete={handleDeleteReceipt}
                  onNotify={notify}
                />
              ) : activeSection === 'dashboard' ? (
                <DashboardView
                  salesInvoices={salesInvoices}
                  repairBills={repairBills}
                  onNavigate={handleSelectSection}
                  onOpenSale={(rec) => handleOpenSale(rec, 'dashboard')}
                  onOpenRepair={(rec) => handleOpenRepair(rec, 'dashboard')}
                />
              ) : activeSection === 'new-invoice' ? (
                <NewInvoiceForm
                  settings={settings}
                  onGenerateInvoice={handleGenerateInvoice}
                />
              ) : activeSection === 'new-repair' ? (
                <NewRepairForm
                  settings={settings}
                  onGenerateRepairBill={handleGenerateRepairBill}
                />
              ) : activeSection === 'invoice-history' ? (
                <HistoryView
                  mode="sale"
                  salesInvoices={salesInvoices}
                  onOpenSale={(rec) => handleOpenSale(rec, 'invoice-history')}
                  onCreateNew={() => handleSelectSection('new-invoice')}
                  onNotify={notify}
                />
              ) : activeSection === 'repair-history' ? (
                <HistoryView
                  mode="repair"
                  repairBills={repairBills}
                  onOpenRepair={(rec) => handleOpenRepair(rec, 'repair-history')}
                  onCreateNew={() => handleSelectSection('new-repair')}
                  onNotify={notify}
                />
              ) : (
                <SettingsView
                  settings={settings}
                  onUpdateSettings={handleUpdateSettings}
                  onRestoreBackup={handleRestoreBackup}
                  onNotify={notify}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Quick Bar */}
      <MobileBottomBar
        activeSection={activeSection}
        hasActiveReceipt={Boolean(activeReceipt)}
        onSelectSection={handleSelectSection}
      />

      {/* PWA Install Guide Modal */}
      <PWAInstallModal />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
