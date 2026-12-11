import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Download,
  FilePlus2,
  History,
  IndianRupee,
  LayoutDashboard,
  MessageCircle,
  Package,
  Printer,
  Settings,
  Smartphone,
  UserCheck,
  Wrench,
} from 'lucide-react';
import type { RepairBillRecord, SalesInvoiceRecord, ShopSettings } from '../types/billing';
import { formatINR } from '../utils/format';

interface MockupDataProps {
  settings: ShopSettings;
  salesInvoices: SalesInvoiceRecord[];
  repairBills: RepairBillRecord[];
  isAuthenticated: boolean;
}

const PREVIEW_BARS = [
  { label: 'Mon', salesH: 48, repairH: 22 },
  { label: 'Tue', salesH: 64, repairH: 28 },
  { label: 'Wed', salesH: 40, repairH: 34 },
  { label: 'Thu', salesH: 78, repairH: 24 },
  { label: 'Fri', salesH: 56, repairH: 38 },
  { label: 'Sat', salesH: 92, repairH: 30 },
  { label: 'Sun', salesH: 70, repairH: 20 },
];

export function HeroDeviceShowcase({
  settings,
  salesInvoices,
  repairBills,
  isAuthenticated,
}: MockupDataProps) {
  const logoSrc = settings.customLogoDataUrl || '/logo-small.png';
  const shopName = settings.shopName || 'F Solution';

  const hasLiveData = isAuthenticated && (salesInvoices.length > 0 || repairBills.length > 0);
  const totalSales = hasLiveData
    ? formatINR(salesInvoices.reduce((s, r) => s + r.totalAmount, 0))
    : '₹1,84,500';
  const totalJobs = hasLiveData ? String(repairBills.length) : '24';
  const pendingAmt = hasLiveData
    ? formatINR(
        salesInvoices.reduce((s, r) => s + r.balanceDue, 0) +
          repairBills.reduce((s, r) => s + r.remainingBalance, 0)
      )
    : '₹8,400';
  const totalRevenue = hasLiveData
    ? formatINR(
        salesInvoices.reduce((s, r) => s + r.totalAmount, 0) +
          repairBills.reduce((s, r) => s + r.totalAmount, 0)
      )
    : '₹2,16,900';

  const recentSaleItems =
    hasLiveData && salesInvoices.length > 0
      ? salesInvoices.slice(0, 3).map((inv) => ({
          title: inv.customerName,
          sub: `${inv.productName} · ${inv.invoiceNumber}`,
          amount: formatINR(inv.totalAmount),
        }))
      : [
          {
            title: 'Aarav Patel',
            sub: 'Samsung Galaxy S24 · INV/26/1042',
            amount: '₹74,999',
          },
          {
            title: 'Imran Khan',
            sub: 'iPhone 15 128GB · INV/26/1041',
            amount: '₹69,500',
          },
          {
            title: 'Sneha Verma',
            sub: 'OnePlus 12R · INV/26/1040',
            amount: '₹39,999',
          },
        ];

  return (
    <div className="relative mx-auto mt-14 max-w-6xl pb-6 lg:pb-10">
      {/* Left orange and right blue ambient rim lighting */}
      <div className="pointer-events-none absolute -top-10 -left-10 h-72 w-72 rounded-full bg-[#FF8C00]/22 blur-[110px]" />
      <div className="pointer-events-none absolute -bottom-8 -right-10 h-72 w-72 rounded-full bg-[#00BFFF]/22 blur-[110px]" />

      <div className="relative flex flex-col items-center lg:block">
        {/* Realistic Laptop Frame */}
        <div className="relative w-full lg:w-[88%] rounded-t-[26px] border border-white/20 bg-[#0E1016] p-2.5 sm:p-3.5 shadow-[0_30px_100px_rgba(0,0,0,0.85)]">
          {/* Laptop Camera Dot */}
          <div className="mx-auto mb-2 flex h-2 w-2 items-center justify-center rounded-full bg-white/15">
            <div className="h-1 w-1 rounded-full bg-[#00BFFF]/60" />
          </div>

          {/* Screen Viewport (Actual F Solution Workspace) */}
          <div className="overflow-hidden rounded-[16px] border border-white/10 bg-[#050505]">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Mini Sidebar matching SidebarNav.tsx */}
              <div className="hidden lg:flex lg:col-span-3 flex-col justify-between border-r border-white/10 bg-[#0B0C10] p-4">
                <div>
                  <div className="flex items-center gap-2.5 pb-4 border-b border-white/10">
                    <img
                      src={logoSrc}
                      alt={shopName}
                      className="h-8 w-8 rounded-lg border border-white/10 bg-black object-contain shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-white">{shopName}</p>
                      <p className="truncate text-[10px] text-[#A1A1AA]">The Mobile Technician</p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-1 text-left">
                    {[
                      { label: 'Dashboard', icon: LayoutDashboard, active: true },
                      { label: 'New Sales Invoice', icon: FilePlus2, active: false },
                      { label: 'New Repairing Bill', icon: Wrench, active: false },
                      { label: 'Invoice History', icon: History, active: false },
                      { label: 'Repairing History', icon: ClipboardList, active: false },
                      { label: 'Shop Settings', icon: Settings, active: false },
                    ].map((nav) => {
                      const Icon = nav.icon;
                      return (
                        <div
                          key={nav.label}
                          className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11px] font-semibold ${
                            nav.active
                              ? 'bg-[#FF8C00]/15 text-white border border-[#FF8C00]/30'
                              : 'text-[#A1A1AA]'
                          }`}
                        >
                          <Icon
                            className={`h-3.5 w-3.5 shrink-0 ${
                              nav.active ? 'text-[#FF8C00]' : 'text-neutral-500'
                            }`}
                          />
                          <span className="truncate">{nav.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-lg border border-white/10 bg-[#101116] p-2.5 text-left">
                  <p className="text-[10px] font-bold text-white truncate">{shopName} Admin</p>
                  <p className="text-[10px] text-[#00BFFF] truncate">Authenticated Session</p>
                </div>
              </div>

              {/* Main Workspace Content matching DashboardView.tsx */}
              <div className="lg:col-span-9 p-4 sm:p-5 space-y-4">
                {/* Workspace Top Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
                  <div className="text-left">
                    <p className="text-sm font-bold text-white">Billing &amp; Repair Command Center</p>
                    <p className="text-[11px] text-[#A1A1AA]">
                      GST-ready invoices, repairing bills, and payment tracking
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg brand-orange-gradient px-3 py-1.5 text-[11px] font-bold text-white whitespace-nowrap">
                      + New Invoice
                    </span>
                    <span className="rounded-lg border border-[#00BFFF]/40 bg-[#00BFFF]/10 px-3 py-1.5 text-[11px] font-bold text-[#00BFFF] whitespace-nowrap">
                      + Repair Bill
                    </span>
                  </div>
                </div>

                {/* 4 KPI Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { label: 'Total Sales', value: totalSales, tone: 'text-[#FF8C00]' },
                    { label: 'Repairing Jobs', value: totalJobs, tone: 'text-[#00BFFF]' },
                    { label: 'Pending Payments', value: pendingAmt, tone: 'text-[#FF4D6D]' },
                    { label: 'Total Revenue', value: totalRevenue, tone: 'text-white' },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="rounded-xl border border-white/10 bg-[#101116] p-3 text-left"
                    >
                      <p className="text-[10px] font-medium text-[#A1A1AA] truncate">{kpi.label}</p>
                      <p className={`mt-1 text-sm sm:text-base font-extrabold tabular-nums ${kpi.tone}`}>
                        {kpi.value}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Chart + Recent Bills Split */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-6 rounded-xl border border-white/10 bg-[#101116] p-3.5 text-left">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold text-white">7-Day Billing Activity</span>
                      <span className="text-[10px] text-[#A1A1AA]">Sales · Repair</span>
                    </div>
                    <div className="grid grid-cols-7 gap-1.5 items-end h-28 pt-2">
                      {PREVIEW_BARS.map((bar) => (
                        <div key={bar.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
                          <div className="flex w-full max-w-[20px] flex-col justify-end gap-0.5 h-20 rounded bg-[#171923] p-0.5">
                            <div
                              style={{ height: `${bar.repairH}%` }}
                              className="w-full rounded-[2px] bg-[#00BFFF]"
                            />
                            <div
                              style={{ height: `${bar.salesH}%` }}
                              className="w-full rounded-[2px] bg-gradient-to-t from-[#FF8C00] to-[#FF4D6D]"
                            />
                          </div>
                          <span className="text-[9px] text-[#A1A1AA]">{bar.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="md:col-span-6 rounded-xl border border-white/10 bg-[#101116] p-3.5 text-left">
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-xs font-bold text-white">Recent Invoices</span>
                      <span className="text-[10px] font-semibold text-[#FF8C00]">Bill of Supply</span>
                    </div>
                    <div className="divide-y divide-white/10">
                      {recentSaleItems.map((row) => (
                        <div key={row.sub} className="flex items-center justify-between gap-2 py-2">
                          <div className="min-w-0">
                            <p className="truncate text-[11px] font-semibold text-white">{row.title}</p>
                            <p className="truncate text-[10px] text-[#A1A1AA]">{row.sub}</p>
                          </div>
                          <span className="text-[11px] font-bold tabular-nums text-white shrink-0">
                            {row.amount}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Laptop Base Lip */}
        <div className="hidden lg:block h-3.5 w-[94%] -ml-[6%] rounded-b-2xl border-x border-b border-white/15 bg-gradient-to-b from-[#20232D] to-[#11131A] shadow-2xl">
          <div className="mx-auto h-1 w-24 rounded-b bg-white/15" />
        </div>

        {/* Smartphone Mockup Beside/Overlapping on Desktop, Clean Below on Mobile */}
        <div className="mt-6 lg:mt-0 lg:absolute lg:right-0 lg:bottom-0 w-[260px] sm:w-[280px] rounded-[34px] border-2 border-white/25 bg-[#0C0D12] p-2.5 shadow-[0_24px_80px_rgba(0,0,0,0.9)]">
          {/* Phone Notch */}
          <div className="mx-auto mb-2 h-4 w-20 rounded-full bg-black border border-white/10 flex items-center justify-center">
            <div className="h-1.5 w-8 rounded-full bg-white/15" />
          </div>

          {/* Mobile Screen matching MobileTopHeader + DashboardView + MobileBottomBar */}
          <div className="overflow-hidden rounded-[24px] border border-white/10 bg-[#050505]">
            <div className="flex items-center justify-between border-b border-white/10 bg-[#0F1016] px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <img
                  src={logoSrc}
                  alt={shopName}
                  className="h-6 w-6 rounded-md bg-black object-contain"
                />
                <span className="text-xs font-extrabold text-white">{shopName}</span>
              </div>
              <span className="text-[10px] font-semibold text-[#00BFFF]">PWA App</span>
            </div>

            <div className="p-3 space-y-2.5 text-left">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-white/10 bg-[#101116] p-2.5">
                  <p className="text-[9px] text-[#A1A1AA]">Total Sales</p>
                  <p className="mt-0.5 text-xs font-extrabold tabular-nums text-[#FF8C00]">
                    {totalSales}
                  </p>
                </div>
                <div className="rounded-lg border border-white/10 bg-[#101116] p-2.5">
                  <p className="text-[9px] text-[#A1A1AA]">Repairs</p>
                  <p className="mt-0.5 text-xs font-extrabold tabular-nums text-[#00BFFF]">
                    {totalJobs} Jobs
                  </p>
                </div>
              </div>

              <div className="flex gap-1.5">
                <span className="flex-1 rounded-lg brand-orange-gradient py-1.5 text-center text-[10px] font-bold text-white">
                  + Sale Bill
                </span>
                <span className="flex-1 rounded-lg border border-[#00BFFF]/40 bg-[#00BFFF]/10 py-1.5 text-center text-[10px] font-bold text-[#00BFFF]">
                  + Repair
                </span>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#101116] p-2.5 space-y-1.5">
                <p className="text-[10px] font-bold text-white">Recent Activity</p>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-neutral-300 truncate">{recentSaleItems[0].title}</span>
                  <span className="font-bold tabular-nums text-white">{recentSaleItems[0].amount}</span>
                </div>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-neutral-400 truncate">Display Replacement · REP/26/088</span>
                  <span className="font-bold tabular-nums text-[#00BFFF]">₹3,800</span>
                </div>
              </div>
            </div>

            {/* Mobile Bottom Bar */}
            <div className="grid grid-cols-4 border-t border-white/10 bg-[#0B0C10] py-2 text-center text-[9px] text-[#A1A1AA]">
              <span className="font-bold text-[#FF8C00]">Home</span>
              <span>Sale</span>
              <span>Repair</span>
              <span>History</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function IntroWorkspacePreview({ settings }: { settings: ShopSettings }) {
  const logoSrc = settings.customLogoDataUrl || '/logo-small.png';

  return (
    <div className="relative mx-auto mt-12 max-w-5xl">
      <div className="pointer-events-none absolute -inset-2 rounded-3xl bg-gradient-to-r from-[#FF8C00]/15 via-transparent to-[#00BFFF]/15 blur-xl" />

      <div className="relative rounded-3xl border border-white/12 bg-[#101116] p-5 sm:p-8 shadow-2xl">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          {/* Main Central Workspace Snapshot */}
          <div className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#050505] p-5 text-left">
            <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
              <div className="flex items-center gap-2.5">
                <img
                  src={logoSrc}
                  alt="F Solution"
                  className="h-8 w-8 rounded-lg border border-white/10 bg-black object-contain"
                />
                <div>
                  <p className="text-xs font-bold text-white">
                    {settings.shopName || 'F Solution'} Daily Register
                  </p>
                  <p className="text-[11px] text-[#A1A1AA]">Unified sales, repair &amp; customer ledger</p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-[#00BFFF] tabular-nums">A4 Ready</span>
            </div>

            <div className="mt-4 space-y-3">
              {[
                {
                  title: 'Sales Invoice · INV/26/1042',
                  detail: 'Aarav Patel · Samsung Galaxy S24 · IMEI Verified',
                  right: '₹74,999',
                  tone: 'text-[#FF8C00]',
                },
                {
                  title: 'Repairing Bill · REP/26/0088',
                  detail: 'Rohan Joshi · iPhone 14 Pro Screen · Advance ₹1,500',
                  right: 'Bal ₹2,300',
                  tone: 'text-[#00BFFF]',
                },
                {
                  title: 'GST & Payment Summary',
                  detail: 'CGST + SGST split · Cash, UPI, Card & EMI totals',
                  right: 'Synced',
                  tone: 'text-emerald-400',
                },
              ].map((row) => (
                <div
                  key={row.title}
                  className="flex items-center justify-between gap-4 rounded-xl border border-white/8 bg-[#101116] px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-white">{row.title}</p>
                    <p className="truncate text-[11px] text-[#A1A1AA]">{row.detail}</p>
                  </div>
                  <span className={`text-xs font-bold tabular-nums shrink-0 ${row.tone}`}>
                    {row.right}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 3 Floating Information Callout Cards */}
          <div className="lg:col-span-5 space-y-3.5">
            <div className="rounded-2xl border border-[#FF8C00]/30 bg-[#171923] p-4 text-left transition-transform duration-200 hover:-translate-y-0.5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FF8C00]/15 text-[#FF8C00]">
                  <IndianRupee className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">Automatic GST &amp; Balance Math</p>
                  <p className="text-xs text-[#A1A1AA]">
                    Instant CGST/SGST calculation, discounts, and amount in words.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#00BFFF]/30 bg-[#171923] p-4 text-left transition-transform duration-200 hover:-translate-y-0.5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#00BFFF]/15 text-[#00BFFF]">
                  <Wrench className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">Device &amp; IMEI Accountability</p>
                  <p className="text-xs text-[#A1A1AA]">
                    Track every handset serial, repair fault, parts cost, and warranty period.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-white/15 bg-[#171923] p-4 text-left transition-transform duration-200 hover:-translate-y-0.5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white">
                  <MessageCircle className="h-4 w-4 text-[#25D366]" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">A4 PDF &amp; WhatsApp Ready</p>
                  <p className="text-xs text-[#A1A1AA]">
                    Print clean A4 bills or share itemized receipts on WhatsApp in one tap.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   5 DISTINCT FEATURE VISUALS (Section 03)
   ============================================================================ */

export function FeatureSalesInvoiceVisual({ settings }: { settings: ShopSettings }) {
  return (
    <div className="rounded-2xl border border-white/12 bg-[#101116] p-5 space-y-4">
      {/* Compact white A4 invoice header & item preview */}
      <div className="rounded-xl bg-white p-4 text-[#111111] shadow-lg">
        <div className="flex items-center justify-between border-b-2 border-black pb-2.5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-600">
              BILL OF SUPPLY · ORIGINAL FOR RECIPIENT
            </p>
            <p className="mt-0.5 text-sm font-extrabold uppercase text-black">
              {settings.shopName || 'F SOLUTION'}
            </p>
          </div>
          <span className="border border-neutral-300 bg-[#E5E7EB] px-2 py-1 text-[10px] font-bold tabular-nums text-black">
            INV/26/1042
          </span>
        </div>

        <div className="mt-3 grid grid-cols-12 text-[11px] font-bold border-b border-black pb-1">
          <span className="col-span-7">ITEMS &amp; IMEI</span>
          <span className="col-span-2 text-right">QTY</span>
          <span className="col-span-3 text-right">AMOUNT</span>
        </div>
        <div className="mt-2 grid grid-cols-12 items-start text-[11px]">
          <div className="col-span-7">
            <p className="font-semibold text-black">SAMSUNG GALAXY S24 5G</p>
            <p className="text-[10px] text-neutral-600 tabular-nums">IMEI: 356214463144508 · 15M Warranty</p>
          </div>
          <span className="col-span-2 text-right tabular-nums text-neutral-700">1 PCS</span>
          <span className="col-span-3 text-right font-bold tabular-nums text-black">₹74,999</span>
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-neutral-300 pt-2 text-[11px]">
          <span className="text-neutral-600">GST (18% Inclusive) · Paid via UPI</span>
          <span className="font-extrabold text-black tabular-nums">Total: ₹74,999</span>
        </div>
      </div>

      {/* PDF + WhatsApp action preview bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#050505] px-4 py-3 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-white">
          <Download className="h-3.5 w-3.5 text-[#FF8C00]" />
          A4 PDF Export
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#25D366]">
          <MessageCircle className="h-3.5 w-3.5" />
          WhatsApp Share
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#00BFFF]">
          <Printer className="h-3.5 w-3.5" />
          Direct Print
        </span>
      </div>
    </div>
  );
}

export function FeatureRepairJobVisual() {
  return (
    <div className="rounded-2xl border border-white/12 bg-[#101116] p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p className="text-xs font-bold text-white">Repairing Job Card · REP/26/0088</p>
          <p className="text-[11px] text-[#A1A1AA]">iPhone 14 Pro · IMEI: 358920114830219</p>
        </div>
        <span className="text-xs font-bold text-[#00BFFF]">Ready for Delivery</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl border border-white/10 bg-[#050505] p-3.5">
          <p className="text-[11px] font-semibold text-[#A1A1AA]">Reported Fault</p>
          <p className="mt-1 font-semibold text-white">Cracked OLED touch display &amp; weak battery backup</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#050505] p-3.5">
          <p className="text-[11px] font-semibold text-[#A1A1AA]">Repair Work &amp; Warranty</p>
          <p className="mt-1 font-semibold text-white">Original display assembly fitted · 3 Months Service Warranty</p>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#050505] p-4 space-y-2 text-xs">
        <div className="flex justify-between text-[#A1A1AA]">
          <span>Parts &amp; Components</span>
          <span className="tabular-nums text-white font-semibold">₹3,000</span>
        </div>
        <div className="flex justify-between text-[#A1A1AA]">
          <span>Technician Labour Charges</span>
          <span className="tabular-nums text-white font-semibold">₹800</span>
        </div>
        <div className="flex justify-between border-t border-white/10 pt-2 font-bold text-white">
          <span>Advance Paid: ₹1,500</span>
          <span className="tabular-nums text-[#FF8C00]">Remaining Due: ₹2,300</span>
        </div>
      </div>
    </div>
  );
}

export function FeatureInventoryVisual() {
  const stockRows = [
    { model: 'iPhone 15 (128GB Black)', imei: '354812098744102', buy: '₹62,000', sell: '₹69,500', qty: '4 In Stock', ok: true },
    { model: 'Samsung Galaxy S24 5G', imei: '356214463144508', buy: '₹66,500', sell: '₹74,999', qty: '3 In Stock', ok: true },
    { model: 'OnePlus 12R 256GB', imei: '869420051288310', buy: '₹35,800', sell: '₹39,999', qty: '2 In Stock', ok: true },
    { model: 'OLED Display Assembly (14 Pro)', imei: 'PART-OLED-14P', buy: '₹2,600', sell: '₹3,800', qty: 'Low (1 Left)', ok: false },
  ];

  return (
    <div className="rounded-2xl border border-white/12 bg-[#101116] p-5">
      <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
        <div className="flex items-center gap-2">
          <Package className="h-4 w-4 text-[#FF8C00]" />
          <span className="text-xs font-bold text-white">IMEI &amp; Stock Register Preview</span>
        </div>
        <span className="text-[11px] text-[#A1A1AA]">Handsets &amp; Spare Parts</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 text-[10px] font-semibold uppercase tracking-wider text-[#A1A1AA]">
              <th className="py-2 pr-3">Model / Serial</th>
              <th className="py-2 px-2 text-right">Purchase</th>
              <th className="py-2 px-2 text-right">Selling</th>
              <th className="py-2 pl-2 text-right">Stock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {stockRows.map((item) => (
              <tr key={item.imei}>
                <td className="py-2.5 pr-3">
                  <p className="font-semibold text-white">{item.model}</p>
                  <p className="text-[10px] text-[#A1A1AA] tabular-nums">{item.imei}</p>
                </td>
                <td className="py-2.5 px-2 text-right tabular-nums text-[#A1A1AA] whitespace-nowrap">
                  {item.buy}
                </td>
                <td className="py-2.5 px-2 text-right tabular-nums font-semibold text-white whitespace-nowrap">
                  {item.sell}
                </td>
                <td
                  className={`py-2.5 pl-2 text-right font-semibold whitespace-nowrap ${
                    item.ok ? 'text-[#00BFFF]' : 'text-[#FF8C00]'
                  }`}
                >
                  {item.qty}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function FeatureCustomerProfileVisual() {
  return (
    <div className="rounded-2xl border border-white/12 bg-[#101116] p-5 space-y-4">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#00BFFF]/30 bg-[#00BFFF]/10 text-[#00BFFF]">
            <UserCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-white">Aarav Patel</p>
            <p className="text-xs text-[#A1A1AA] tabular-nums">+91 98250 11223 · Surat, Gujarat</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-[#A1A1AA]">Total Billed</p>
          <p className="text-sm font-extrabold tabular-nums text-white">₹78,799</p>
        </div>
      </div>

      <div className="space-y-2.5 text-xs">
        <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#050505] px-4 py-3">
          <div>
            <p className="font-semibold text-white">Sales Invoice · INV/26/1042</p>
            <p className="text-[11px] text-[#A1A1AA]">Samsung Galaxy S24 5G · 15 Months Warranty</p>
          </div>
          <span className="font-bold tabular-nums text-[#FF8C00]">₹74,999</span>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#050505] px-4 py-3">
          <div>
            <p className="font-semibold text-white">Repairing Bill · REP/26/0074</p>
            <p className="text-[11px] text-[#A1A1AA]">Battery Replacement · Paid via UPI</p>
          </div>
          <span className="font-bold tabular-nums text-[#00BFFF]">₹3,800</span>
        </div>
      </div>
    </div>
  );
}

export function FeatureReportsVisual() {
  return (
    <div className="rounded-2xl border border-white/12 bg-[#101116] p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-[#FF8C00]" />
          <span className="text-xs font-bold text-white">Revenue &amp; Pending Overview</span>
        </div>
        <span className="text-[11px] text-[#A1A1AA]">Sales vs Repairing</span>
      </div>

      <div className="grid grid-cols-7 gap-2 items-end h-32 rounded-xl border border-white/10 bg-[#050505] p-3">
        {PREVIEW_BARS.map((day) => (
          <div key={day.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
            <div className="flex w-full max-w-[24px] flex-col justify-end gap-0.5 h-20 rounded bg-[#171923] p-0.5">
              <div style={{ height: `${day.repairH}%` }} className="w-full rounded-sm bg-[#00BFFF]" />
              <div
                style={{ height: `${day.salesH}%` }}
                className="w-full rounded-sm bg-gradient-to-t from-[#FF8C00] to-[#FF4D6D]"
              />
            </div>
            <span className="text-[10px] text-[#A1A1AA]">{day.label}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2.5 text-xs">
        <div className="rounded-xl border border-white/10 bg-[#050505] p-3">
          <p className="text-[10px] text-[#A1A1AA]">UPI Share</p>
          <p className="mt-1 font-bold tabular-nums text-[#00BFFF]">54%</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#050505] p-3">
          <p className="text-[10px] text-[#A1A1AA]">Cash / Card</p>
          <p className="mt-1 font-bold tabular-nums text-[#FF8C00]">38%</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#050505] p-3">
          <p className="text-[10px] text-[#A1A1AA]">Pending Due</p>
          <p className="mt-1 font-bold tabular-nums text-[#FF4D6D]">₹8,400</p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   SECTION 04 – EXACT A4 SALES INVOICE & REPAIRING BILL MOCKUPS
   ============================================================================ */

export function ExactA4InvoiceMockup({ settings }: { settings: ShopSettings }) {
  const logoSrc = settings.customLogoDataUrl || '/logo-small.png';
  const shopName = settings.shopName || 'F SOLUTION';
  const ownerLine = settings.ownerName
    ? `By ${settings.ownerName} ${settings.shopAddress || ''}`.trim()
    : settings.shopAddress || 'Shop No. 5, Business Point, Near Station Road, Gujarat 396195';

  return (
    <article className="w-full rounded-sm border border-neutral-300 bg-white p-5 sm:p-8 text-[#111111] shadow-2xl">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[10px] font-bold tracking-wider uppercase text-neutral-700">
          BILL OF SUPPLY
        </span>
        <span className="border border-neutral-400 px-1.5 py-0.5 text-[9px] font-semibold tracking-wider uppercase text-neutral-600">
          ORIGINAL FOR RECIPIENT
        </span>
      </div>

      <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        <img
          src={logoSrc}
          alt={shopName}
          className="h-16 w-16 rounded-full border border-neutral-200 bg-black object-contain shrink-0"
        />
        <div className="min-w-0 flex-1 space-y-0.5">
          <h4 className="text-xl sm:text-2xl font-extrabold tracking-tight uppercase text-black">
            {shopName}
          </h4>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
            {settings.shopTagline || 'The Mobile Technician'}
          </p>
          <p className="text-[11px] leading-snug text-neutral-800">{ownerLine}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 pt-0.5 text-[11px] text-neutral-800">
            <span>
              <strong className="font-semibold text-black">Mobile:</strong>{' '}
              {settings.shopMobile || '98250 11223'}
            </span>
            <span>
              <strong className="font-semibold text-black">GSTIN:</strong>{' '}
              {settings.gstin || '24AAOPQ6421H1ZK'}
            </span>
          </div>
        </div>
      </div>

      {/* 4px black top border + #E5E7EB info strip */}
      <div className="mt-4 border-t-[4px] border-black bg-[#E5E7EB] px-3 py-2">
        <div className="grid grid-cols-1 gap-1 text-[11px] sm:grid-cols-3">
          <div>
            <span className="font-bold text-black">Invoice No.:</span>{' '}
            <span className="font-semibold text-neutral-900 tabular-nums">INV/26/1042</span>
          </div>
          <div className="sm:text-center">
            <span className="font-bold text-black">Invoice Date:</span>{' '}
            <span className="text-neutral-900 tabular-nums">11/12/2026</span>
          </div>
          <div className="sm:text-right">
            <span className="font-bold text-black">Due Date:</span>{' '}
            <span className="text-neutral-900 tabular-nums">18/12/2026</span>
          </div>
        </div>
      </div>

      {/* BILL TO / SHIP TO */}
      <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-600">BILL TO</p>
          <p className="mt-0.5 font-bold text-black">Faisal Gouri</p>
          <p className="text-[11px] text-neutral-700">Ring Road, Surat, Gujarat</p>
          <p className="text-[11px] text-neutral-700 tabular-nums">Mobile: 9714523232</p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-600">SHIP TO</p>
          <p className="mt-0.5 font-bold text-black">Faisal Gouri</p>
          <p className="text-[11px] text-neutral-700">Ring Road, Surat, Gujarat</p>
        </div>
      </div>

      {/* Product Table */}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-t-2 border-b border-black text-[10px] font-bold uppercase tracking-wider text-black">
              <th className="py-2 pr-2">ITEMS</th>
              <th className="py-2 px-2 text-right">QTY.</th>
              <th className="py-2 px-2 text-right">RATE</th>
              <th className="py-2 pl-2 text-right">AMOUNT</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 text-[11px]">
            <tr className="align-top">
              <td className="py-2.5 pr-2">
                <p className="font-semibold uppercase text-black">SAMSUNG GALAXY S24 5G - 256GB</p>
                <p className="mt-0.5 text-[10px] text-neutral-600 tabular-nums">
                  IMEI: 356214463144508
                </p>
                <p className="text-[10px] text-neutral-600">Warranty: 15 Months</p>
              </td>
              <td className="py-2.5 px-2 text-right tabular-nums text-neutral-800 whitespace-nowrap">
                1 PCS
              </td>
              <td className="py-2.5 px-2 text-right tabular-nums text-neutral-800 whitespace-nowrap">
                74,999
              </td>
              <td className="py-2.5 pl-2 text-right font-semibold tabular-nums text-black whitespace-nowrap">
                74,999
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Subtotal */}
      <div className="mt-4 border-t-[1.5px] border-b-[1.5px] border-black py-1.5 text-[11px] font-bold text-black">
        <div className="grid grid-cols-12 items-center">
          <div className="col-span-6">SUBTOTAL</div>
          <div className="col-span-2 text-right tabular-nums">1</div>
          <div className="col-span-4 text-right tabular-nums">₹74,999</div>
        </div>
      </div>

      {/* Terms + Totals Split */}
      <div className="mt-3.5 grid grid-cols-1 gap-4 sm:grid-cols-12">
        <div className="sm:col-span-7">
          <p className="text-[10px] font-bold uppercase text-black">TERMS AND CONDITIONS</p>
          <ol className="mt-1 space-y-0.5 text-[10px] leading-relaxed text-neutral-700">
            <li>1. 15 Months Warranty covers manufacturing/service defects only.</li>
            <li>2. Warranty does not cover physical or liquid damage.</li>
            <li>3. Original invoice is mandatory for all warranty claims.</li>
          </ol>
        </div>
        <div className="sm:col-span-5 space-y-1 text-[11px]">
          <div className="flex justify-between text-neutral-800">
            <span>TAXABLE AMOUNT</span>
            <span className="tabular-nums">₹63,558.47</span>
          </div>
          <div className="flex justify-between text-neutral-800">
            <span>CGST (9%) + SGST (9%)</span>
            <span className="tabular-nums">₹11,440.53</span>
          </div>
          <div className="flex justify-between border-y border-neutral-300 py-1 font-bold text-black">
            <span>TOTAL AMOUNT</span>
            <span className="tabular-nums">₹74,999</span>
          </div>
          <div className="flex justify-between text-neutral-700">
            <span>Received Amount (UPI)</span>
            <span className="tabular-nums font-medium">₹74,999</span>
          </div>
          <div className="pt-2 text-right">
            <p className="text-[9px] font-bold uppercase text-neutral-700">
              AUTHORISED SIGNATORY FOR {shopName}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}

export function ExactA4RepairBillMockup({ settings }: { settings: ShopSettings }) {
  const logoSrc = settings.customLogoDataUrl || '/logo-small.png';
  const shopName = settings.shopName || 'F SOLUTION';

  return (
    <article className="w-full rounded-sm border border-neutral-300 bg-white p-5 sm:p-8 text-[#111111] shadow-2xl">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[10px] font-bold tracking-wider uppercase text-neutral-700">
          REPAIRING SERVICE BILL
        </span>
        <span className="border border-neutral-400 px-1.5 py-0.5 text-[9px] font-semibold tracking-wider uppercase text-neutral-600">
          ORIGINAL FOR RECIPIENT
        </span>
      </div>

      <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        <img
          src={logoSrc}
          alt={shopName}
          className="h-16 w-16 rounded-full border border-neutral-200 bg-black object-contain shrink-0"
        />
        <div className="min-w-0 flex-1 space-y-0.5">
          <h4 className="text-xl sm:text-2xl font-extrabold tracking-tight uppercase text-black">
            {shopName}
          </h4>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
            {settings.shopTagline || 'The Mobile Technician'}
          </p>
          <p className="text-[11px] leading-snug text-neutral-800">
            {settings.shopAddress || 'Mobile Repairing & Hardware Lab, Main Market'}
          </p>
        </div>
      </div>

      <div className="mt-4 border-t-[4px] border-black bg-[#E5E7EB] px-3 py-2">
        <div className="grid grid-cols-1 gap-1 text-[11px] sm:grid-cols-3">
          <div>
            <span className="font-bold text-black">Repair Bill No.:</span>{' '}
            <span className="font-semibold text-neutral-900 tabular-nums">REP/26/0088</span>
          </div>
          <div className="sm:text-center">
            <span className="font-bold text-black">Bill Date:</span>{' '}
            <span className="text-neutral-900 tabular-nums">11/12/2026</span>
          </div>
          <div className="sm:text-right">
            <span className="font-bold text-black">Due Date:</span>{' '}
            <span className="text-neutral-900 tabular-nums">12/12/2026</span>
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-600">BILL TO</p>
          <p className="mt-0.5 font-bold text-black">Rohan Joshi</p>
          <p className="text-[11px] text-neutral-700 tabular-nums">Mobile: 9898045120</p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-600">
            DEVICE DETAILS
          </p>
          <p className="mt-0.5 font-bold text-black">Apple iPhone 14 Pro</p>
          <p className="text-[11px] text-neutral-700 tabular-nums">IMEI: 358920114830219</p>
          <p className="text-[11px] text-neutral-700">Repair Warranty: 3 Months</p>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-t-2 border-b border-black text-[10px] font-bold uppercase tracking-wider text-black">
              <th className="py-2 pr-2">ITEMS</th>
              <th className="py-2 px-2 text-right">QTY.</th>
              <th className="py-2 px-2 text-right">RATE</th>
              <th className="py-2 pl-2 text-right">AMOUNT</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 text-[11px]">
            <tr>
              <td className="py-2 pr-2">
                <p className="font-semibold uppercase text-black">PARTS &amp; COMPONENTS</p>
                <p className="text-[10px] text-neutral-600">Parts Used: Original OLED Display</p>
              </td>
              <td className="py-2 px-2 text-right tabular-nums">1 PCS</td>
              <td className="py-2 px-2 text-right tabular-nums">3,000</td>
              <td className="py-2 pl-2 text-right font-semibold tabular-nums text-black">3,000</td>
            </tr>
            <tr>
              <td className="py-2 pr-2">
                <p className="font-semibold uppercase text-black">REPAIRING / SERVICE CHARGES</p>
                <p className="text-[10px] text-neutral-600">
                  Complaint: Broken display · Work: Replacement &amp; sealing
                </p>
              </td>
              <td className="py-2 px-2 text-right tabular-nums">1 SRV</td>
              <td className="py-2 px-2 text-right tabular-nums">800</td>
              <td className="py-2 pl-2 text-right font-semibold tabular-nums text-black">800</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-3 border-t-[1.5px] border-b-[1.5px] border-black py-1.5 text-[11px] font-bold text-black">
        <div className="grid grid-cols-12 items-center">
          <div className="col-span-6">SUBTOTAL</div>
          <div className="col-span-2 text-right tabular-nums">2</div>
          <div className="col-span-4 text-right tabular-nums">₹3,800</div>
        </div>
      </div>

      <div className="mt-3.5 grid grid-cols-1 gap-4 sm:grid-cols-12">
        <div className="sm:col-span-7">
          <p className="text-[10px] font-bold uppercase text-black">REPAIR TERMS</p>
          <p className="mt-1 text-[10px] leading-relaxed text-neutral-700">
            3 Months service warranty covers replaced component defects only. Water or physical
            damage void warranty.
          </p>
        </div>
        <div className="sm:col-span-5 space-y-1 text-[11px]">
          <div className="flex justify-between border-b border-neutral-300 pb-1 font-bold text-black">
            <span>TOTAL AMOUNT</span>
            <span className="tabular-nums">₹3,800</span>
          </div>
          <div className="flex justify-between text-neutral-700">
            <span>Advance Received</span>
            <span className="tabular-nums">₹1,500</span>
          </div>
          <div className="flex justify-between font-bold text-black">
            <span>Remaining Balance</span>
            <span className="tabular-nums">₹2,300</span>
          </div>
        </div>
      </div>
    </article>
  );
}

/* ============================================================================
   SECTION 05 – THREE-DEVICE MOCKUP SHOWCASE
   ============================================================================ */

export function MultiDeviceShowcase({ settings }: { settings: ShopSettings }) {
  const logoSrc = settings.customLogoDataUrl || '/logo-small.png';
  const shopName = settings.shopName || 'F Solution';

  return (
    <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end">
      {/* 1. Desktop Monitor Frame (Dashboard) */}
      <div className="lg:col-span-5 flex flex-col items-center">
        <div className="w-full rounded-2xl border-2 border-white/20 bg-[#0D0F15] p-2.5 shadow-2xl">
          <div className="rounded-xl border border-white/10 bg-[#050505] p-4 space-y-3 text-left">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-2">
                <img src={logoSrc} alt={shopName} className="h-6 w-6 rounded bg-black object-contain" />
                <span className="text-xs font-bold text-white">{shopName} Desktop</span>
              </div>
              <span className="text-[10px] text-[#00BFFF] font-semibold">Dashboard</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-white/10 bg-[#101116] p-2.5">
                <p className="text-[10px] text-[#A1A1AA]">Total Sales</p>
                <p className="mt-0.5 text-sm font-extrabold tabular-nums text-[#FF8C00]">₹1,84,500</p>
              </div>
              <div className="rounded-lg border border-white/10 bg-[#101116] p-2.5">
                <p className="text-[10px] text-[#A1A1AA]">Total Revenue</p>
                <p className="mt-0.5 text-sm font-extrabold tabular-nums text-white">₹2,16,900</p>
              </div>
            </div>

            <div className="rounded-lg border border-white/10 bg-[#101116] p-3">
              <div className="flex items-center justify-between text-[10px] text-[#A1A1AA] mb-2">
                <span>Weekly Revenue</span>
                <span className="text-white font-semibold">Sales · Repair</span>
              </div>
              <div className="grid grid-cols-7 gap-1.5 items-end h-16">
                {PREVIEW_BARS.map((b) => (
                  <div key={b.label} className="flex flex-col justify-end h-full gap-0.5 bg-[#171923] rounded-sm p-0.5">
                    <div style={{ height: `${b.repairH}%` }} className="bg-[#00BFFF] rounded-[1px]" />
                    <div style={{ height: `${b.salesH}%` }} className="bg-[#FF8C00] rounded-[1px]" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        {/* Monitor Stand */}
        <div className="h-7 w-12 bg-gradient-to-b from-[#232734] to-[#12141B] border-x border-white/15" />
        <div className="h-2 w-32 rounded-full bg-[#1C1F29] border border-white/15" />
        <p className="mt-3 text-xs font-semibold text-[#A1A1AA]">Desktop Monitor — Shop Overview</p>
      </div>

      {/* 2. Laptop Frame (Invoice Management) */}
      <div className="lg:col-span-4 flex flex-col items-center">
        <div className="w-full rounded-t-2xl border-2 border-white/20 bg-[#0D0F15] p-2 shadow-2xl">
          <div className="rounded-lg border border-white/10 bg-[#050505] p-3.5 space-y-2.5 text-left">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="text-[11px] font-bold text-white">Invoice Management</span>
              <span className="rounded brand-orange-gradient px-2 py-0.5 text-[9px] font-bold text-white">
                + New Bill
              </span>
            </div>
            {[
              { no: 'INV/26/1042', name: 'Aarav Patel · S24 5G', val: '₹74,999', paid: 'Paid' },
              { no: 'INV/26/1041', name: 'Imran Khan · iPhone 15', val: '₹69,500', paid: 'Paid' },
              { no: 'REP/26/0088', name: 'Rohan Joshi · Display', val: '₹3,800', paid: 'Due ₹2,300' },
            ].map((row) => (
              <div
                key={row.no}
                className="flex items-center justify-between rounded-lg border border-white/10 bg-[#101116] px-2.5 py-2 text-[10px]"
              >
                <div className="min-w-0">
                  <p className="font-bold text-white truncate">{row.no}</p>
                  <p className="text-[#A1A1AA] truncate">{row.name}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-bold tabular-nums text-white">{row.val}</p>
                  <p className="text-[9px] text-[#00BFFF]">{row.paid}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="h-2.5 w-[106%] rounded-b-xl border-x border-b border-white/15 bg-[#1B1E28]" />
        <p className="mt-3 text-xs font-semibold text-[#A1A1AA]">Laptop — Invoice &amp; Repair Ledger</p>
      </div>

      {/* 3. Smartphone Frame (Mobile Dashboard) */}
      <div className="lg:col-span-3 flex flex-col items-center">
        <div className="w-[220px] rounded-[28px] border-2 border-white/25 bg-[#0D0F15] p-2 shadow-2xl">
          <div className="mx-auto mb-1.5 h-3 w-14 rounded-full bg-black border border-white/10" />
          <div className="overflow-hidden rounded-[20px] border border-white/10 bg-[#050505] p-3 text-left space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-white">{shopName}</span>
              <Smartphone className="h-3.5 w-3.5 text-[#00BFFF]" />
            </div>
            <div className="rounded-lg border border-white/10 bg-[#101116] p-2.5">
              <p className="text-[9px] text-[#A1A1AA]">Today&apos;s Revenue</p>
              <p className="text-sm font-extrabold tabular-nums text-white">₹78,799</p>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#101116] px-2.5 py-2 text-[10px]">
              <span className="text-neutral-300">WhatsApp Receipt</span>
              <CheckCircle2 className="h-3.5 w-3.5 text-[#25D366]" />
            </div>
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <span className="rounded-md brand-orange-gradient py-1.5 text-center text-[9px] font-bold text-white">
                Sale Bill
              </span>
              <span className="rounded-md border border-[#00BFFF]/40 bg-[#00BFFF]/10 py-1.5 text-center text-[9px] font-bold text-[#00BFFF]">
                Repair
              </span>
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs font-semibold text-[#A1A1AA]">Smartphone — Mobile PWA</p>
      </div>
    </div>
  );
}
