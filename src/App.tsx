import { FilePlus2, Lock, Wrench, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  type AuthScreenMode,
  CreateAdminView,
  ForgotPasswordView,
  LoginView,
} from './components/AuthViews';
import { DashboardView } from './components/DashboardView';
import { HistoryView } from './components/HistoryView';
import { LandingPage } from './components/LandingPage';
import {
  canAccessSection,
  MobileBottomBar,
  MobileTopHeader,
  NAV_SECTIONS,
  SidebarNav,
} from './components/Navigation';
import { NewInvoiceForm } from './components/NewInvoiceForm';
import { NewRepairForm } from './components/NewRepairForm';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallModal } from './components/PWAInstallButton';
import { ReceiptView } from './components/ReceiptView';
import { SettingsView } from './components/SettingsView';
import { SplashScreen } from './components/SplashScreen';
import { ToastContainer, type ToastItem } from './components/Toast';
import { UserManagementView } from './components/UserManagementView';
import type { AuthUser } from './types/auth';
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
  changeOwnPassword,
  createServerRepairBill,
  createServerSalesInvoice,
  deleteServerRepairBill,
  deleteServerSalesInvoice,
  exportServerBackup,
  fetchAuthStatus,
  fetchShopBootstrap,
  logoutAccount,
  migrateLocalDataToServer,
  restoreServerBackup,
  saveServerSettings,
  setUnauthorizedHandler,
} from './utils/api';
import {
  DEFAULT_SETTINGS,
  exportBackupPayload,
  loadRepairBills,
  loadSalesInvoices,
  loadSettings,
} from './utils/storage';

const MIGRATION_FLAG_KEY = 'fsolution_migrated_to_server_v1';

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
  users: {
    title: 'User Management',
    subtitle: 'Create staff accounts, set passwords, and control feature permissions',
  },
  settings: {
    title: 'Shop Settings',
    subtitle: 'Configure shop profile, logo, GST rules, and data backup',
  },
};

function isStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

function getFirstAllowedSection(user: AuthUser): NavSection {
  const found = NAV_SECTIONS.find((item) => canAccessSection(user, item.id));
  return found ? found.id : 'dashboard';
}

export default function App() {
  const [showSplash, setShowSplash] = useState<boolean>(() => isStandaloneDisplay());
  const [booting, setBooting] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authScreen, setAuthScreen] = useState<AuthScreenMode>('login');
  const [prefillEmail, setPrefillEmail] = useState('');
  const [viewMode, setViewMode] = useState<'auth' | 'landing' | 'app'>('auth');

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [settings, setSettings] = useState<ShopSettings>(() => ({ ...DEFAULT_SETTINGS }));
  const [salesInvoices, setSalesInvoices] = useState<SalesInvoiceRecord[]>([]);
  const [repairBills, setRepairBills] = useState<RepairBillRecord[]>([]);
  const [activeReceipt, setActiveReceipt] = useState<ActiveReceipt | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [changePwOpen, setChangePwOpen] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [savingOwnPw, setSavingOwnPw] = useState(false);

  const settingsSaveTimerRef = useRef<number | null>(null);

  const handleSplashComplete = useCallback(() => {
    setShowSplash(false);
  }, []);

  const notify = useCallback((message: string, tone: 'success' | 'error' = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadWorkspaceForUser = useCallback(async (user: AuthUser) => {
    let data = await fetchShopBootstrap();

    // One-time migration of pre-auth browser localStorage records into shared backend DB
    if (user.role === 'ADMIN') {
      const alreadyMigrated = (() => {
        try {
          return localStorage.getItem(MIGRATION_FLAG_KEY) === '1';
        } catch {
          return true;
        }
      })();

      if (!alreadyMigrated) {
        const localSales = loadSalesInvoices();
        const localRepairs = loadRepairBills();
        const localSettings = loadSettings();
        const hasCustomSettings =
          Boolean(localSettings.ownerName) ||
          Boolean(localSettings.shopAddress) ||
          Boolean(localSettings.shopMobile) ||
          Boolean(localSettings.gstin) ||
          Boolean(localSettings.customLogoDataUrl);

        if (localSales.length > 0 || localRepairs.length > 0 || hasCustomSettings) {
          try {
            const payload = exportBackupPayload();
            data = await migrateLocalDataToServer(payload);
          } catch {
            // Do not block sign-in if migration fails
          }
        }
        try {
          localStorage.setItem(MIGRATION_FLAG_KEY, '1');
        } catch {
          // Ignore storage write errors
        }
      }
    }

    setSettings(data.settings);
    setSalesInvoices(data.salesInvoices);
    setRepairBills(data.repairBills);
    setActiveSection((prev) =>
      canAccessSection(user, prev) ? prev : getFirstAllowedSection(user)
    );
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAuthUser(null);
      setSalesInvoices([]);
      setRepairBills([]);
      setActiveReceipt(null);
      setAuthScreen('login');
      setViewMode('auth');
      notify('Session expired. Please log in again.', 'error');
    });
    return () => setUnauthorizedHandler(null);
  }, [notify]);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const status = await fetchAuthStatus();
        if (cancelled) return;
        setNeedsSetup(status.needsSetup);
        if (status.needsSetup) {
          setAuthUser(null);
          setAuthScreen('setup');
          setViewMode('auth');
        } else if (status.authenticated && status.user) {
          setAuthUser(status.user);
          await loadWorkspaceForUser(status.user);
          if (!cancelled) {
            setViewMode('app');
          }
        } else {
          setAuthUser(null);
          setAuthScreen('login');
          setViewMode('auth');
        }
      } catch {
        if (!cancelled) {
          setAuthScreen('login');
          setViewMode('auth');
        }
      } finally {
        if (!cancelled) {
          setBooting(false);
        }
      }
    }
    void init();
    return () => {
      cancelled = true;
      if (settingsSaveTimerRef.current) {
        window.clearTimeout(settingsSaveTimerRef.current);
      }
    };
  }, [loadWorkspaceForUser]);

  const handleAdminSetupComplete = (createdEmail: string) => {
    setNeedsSetup(false);
    setPrefillEmail(createdEmail);
    setAuthScreen('login');
    setViewMode('auth');
    notify('Admin account created. Please sign in.');
  };

  const handleLoginSuccess = async (user: AuthUser) => {
    setAuthUser(user);
    setNeedsSetup(false);
    setActiveReceipt(null);
    try {
      await loadWorkspaceForUser(user);
      setViewMode('app');
      notify(`Welcome back, ${user.fullName}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not load shop data', 'error');
    }
  };

  const handleLogout = async () => {
    if (settingsSaveTimerRef.current) {
      window.clearTimeout(settingsSaveTimerRef.current);
      settingsSaveTimerRef.current = null;
    }
    try {
      await logoutAccount();
    } catch {
      // Proceed to clear local session view
    }
    setAuthUser(null);
    setSalesInvoices([]);
    setRepairBills([]);
    setSettings({ ...DEFAULT_SETTINGS });
    setActiveReceipt(null);
    setAuthScreen('login');
    setViewMode('auth');
    notify('Signed out securely');
  };

  const handleEnterFromLanding = (targetSection: NavSection = 'dashboard') => {
    if (!authUser) {
      setAuthScreen(needsSetup ? 'setup' : 'login');
      setViewMode('auth');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const safeTarget = canAccessSection(authUser, targetSection)
      ? targetSection
      : getFirstAllowedSection(authUser);
    setActiveReceipt(null);
    setActiveSection(safeTarget);
    setViewMode('app');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSection = (section: NavSection) => {
    if (!authUser) return;
    if (!canAccessSection(authUser, section)) {
      notify('You do not have permission to open that section.', 'error');
      return;
    }
    setActiveReceipt(null);
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGenerateInvoice = async (draft: SalesInvoiceDraft) => {
    try {
      const res = await createServerSalesInvoice(draft);
      setSalesInvoices((prev) => [res.invoice, ...prev]);
      setActiveReceipt({ kind: 'sale', record: res.invoice, returnTo: 'new-invoice' });
      notify(`Invoice ${res.invoice.invoiceNumber} generated`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create invoice', 'error');
    }
  };

  const handleGenerateRepairBill = async (draft: RepairBillDraft) => {
    try {
      const res = await createServerRepairBill(draft);
      setRepairBills((prev) => [res.repair, ...prev]);
      setActiveReceipt({ kind: 'repair', record: res.repair, returnTo: 'new-repair' });
      notify(`Repairing bill ${res.repair.billNumber} generated`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create repairing bill', 'error');
    }
  };

  const handleOpenSale = (record: SalesInvoiceRecord, origin: NavSection) => {
    setActiveReceipt({ kind: 'sale', record, returnTo: origin });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenRepair = (record: RepairBillRecord, origin: NavSection) => {
    setActiveReceipt({ kind: 'repair', record, returnTo: origin });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteReceipt = async (kind: 'sale' | 'repair', id: string) => {
    try {
      if (kind === 'sale') {
        const res = await deleteServerSalesInvoice(id);
        setSalesInvoices(res.salesInvoices);
        notify('Invoice deleted');
      } else {
        const res = await deleteServerRepairBill(id);
        setRepairBills(res.repairBills);
        notify('Repairing bill deleted');
      }
      const target = activeReceipt?.returnTo || (authUser ? getFirstAllowedSection(authUser) : 'dashboard');
      setActiveReceipt(null);
      setActiveSection(target);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  const handleUpdateSettings = (next: ShopSettings) => {
    setSettings(next);
    if (settingsSaveTimerRef.current) {
      window.clearTimeout(settingsSaveTimerRef.current);
    }
    settingsSaveTimerRef.current = window.setTimeout(async () => {
      try {
        const res = await saveServerSettings(next);
        setSettings(res.settings);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not save settings', 'error');
      }
    }, 450);
  };

  const handleRestoreBackup = async (rawPayload: unknown) => {
    const restored = await restoreServerBackup(rawPayload);
    setSettings(restored.settings);
    setSalesInvoices(restored.salesInvoices);
    setRepairBills(restored.repairBills);
  };

  const handleChangeOwnPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw.length < 8) {
      notify('New password must be at least 8 characters.', 'error');
      return;
    }
    if (newPw !== confirmPw) {
      notify('Passwords do not match.', 'error');
      return;
    }
    setSavingOwnPw(true);
    try {
      await changeOwnPassword({
        currentPassword: currentPw,
        newPassword: newPw,
        confirmPassword: confirmPw,
      });
      setChangePwOpen(false);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      notify('Your password has been updated');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to update password', 'error');
    } finally {
      setSavingOwnPw(false);
    }
  };

  if (booting) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#050505] text-white">
        <SplashScreen visible={showSplash} onComplete={handleSplashComplete} />
        <div className="flex flex-col items-center gap-4">
          <img
            src="/logo-small.png"
            alt="F Solution"
            className="h-14 w-14 rounded-2xl border border-white/10 bg-black object-contain animate-pulse"
          />
          <p className="text-xs font-medium text-[#A1A1AA]">Verifying secure session...</p>
        </div>
      </div>
    );
  }

  // Public Website Overview (authenticated or unauthenticated preview — zero private data leaked when signed out)
  if (viewMode === 'landing') {
    return (
      <>
        <SplashScreen visible={showSplash} onComplete={handleSplashComplete} />
        <OfflineIndicator />
        <LandingPage
          settings={authUser ? settings : DEFAULT_SETTINGS}
          salesInvoices={authUser && (authUser.role === 'ADMIN' || authUser.permissions.viewInvoices) ? salesInvoices : []}
          repairBills={authUser && (authUser.role === 'ADMIN' || authUser.permissions.viewRepairs) ? repairBills : []}
          isAuthenticated={Boolean(authUser)}
          onGetStarted={handleEnterFromLanding}
        />
        <PWAInstallModal />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Unauthenticated / First-Time Admin Setup / Forgot Password Screens
  if (!authUser || viewMode === 'auth') {
    return (
      <>
        <SplashScreen visible={showSplash} onComplete={handleSplashComplete} />
        <OfflineIndicator />
        {needsSetup || authScreen === 'setup' ? (
          <CreateAdminView
            onSetupComplete={handleAdminSetupComplete}
            onViewWebsite={() => setViewMode('landing')}
          />
        ) : authScreen === 'forgot' ? (
          <ForgotPasswordView
            onBackToLogin={() => setAuthScreen('login')}
            onViewWebsite={() => setViewMode('landing')}
          />
        ) : (
          <LoginView
            initialEmail={prefillEmail}
            onLoginSuccess={(user) => void handleLoginSuccess(user)}
            onForgotPassword={() => setAuthScreen('forgot')}
            onViewWebsite={() => setViewMode('landing')}
          />
        )}
        <PWAInstallModal />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Protected Shop Workspace
  const isAdmin = authUser.role === 'ADMIN';
  const perms = authUser.permissions;
  const canCreateInvoice = isAdmin || perms.createInvoice;
  const canCreateRepair = isAdmin || perms.createRepair;
  const canViewInvoices = isAdmin || perms.viewInvoices;
  const canViewRepairs = isAdmin || perms.viewRepairs;
  const canExportPdfShare = isAdmin || perms.exportPdfShare;
  const canDeleteRecords = isAdmin || perms.deleteRecords;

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

  return (
    <div className="min-h-dvh bg-[#050505] text-white flex flex-col lg:flex-row">
      <SplashScreen visible={showSplash} onComplete={handleSplashComplete} />
      <OfflineIndicator />

      {/* Desktop Sidebar */}
      <SidebarNav
        activeSection={activeSection}
        hasActiveReceipt={Boolean(activeReceipt)}
        settings={settings}
        currentUser={authUser}
        onSelectSection={handleSelectSection}
        onBackToLanding={() => setViewMode('landing')}
        onOpenChangePassword={() => setChangePwOpen(true)}
        onLogout={() => void handleLogout()}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <MobileTopHeader
          activeSection={activeSection}
          hasActiveReceipt={Boolean(activeReceipt)}
          settings={settings}
          currentUser={authUser}
          onSelectSection={handleSelectSection}
          onBackToLanding={() => setViewMode('landing')}
          onOpenChangePassword={() => setChangePwOpen(true)}
          onLogout={() => void handleLogout()}
        />

        {/* Desktop Top Bar */}
        <header className="no-print hidden lg:flex items-center justify-between gap-6 border-b border-white/10 glass-surface sticky top-0 z-20 px-8 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold text-white">{currentMeta.title}</h2>
            <p className="truncate text-xs text-[#A1A1AA]">{currentMeta.subtitle}</p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {canCreateInvoice && (
              <button
                type="button"
                onClick={() => handleSelectSection('new-invoice')}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl brand-orange-gradient px-4 py-2 text-xs font-bold text-white transition hover:brightness-110 active:scale-[0.98] whitespace-nowrap"
              >
                <FilePlus2 className="h-4 w-4" />
                <span>New Invoice</span>
              </button>
            )}
            {canCreateRepair && (
              <button
                type="button"
                onClick={() => handleSelectSection('new-repair')}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#00BFFF]/40 bg-[#00BFFF]/10 px-4 py-2 text-xs font-bold text-[#00BFFF] transition hover:bg-[#00BFFF]/20 active:scale-[0.98] whitespace-nowrap"
              >
                <Wrench className="h-4 w-4" />
                <span>New Repair Bill</span>
              </button>
            )}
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
                  canExportPdfShare={canExportPdfShare}
                  canDelete={canDeleteRecords}
                  onBackToDashboard={() => handleSelectSection(getFirstAllowedSection(authUser))}
                  onBackToOrigin={() => {
                    const target = activeReceipt.returnTo;
                    setActiveReceipt(null);
                    setActiveSection(
                      canAccessSection(authUser, target)
                        ? target
                        : getFirstAllowedSection(authUser)
                    );
                  }}
                  onDelete={(kind, id) => void handleDeleteReceipt(kind, id)}
                  onNotify={notify}
                />
              ) : !canAccessSection(authUser, activeSection) ? (
                <div className="rounded-2xl border border-[#FF4D6D]/30 bg-[#101116] p-8 text-center">
                  <Lock className="mx-auto h-8 w-8 text-[#FF4D6D]" />
                  <h2 className="mt-3 text-lg font-bold text-white">Access Restricted</h2>
                  <p className="mt-1 text-sm text-[#A1A1AA]">
                    Your account does not have permission to view this section.
                  </p>
                </div>
              ) : activeSection === 'dashboard' ? (
                <DashboardView
                  salesInvoices={salesInvoices}
                  repairBills={repairBills}
                  canCreateInvoice={canCreateInvoice}
                  canCreateRepair={canCreateRepair}
                  canViewInvoices={canViewInvoices}
                  canViewRepairs={canViewRepairs}
                  onNavigate={handleSelectSection}
                  onOpenSale={(rec) => handleOpenSale(rec, 'dashboard')}
                  onOpenRepair={(rec) => handleOpenRepair(rec, 'dashboard')}
                />
              ) : activeSection === 'new-invoice' ? (
                <NewInvoiceForm
                  settings={settings}
                  onGenerateInvoice={(draft) => void handleGenerateInvoice(draft)}
                />
              ) : activeSection === 'new-repair' ? (
                <NewRepairForm
                  settings={settings}
                  onGenerateRepairBill={(draft) => void handleGenerateRepairBill(draft)}
                />
              ) : activeSection === 'invoice-history' ? (
                <HistoryView
                  mode="sale"
                  salesInvoices={salesInvoices}
                  canCreate={canCreateInvoice}
                  canExportPdfShare={canExportPdfShare}
                  onOpenSale={(rec) => handleOpenSale(rec, 'invoice-history')}
                  onCreateNew={() => handleSelectSection('new-invoice')}
                  onNotify={notify}
                />
              ) : activeSection === 'repair-history' ? (
                <HistoryView
                  mode="repair"
                  repairBills={repairBills}
                  canCreate={canCreateRepair}
                  canExportPdfShare={canExportPdfShare}
                  onOpenRepair={(rec) => handleOpenRepair(rec, 'repair-history')}
                  onCreateNew={() => handleSelectSection('new-repair')}
                  onNotify={notify}
                />
              ) : activeSection === 'users' && isAdmin ? (
                <UserManagementView currentUser={authUser} onNotify={notify} />
              ) : activeSection === 'settings' && isAdmin ? (
                <SettingsView
                  settings={settings}
                  onUpdateSettings={handleUpdateSettings}
                  onExportBackup={exportServerBackup}
                  onRestoreBackup={handleRestoreBackup}
                  onNotify={notify}
                />
              ) : null}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Quick Bar */}
      <MobileBottomBar
        activeSection={activeSection}
        hasActiveReceipt={Boolean(activeReceipt)}
        currentUser={authUser}
        onSelectSection={handleSelectSection}
      />

      {/* Change Own Password Modal */}
      {changePwOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setChangePwOpen(false)}
        >
          <form
            onSubmit={handleChangeOwnPasswordSubmit}
            className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#101116] p-6 text-white shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Change My Password</h3>
              <button
                type="button"
                onClick={() => setChangePwOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label htmlFor="own-current-pw" className="block text-xs font-semibold text-neutral-300 mb-1.5">
                Current Password
              </label>
              <input
                id="own-current-pw"
                type="password"
                required
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#050505] px-4 py-2 text-sm text-white focus:border-[#00BFFF] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="own-new-pw" className="block text-xs font-semibold text-neutral-300 mb-1.5">
                New Password (min 8 chars)
              </label>
              <input
                id="own-new-pw"
                type="password"
                required
                minLength={8}
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#050505] px-4 py-2 text-sm text-white focus:border-[#00BFFF] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="own-confirm-pw" className="block text-xs font-semibold text-neutral-300 mb-1.5">
                Confirm New Password
              </label>
              <input
                id="own-confirm-pw"
                type="password"
                required
                minLength={8}
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#050505] px-4 py-2 text-sm text-white focus:border-[#00BFFF] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setChangePwOpen(false)}
                className="min-h-[42px] rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingOwnPw}
                className="min-h-[42px] rounded-xl brand-orange-gradient px-5 py-2 text-xs font-bold text-white"
              >
                {savingOwnPw ? 'Saving...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PWA Install Guide Modal */}
      <PWAInstallModal />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
