import {
  ArrowLeft,
  ClipboardList,
  FilePlus2,
  History,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import type { AuthUser } from '../types/auth';
import type { NavSection, ShopSettings } from '../types/billing';
import { PWAInstallButton } from './PWAInstallButton';

interface NavigationProps {
  activeSection: NavSection;
  hasActiveReceipt: boolean;
  settings: ShopSettings;
  currentUser: AuthUser;
  onSelectSection: (section: NavSection) => void;
  onBackToLanding?: () => void;
  onOpenChangePassword: () => void;
  onLogout: () => void;
}

export const NAV_SECTIONS: {
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Dashboard', icon: LayoutDashboard },
  { id: 'new-invoice', label: 'New Invoice', shortLabel: 'Invoice', icon: FilePlus2 },
  { id: 'new-repair', label: 'New Repairing Bill', shortLabel: 'Repair', icon: Wrench },
  { id: 'invoice-history', label: 'Invoice History', shortLabel: 'Invoices', icon: History },
  { id: 'repair-history', label: 'Repairing History', shortLabel: 'Repairs', icon: ClipboardList },
  { id: 'users', label: 'User Management', shortLabel: 'Users', icon: ShieldCheck },
  { id: 'settings', label: 'Shop Settings', shortLabel: 'Settings', icon: Settings },
];

export function canAccessSection(user: AuthUser, section: NavSection): boolean {
  if (user.role === 'ADMIN') return true;
  switch (section) {
    case 'dashboard':
      return user.permissions.viewDashboard;
    case 'new-invoice':
      return user.permissions.createInvoice;
    case 'new-repair':
      return user.permissions.createRepair;
    case 'invoice-history':
      return user.permissions.viewInvoices;
    case 'repair-history':
      return user.permissions.viewRepairs;
    case 'users':
    case 'settings':
      return false;
    default:
      return false;
  }
}

export function SidebarNav({
  activeSection,
  hasActiveReceipt,
  settings,
  currentUser,
  onSelectSection,
  onBackToLanding,
  onOpenChangePassword,
  onLogout,
}: NavigationProps) {
  const logoSrc = settings.customLogoDataUrl || '/logo-small.png';
  const visibleSections = NAV_SECTIONS.filter((item) => canAccessSection(currentUser, item.id));
  const defaultSection = visibleSections[0]?.id ?? 'dashboard';

  return (
    <aside className="no-print hidden lg:flex lg:w-68 lg:shrink-0 lg:flex-col lg:border-r lg:border-white/10 lg:bg-[#0A0B0F] lg:min-h-dvh lg:sticky lg:top-0 lg:h-dvh">
      {/* Brand Lockup */}
      <div className="border-b border-white/10 px-5 py-5">
        <button
          type="button"
          onClick={() => onSelectSection(defaultSection)}
          className="flex items-center gap-3.5 text-left w-full group"
        >
          <img
            src={logoSrc}
            alt={settings.shopName || 'F Solution'}
            className="h-11 w-11 rounded-xl border border-white/10 bg-black object-contain shrink-0 transition-transform group-hover:scale-105"
          />
          <div className="min-w-0">
            <p className="brand-gradient-text truncate text-lg font-extrabold tracking-tight">
              {settings.shopName || 'F Solution'}
            </p>
            <p className="truncate text-xs font-medium text-[#A1A1AA]">
              {settings.shopTagline || 'The Mobile Technician'}
            </p>
          </div>
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Main navigation" className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4">
        {visibleSections.map((item) => {
          const Icon = item.icon;
          const isActive = !hasActiveReceipt && activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all whitespace-nowrap ${
                isActive
                  ? 'border border-[#FF8C00]/35 bg-[#171923] text-white shadow-[0_0_24px_-8px_rgba(255,140,0,0.45)]'
                  : 'border border-transparent text-[#A1A1AA] hover:bg-white/[0.04] hover:text-white'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  isActive ? 'text-[#FF8C00]' : 'text-neutral-400'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom User Card, Install & Logout */}
      <div className="border-t border-white/10 p-4 space-y-2.5">
        <div className="rounded-xl border border-white/10 bg-[#101116] px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-xs font-bold text-white">{currentUser.fullName}</p>
            <span
              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                currentUser.role === 'ADMIN'
                  ? 'bg-[#FF8C00]/15 text-[#FF8C00]'
                  : 'bg-[#00BFFF]/15 text-[#00BFFF]'
              }`}
            >
              {currentUser.role}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-[#A1A1AA]">{currentUser.email}</p>
        </div>

        <PWAInstallButton variant="compact" />

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenChangePassword}
            title="Change my password"
            className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#101116] px-2.5 py-2 text-xs font-semibold text-[#A1A1AA] transition hover:border-white/25 hover:text-white"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Password</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#FF4D6D]/30 bg-[#FF4D6D]/10 px-2.5 py-2 text-xs font-semibold text-[#FF99AB] transition hover:bg-[#FF4D6D]/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Logout</span>
          </button>
        </div>

        {onBackToLanding && (
          <button
            type="button"
            onClick={onBackToLanding}
            className="flex min-h-[38px] w-full items-center gap-2 rounded-xl border border-white/10 bg-[#101116] px-3 py-2 text-xs font-semibold text-[#A1A1AA] transition hover:border-white/25 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Website Overview</span>
          </button>
        )}
      </div>
    </aside>
  );
}

export function MobileTopHeader({
  settings,
  activeSection,
  hasActiveReceipt,
  currentUser,
  onSelectSection,
  onBackToLanding,
  onOpenChangePassword,
  onLogout,
}: NavigationProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const logoSrc = settings.customLogoDataUrl || '/logo-small.png';
  const visibleSections = NAV_SECTIONS.filter((item) => canAccessSection(currentUser, item.id));
  const defaultSection = visibleSections[0]?.id ?? 'dashboard';

  const handleNav = (section: NavSection) => {
    setDrawerOpen(false);
    onSelectSection(section);
  };

  return (
    <>
      <header className="no-print border-b border-white/10 bg-[#0A0B0F] lg:hidden">
        <div className="flex h-14 items-center justify-between gap-3 px-4">
          <button
            type="button"
            onClick={() => handleNav(defaultSection)}
            className="flex items-center gap-2.5 min-w-0 text-left"
          >
            <img
              src={logoSrc}
              alt={settings.shopName || 'F Solution'}
              className="h-9 w-9 rounded-lg border border-white/10 bg-black object-contain shrink-0"
            />
            <div className="min-w-0">
              <span className="brand-gradient-text block truncate text-base font-extrabold tracking-tight leading-tight">
                {settings.shopName || 'F Solution'}
              </span>
              <span className="block truncate text-[10px] font-medium text-[#A1A1AA] leading-tight">
                {settings.shopTagline || 'The Mobile Technician'}
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-[#101116] text-white transition hover:border-white/30"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {drawerOpen && (
          <div className="no-print fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="fixed top-0 right-0 bottom-0 w-72 max-w-[85vw] border-l border-white/10 bg-[#0A0B0F] p-4 flex flex-col"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={logoSrc}
                    alt={settings.shopName || 'F Solution'}
                    className="h-9 w-9 rounded-lg object-contain shrink-0"
                  />
                  <span className="brand-gradient-text truncate text-base font-extrabold">
                    {settings.shopName || 'F Solution'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-neutral-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 rounded-xl border border-white/10 bg-[#101116] px-3.5 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-bold text-white">{currentUser.fullName}</span>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                      currentUser.role === 'ADMIN'
                        ? 'bg-[#FF8C00]/15 text-[#FF8C00]'
                        : 'bg-[#00BFFF]/15 text-[#00BFFF]'
                    }`}
                  >
                    {currentUser.role}
                  </span>
                </div>
                <span className="block truncate text-[11px] text-[#A1A1AA]">{currentUser.email}</span>
              </div>

              <nav aria-label="Mobile menu" className="mt-3 flex-1 space-y-1.5 overflow-y-auto">
                {visibleSections.map((item) => {
                  const Icon = item.icon;
                  const isActive = !hasActiveReceipt && activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNav(item.id)}
                      className={`flex min-h-[46px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                        isActive
                          ? 'border border-[#FF8C00]/35 bg-[#171923] text-white'
                          : 'text-[#A1A1AA] hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#FF8C00]' : ''}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="border-t border-white/10 pt-3 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onOpenChangePassword();
                  }}
                  className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-white/10 bg-[#101116] px-3.5 py-2 text-xs font-semibold text-[#A1A1AA] hover:text-white"
                >
                  <KeyRound className="h-4 w-4" />
                  <span>Change Password</span>
                </button>
                {onBackToLanding && (
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      onBackToLanding();
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-white/10 bg-[#101116] px-3.5 py-2 text-xs font-semibold text-[#A1A1AA] hover:text-white"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Website Overview</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    onLogout();
                  }}
                  className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border border-[#FF4D6D]/30 bg-[#FF4D6D]/10 px-3.5 py-2 text-xs font-bold text-[#FF99AB]"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

export function MobileBottomBar({
  activeSection,
  hasActiveReceipt,
  currentUser,
  onSelectSection,
}: {
  activeSection: NavSection;
  hasActiveReceipt: boolean;
  currentUser: AuthUser;
  onSelectSection: (section: NavSection) => void;
}) {
  const candidateItems: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
    { id: 'new-invoice', label: 'Invoice', icon: FilePlus2 },
    { id: 'new-repair', label: 'Repair', icon: Wrench },
    { id: 'invoice-history', label: 'History', icon: History },
    { id: 'users', label: 'Users', icon: ShieldCheck },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];
  const quickItems = candidateItems
    .filter((item) => canAccessSection(currentUser, item.id))
    .slice(0, 5);

  if (quickItems.length === 0) return null;

  return (
    <nav
      aria-label="Quick mobile navigation"
      className="no-print fixed bottom-0 left-0 right-0 z-30 border-t border-white/10 bg-[#0A0B0F]/95 backdrop-blur-md pb-safe lg:hidden"
    >
      <div
        className="grid h-15 items-center px-1"
        style={{ gridTemplateColumns: `repeat(${quickItems.length}, minmax(0, 1fr))` }}
      >
        {quickItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            !hasActiveReceipt &&
            (activeSection === item.id ||
              (item.id === 'invoice-history' && activeSection === 'repair-history'));
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 transition-colors ${
                isActive ? 'text-[#FF8C00]' : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              <Icon className="h-4.5 w-4.5" strokeWidth={isActive ? 2.25 : 1.8} />
              <span className="text-[10px] font-semibold leading-none whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
