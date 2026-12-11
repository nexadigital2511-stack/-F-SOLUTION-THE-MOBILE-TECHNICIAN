import {
  ArrowRight,
  BarChart3,
  Clock,
  Download,
  FileText,
  IndianRupee,
  Package,
  ReceiptText,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';
import { motion } from 'motion/react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { NavSection, RepairBillRecord, SalesInvoiceRecord, ShopSettings } from '../types/billing';
import { formatINR } from '../utils/format';

interface LandingPageProps {
  settings: ShopSettings;
  salesInvoices: SalesInvoiceRecord[];
  repairBills: RepairBillRecord[];
  isAuthenticated?: boolean;
  onGetStarted: (targetSection?: NavSection) => void;
}

const FEATURES = [
  {
    title: 'Sales & Invoices',
    description: 'Create GST-ready mobile bills with IMEI tracking and instant A4 PDF export.',
    icon: ReceiptText,
    accent: 'orange' as const,
  },
  {
    title: 'Mobile Repairing',
    description: 'Log device complaints, parts replaced, labour charges, and advance balances.',
    icon: Wrench,
    accent: 'blue' as const,
  },
  {
    title: 'Inventory Management',
    description: 'Track phone models, serial numbers, warranty periods, and spare parts.',
    icon: Package,
    accent: 'orange' as const,
  },
  {
    title: 'Customer Management',
    description: 'Keep searchable customer billing history and mobile numbers in one place.',
    icon: Users,
    accent: 'blue' as const,
  },
  {
    title: 'Business Reports',
    description: 'Monitor daily revenue, pending payments, and payment mode breakdowns.',
    icon: BarChart3,
    accent: 'orange' as const,
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Add Customer Details',
    description: 'Enter customer name, mobile number, and phone model or repair issue.',
  },
  {
    step: '02',
    title: 'Create Invoice or Repairing Bill',
    description: 'Calculate totals, discounts, GST, and advance payments automatically.',
  },
  {
    step: '03',
    title: 'Download PDF or Share on WhatsApp',
    description: 'Export an A4 Bill of Supply PDF, print it, or send directly on WhatsApp.',
  },
];

export function LandingPage({
  settings,
  salesInvoices,
  repairBills,
  isAuthenticated = false,
  onGetStarted,
}: LandingPageProps) {
  const { isInstalled, install } = usePWAInstall();
  const logoSrc = settings.customLogoDataUrl || '/logo-small.png';

  const totalSales = salesInvoices.reduce((acc, inv) => acc + inv.totalAmount, 0);
  const totalRepairJobs = repairBills.length;
  const totalRepairRevenue = repairBills.reduce((acc, b) => acc + b.totalAmount, 0);
  const pendingPayments =
    salesInvoices.reduce((acc, inv) => acc + inv.balanceDue, 0) +
    repairBills.reduce((acc, b) => acc + b.remainingBalance, 0);
  const totalRevenue = totalSales + totalRepairRevenue;

  const recentSales = salesInvoices.slice(0, 3);
  const recentRepairs = repairBills.slice(0, 3);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-dvh bg-[#050505] text-white overflow-x-hidden">
      {/* Top Bar (3-zone contract) */}
      <header className="sticky top-0 z-30 border-b border-white/10 glass-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <img
              src={logoSrc}
              alt={settings.shopName || 'F Solution'}
              className="h-9 w-9 rounded-lg border border-white/10 bg-black object-contain shrink-0"
            />
            <span className="brand-gradient-text text-lg font-extrabold tracking-tight">
              F Solution
            </span>
          </a>

          <nav aria-label="Landing navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A1A1AA]">
            <button
              type="button"
              onClick={() => scrollToSection('overview')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Contact
            </button>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {!isInstalled && (
              <button
                type="button"
                onClick={() => void install()}
                className="inline-flex min-h-[40px] sm:min-h-[44px] items-center justify-center gap-1.5 sm:gap-2 rounded-xl border border-[#00BFFF]/40 bg-[#101116] px-3 py-2 sm:px-4 sm:py-2.5 text-xs sm:text-sm font-semibold text-[#00BFFF] transition hover:border-[#00BFFF] hover:bg-[#00BFFF]/15 active:scale-[0.98] whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span>Download App</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onGetStarted('dashboard')}
              className="inline-flex min-h-[40px] sm:min-h-[44px] items-center justify-center gap-2 rounded-xl brand-orange-gradient px-3.5 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-bold text-white shadow-lg shadow-[#FF8C00]/20 transition hover:brightness-110 active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <span>{isAuthenticated ? 'Dashboard' : 'Login'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* 1. HERO SECTION */}
      <section id="top" className="relative pt-14 pb-16 sm:pt-20 sm:pb-24">
        {/* Subtle orange lighting on left and blue lighting on right */}
        <div className="ambient-glow pointer-events-none absolute top-10 -left-32 h-[420px] w-[420px] rounded-full bg-[#FF8C00]/18 blur-[120px]" />
        <div className="ambient-glow pointer-events-none absolute top-24 -right-32 h-[420px] w-[420px] rounded-full bg-[#00BFFF]/18 blur-[120px]" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto max-w-3xl text-center"
          >
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-[1.1] text-balance">
              Manage Your Mobile Shop.
              <span className="mt-1.5 block brand-gradient-text">
                All in One Place.
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[#A1A1AA] sm:text-lg">
              Manage sales, create professional invoices, track mobile repairs and organize your business with one simple platform.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={() => onGetStarted('dashboard')}
                className="inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl brand-orange-gradient px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#FF8C00]/25 transition hover:brightness-110 active:scale-[0.98] whitespace-nowrap"
              >
                <span>{isAuthenticated ? 'Open Dashboard' : 'Get Started'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              {!isInstalled && (
                <button
                  type="button"
                  onClick={() => void install()}
                  className="inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-[#00BFFF]/45 bg-[#101116] px-7 py-3.5 text-sm font-bold text-[#00BFFF] shadow-lg shadow-[#00BFFF]/10 transition hover:border-[#00BFFF] hover:bg-[#00BFFF]/15 active:scale-[0.98] whitespace-nowrap"
                >
                  <Download className="h-4 w-4 shrink-0" />
                  <span>Download App</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#101116] px-7 py-3.5 text-sm font-semibold text-white transition hover:border-white/35 active:scale-[0.98] whitespace-nowrap"
              >
                <span>Explore Features</span>
              </button>
            </div>
          </motion.div>

          {/* 2. DASHBOARD OVERVIEW PREVIEW */}
          <motion.div
            id="overview"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="relative mt-14 sm:mt-16"
          >
            {/* Left orange & right blue ambient rim around dashboard frame */}
            <div className="pointer-events-none absolute -inset-1 rounded-[28px] bg-gradient-to-r from-[#FF8C00]/25 via-white/5 to-[#00BFFF]/25 blur-sm" />

            <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#0A0B0F] shadow-2xl">
              {/* App Frame Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#101116] px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <img
                    src={logoSrc}
                    alt="F Solution"
                    className="h-7 w-7 rounded-md bg-black object-contain"
                  />
                  <span className="text-sm font-bold text-white">
                    {settings.shopName || 'F Solution'} Workspace
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onGetStarted('new-invoice')}
                    className="min-h-[36px] rounded-lg brand-orange-gradient px-3.5 py-1.5 text-xs font-bold text-white transition hover:brightness-110 whitespace-nowrap"
                  >
                    + New Invoice
                  </button>
                  <button
                    type="button"
                    onClick={() => onGetStarted('new-repair')}
                    className="min-h-[36px] rounded-lg border border-[#00BFFF]/40 bg-[#00BFFF]/10 px-3.5 py-1.5 text-xs font-bold text-[#00BFFF] transition hover:bg-[#00BFFF]/20 whitespace-nowrap"
                  >
                    + Repair Bill
                  </button>
                </div>
              </div>

              {/* 4 Core Dashboard Statistics */}
              <div className="p-5 sm:p-7 space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <OverviewStatCard
                    label="Total Sales"
                    value={formatINR(totalSales)}
                    icon={IndianRupee}
                    accent="orange"
                  />
                  <OverviewStatCard
                    label="Repairing Jobs"
                    value={String(totalRepairJobs)}
                    icon={Wrench}
                    accent="blue"
                  />
                  <OverviewStatCard
                    label="Pending Payments"
                    value={formatINR(pendingPayments)}
                    icon={Clock}
                    accent="pink"
                  />
                  <OverviewStatCard
                    label="Total Revenue"
                    value={formatINR(totalRevenue)}
                    icon={TrendingUp}
                    accent="blue"
                  />
                </div>

                {/* Recent Invoices & Recent Repairing Jobs underneath */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <div className="rounded-2xl border border-white/10 bg-[#101116] p-5">
                    <div className="flex items-center justify-between gap-4 mb-4">
                      <h3 className="text-sm font-bold text-white">Recent Invoices</h3>
                      <button
                        type="button"
                        onClick={() => onGetStarted('invoice-history')}
                        className="text-xs font-semibold text-[#FF8C00] hover:underline whitespace-nowrap"
                      >
                        Open History
                      </button>
                    </div>

                    {recentSales.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-white/10 bg-[#050505] p-5 text-center">
                        <p className="text-xs text-[#A1A1AA]">
                          {isAuthenticated
                            ? 'No invoices created yet. Create your first sales bill.'
                            : 'Sign in with an authorized shop account to view sales invoices.'}
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-white/10">
                        {recentSales.map((inv) => (
                          <div
                            key={inv.id}
                            className="flex items-center justify-between gap-3 py-2.5 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-white">{inv.customerName}</p>
                              <p className="truncate text-[#A1A1AA]">
                                {inv.productName} · {inv.invoiceNumber}
                              </p>
                            </div>
                            <span className="font-bold tabular-nums text-white shrink-0">
                              {formatINR(inv.totalAmount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-[#101116] p-5">
                    <div className="flex items-center justify-between gap-4 mb-4">
                      <h3 className="text-sm font-bold text-white">Recent Repairing Jobs</h3>
                      <button
                        type="button"
                        onClick={() => onGetStarted('repair-history')}
                        className="text-xs font-semibold text-[#00BFFF] hover:underline whitespace-nowrap"
                      >
                        Open History
                      </button>
                    </div>

                    {recentRepairs.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-white/10 bg-[#050505] p-5 text-center">
                        <p className="text-xs text-[#A1A1AA]">
                          {isAuthenticated
                            ? 'No repairing jobs logged yet. Start tracking device repairs in seconds.'
                            : 'Sign in with an authorized shop account to view repairing jobs.'}
                        </p>
                      </div>
                    ) : (
                      <div className="divide-y divide-white/10">
                        {recentRepairs.map((bill) => (
                          <div
                            key={bill.id}
                            className="flex items-center justify-between gap-3 py-2.5 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-white">{bill.customerName}</p>
                              <p className="truncate text-[#A1A1AA]">
                                {bill.mobileBrand} {bill.mobileModel} · {bill.billNumber}
                              </p>
                            </div>
                            <span className="font-bold tabular-nums text-white shrink-0">
                              {formatINR(bill.totalAmount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 3. MAIN FEATURES (5 Features Only) */}
      <section id="features" className="py-16 sm:py-24 border-t border-white/5">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl text-balance">
              Everything Your Shop Needs
            </h2>
            <p className="mt-3 text-sm text-[#A1A1AA] sm:text-base">
              Five focused tools built specifically for mobile sales and repair technicians.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              const colSpan = idx < 2 ? 'lg:col-span-3' : 'lg:col-span-2';
              const iconTone =
                feat.accent === 'blue'
                  ? 'text-[#00BFFF] border-[#00BFFF]/25 bg-[#00BFFF]/10'
                  : 'text-[#FF8C00] border-[#FF8C00]/25 bg-[#FF8C00]/10';

              return (
                <div
                  key={feat.title}
                  className={`${colSpan} group rounded-2xl border border-white/10 bg-[#101116] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-white/25`}
                >
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${iconTone}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-white">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
                    {feat.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. HOW IT WORKS (3-Step Horizontal Workflow) */}
      <section id="how-it-works" className="py-16 sm:py-24 border-t border-white/5">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl text-balance">
              How It Works
            </h2>
            <p className="mt-3 text-sm text-[#A1A1AA] sm:text-base">
              Go from customer walk-in to printed or shared invoice in three simple steps.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#101116] p-6 transition-colors hover:border-white/25"
              >
                <span className="brand-gradient-text font-mono text-2xl font-extrabold">
                  {item.step}
                </span>
                <h3 className="mt-3 text-lg font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. FINAL CALL TO ACTION */}
      <section className="py-16 sm:py-24 border-t border-white/5">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#101116] px-6 py-12 text-center sm:px-12 sm:py-16">
            <div className="ambient-glow pointer-events-none absolute -top-24 -left-20 h-64 w-64 rounded-full bg-[#FF8C00]/20 blur-3xl" />
            <div className="ambient-glow pointer-events-none absolute -bottom-24 -right-20 h-64 w-64 rounded-full bg-[#00BFFF]/20 blur-3xl" />

            <div className="relative mx-auto max-w-2xl">
              <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl text-balance">
                Manage Your Mobile Shop Smarter.
              </h2>
              <p className="mt-3 text-base text-[#A1A1AA]">
                Everything you need to manage sales, repairs and customers in one place.
              </p>
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={() => onGetStarted('dashboard')}
                  className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-xl brand-orange-gradient px-8 py-3.5 text-base font-bold text-white shadow-lg shadow-[#FF8C00]/25 transition hover:brightness-110 active:scale-[0.98]"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. FOOTER */}
      <footer id="contact" className="border-t border-white/10 bg-[#050505] py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3.5">
              <img
                src={logoSrc}
                alt="F Solution"
                className="h-10 w-10 rounded-xl border border-white/10 bg-black object-contain shrink-0"
              />
              <div>
                <p className="text-sm font-bold text-white">
                  F Solution – The Mobile Technician
                </p>
                <p className="text-xs text-[#A1A1AA]">
                  {settings.shopMobile
                    ? `Contact: ${settings.shopMobile}`
                    : 'Sales Billing & Mobile Repair Management'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 sm:gap-6 text-sm text-[#A1A1AA]">
              <button
                type="button"
                onClick={() => onGetStarted('dashboard')}
                className="hover:text-white transition-colors"
              >
                Dashboard
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="hover:text-white transition-colors"
              >
                Features
              </button>
              <button
                type="button"
                onClick={() => onGetStarted('settings')}
                className="hover:text-white transition-colors"
              >
                Contact
              </button>
              {!isInstalled && (
                <button
                  type="button"
                  onClick={() => void install()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#00BFFF]/40 bg-[#101116] px-3.5 py-1.5 text-xs font-bold text-[#00BFFF] transition hover:border-[#00BFFF] hover:bg-[#00BFFF]/15 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" />
                  <span>Download App</span>
                </button>
              )}
            </div>
          </div>

          <div className="mt-8 border-t border-white/10 pt-6 flex flex-col gap-2 text-xs text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} F Solution – The Mobile Technician. All rights reserved.</p>
            <p className="inline-flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5" />
              <span>Local offline billing &amp; A4 PDF invoicing</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function OverviewStatCard({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  icon: typeof IndianRupee;
  accent: 'orange' | 'blue' | 'pink';
}) {
  const iconTone =
    accent === 'blue'
      ? 'text-[#00BFFF] bg-[#00BFFF]/10 border-[#00BFFF]/25'
      : accent === 'pink'
        ? 'text-[#FF4D6D] bg-[#FF4D6D]/10 border-[#FF4D6D]/25'
        : 'text-[#FF8C00] bg-[#FF8C00]/10 border-[#FF8C00]/25';

  return (
    <div className="rounded-2xl border border-white/10 bg-[#101116] p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#A1A1AA]">{label}</p>
          <p className="mt-2 text-2xl font-extrabold tabular-nums tracking-tight text-white">
            {value}
          </p>
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${iconTone}`}>
          <Icon className="h-4.5 w-4.5" />
        </div>
      </div>
    </div>
  );
}
