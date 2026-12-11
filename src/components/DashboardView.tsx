import {
  ArrowUpRight,
  ChevronRight,
  ClipboardList,
  Clock,
  FilePlus2,
  IndianRupee,
  TrendingUp,
  Wrench,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { NavSection, PaymentMethod, RepairBillRecord, SalesInvoiceRecord } from '../types/billing';
import { formatINR } from '../utils/format';

interface DashboardViewProps {
  salesInvoices: SalesInvoiceRecord[];
  repairBills: RepairBillRecord[];
  canCreateInvoice?: boolean;
  canCreateRepair?: boolean;
  canViewInvoices?: boolean;
  canViewRepairs?: boolean;
  onNavigate: (section: NavSection) => void;
  onOpenSale: (record: SalesInvoiceRecord) => void;
  onOpenRepair: (record: RepairBillRecord) => void;
}

interface StatCardProps {
  label: string;
  value: string;
  sublabel: string;
  icon: typeof IndianRupee;
  accent: 'orange' | 'blue' | 'pink' | 'gradient';
}

export function DashboardStatCard({ label, value, sublabel, icon: Icon, accent }: StatCardProps) {
  const glowClass =
    accent === 'blue'
      ? 'from-[#00BFFF]/15 via-transparent to-transparent'
      : accent === 'pink'
        ? 'from-[#FF4D6D]/15 via-transparent to-transparent'
        : accent === 'gradient'
          ? 'from-[#FF8C00]/15 via-[#FF4D6D]/10 to-[#00BFFF]/10'
          : 'from-[#FF8C00]/15 via-transparent to-transparent';

  const iconColor =
    accent === 'blue'
      ? 'text-[#00BFFF] bg-[#00BFFF]/10 border-[#00BFFF]/25'
      : accent === 'pink'
        ? 'text-[#FF4D6D] bg-[#FF4D6D]/10 border-[#FF4D6D]/25'
        : 'text-[#FF8C00] bg-[#FF8C00]/10 border-[#FF8C00]/25';

  return (
    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#101116] p-5 transition-colors hover:border-white/20">
      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${glowClass}`} />
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#A1A1AA]">{label}</p>
          <p className="mt-2 text-2xl font-extrabold tabular-nums tracking-tight text-white sm:text-3xl">
            {value}
          </p>
          <p className="mt-1.5 text-xs text-neutral-400 truncate">{sublabel}</p>
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${iconColor}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}

export function DashboardView({
  salesInvoices,
  repairBills,
  canCreateInvoice = true,
  canCreateRepair = true,
  canViewInvoices = true,
  canViewRepairs = true,
  onNavigate,
  onOpenSale,
  onOpenRepair,
}: DashboardViewProps) {
  const [hoveredDayIndex, setHoveredDayIndex] = useState<number | null>(null);

  const metrics = useMemo(() => {
    const totalSales = salesInvoices.reduce((acc, inv) => acc + inv.totalAmount, 0);
    const totalRepairRevenue = repairBills.reduce((acc, bill) => acc + bill.totalAmount, 0);
    const totalRevenue = totalSales + totalRepairRevenue;
    const pendingSalesBalance = salesInvoices.reduce((acc, inv) => acc + inv.balanceDue, 0);
    const pendingRepairBalance = repairBills.reduce((acc, bill) => acc + bill.remainingBalance, 0);
    const pendingPayments = pendingSalesBalance + pendingRepairBalance;

    return {
      totalSales,
      totalInvoices: salesInvoices.length,
      totalRepairingBills: repairBills.length,
      totalRepairRevenue,
      totalRevenue,
      pendingPayments,
    };
  }, [salesInvoices, repairBills]);

  // Last 7 days revenue breakdown for chart
  const dailySeries = useMemo(() => {
    const days: { key: string; label: string; sales: number; repairs: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      days.push({ key, label, sales: 0, repairs: 0 });
    }

    const dayMap = new Map(days.map((item) => [item.key, item]));

    for (const inv of salesInvoices) {
      const d = new Date(inv.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const target = dayMap.get(key);
      if (target) target.sales += inv.totalAmount;
    }

    for (const bill of repairBills) {
      const d = new Date(bill.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const target = dayMap.get(key);
      if (target) target.repairs += bill.totalAmount;
    }

    const maxVal = Math.max(1, ...days.map((d) => d.sales + d.repairs));
    return { days, maxVal };
  }, [salesInvoices, repairBills]);

  // Payment method distribution across all records
  const paymentMix = useMemo(() => {
    const totals: Record<PaymentMethod, number> = { Cash: 0, UPI: 0, Card: 0, EMI: 0 };
    for (const inv of salesInvoices) totals[inv.paymentMethod] += inv.totalAmount;
    for (const bill of repairBills) totals[bill.paymentMethod] += bill.totalAmount;
    const grand = Object.values(totals).reduce((a, b) => a + b, 0);
    return { totals, grand };
  }, [salesInvoices, repairBills]);

  const recentSales = salesInvoices.slice(0, 5);
  const recentRepairs = repairBills.slice(0, 5);
  const hasAnyRecords = salesInvoices.length > 0 || repairBills.length > 0;

  return (
    <div className="space-y-6">
      {/* Hero Banner with Ambient Gradient Glow & Quick Actions */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#101116] p-6 sm:p-8">
        <div className="ambient-glow pointer-events-none absolute -top-24 -left-16 h-64 w-64 rounded-full bg-[#FF8C00]/20 blur-3xl" />
        <div className="ambient-glow pointer-events-none absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-[#00BFFF]/20 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-4xl text-balance">
              Billing &amp; Repair Command Center
            </h1>
            <p className="mt-2 text-sm text-[#A1A1AA] sm:text-base">
              Generate GST-ready mobile sales invoices and repairing bills in seconds, track balances, and share receipts on WhatsApp.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center shrink-0">
            {canCreateInvoice && (
              <button
                type="button"
                onClick={() => onNavigate('new-invoice')}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl brand-orange-gradient px-5 py-3 text-sm font-bold text-white shadow-lg shadow-[#FF8C00]/20 transition hover:brightness-110 active:scale-[0.98] whitespace-nowrap"
              >
                <FilePlus2 className="h-4 w-4" />
                <span>Create Invoice</span>
              </button>
            )}
            {canCreateRepair && (
              <button
                type="button"
                onClick={() => onNavigate('new-repair')}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#00BFFF]/40 bg-[#00BFFF]/10 px-5 py-3 text-sm font-bold text-[#00BFFF] transition hover:bg-[#00BFFF]/20 active:scale-[0.98] whitespace-nowrap"
              >
                <Wrench className="h-4 w-4" />
                <span>Create Repairing Bill</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* KPI Metrics Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardStatCard
          label="Total Sales"
          value={formatINR(metrics.totalSales)}
          sublabel={`${metrics.totalInvoices} ${metrics.totalInvoices === 1 ? 'sales invoice' : 'sales invoices'}`}
          icon={IndianRupee}
          accent="orange"
        />
        <DashboardStatCard
          label="Repairing Jobs"
          value={String(metrics.totalRepairingBills)}
          sublabel={`${formatINR(metrics.totalRepairRevenue)} repair billing`}
          icon={Wrench}
          accent="blue"
        />
        <DashboardStatCard
          label="Pending Payments"
          value={formatINR(metrics.pendingPayments)}
          sublabel="Unpaid sales & repair balances"
          icon={Clock}
          accent="pink"
        />
        <DashboardStatCard
          label="Total Revenue"
          value={formatINR(metrics.totalRevenue)}
          sublabel="Combined sales & repair billing"
          icon={TrendingUp}
          accent="gradient"
        />
      </section>

      {/* Revenue Chart & Payment Mix */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-bold text-white">7-Day Billing Activity</h2>
              <p className="text-xs text-[#A1A1AA]">Daily sales invoices vs repairing bills</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#A1A1AA]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#FF8C00]" />
                Sales
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#00BFFF]" />
                Repairing
              </span>
            </div>
          </div>

          {!hasAnyRecords ? (
            <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-[#0A0B0F] px-4 text-center">
              <p className="text-sm text-[#A1A1AA]">
                No billing activity yet. Create your first invoice or repairing bill to see live charts.
              </p>
            </div>
          ) : (
            <div className="relative">
              <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-48 pt-6">
                {dailySeries.days.map((day, idx) => {
                  const total = day.sales + day.repairs;
                  const salesPct = (day.sales / dailySeries.maxVal) * 100;
                  const repairsPct = (day.repairs / dailySeries.maxVal) * 100;
                  const isHovered = hoveredDayIndex === idx;

                  return (
                    <div
                      key={day.key}
                      onMouseEnter={() => setHoveredDayIndex(idx)}
                      onMouseLeave={() => setHoveredDayIndex(null)}
                      onClick={() => setHoveredDayIndex(isHovered ? null : idx)}
                      className="relative flex h-full flex-col items-center justify-end gap-2 cursor-pointer group"
                    >
                      {isHovered && (
                        <div className="absolute -top-2 z-10 whitespace-nowrap rounded-lg border border-white/15 bg-[#171923] px-2.5 py-1.5 text-[11px] font-medium text-white shadow-xl">
                          <div className="font-bold">{day.label}</div>
                          <div className="text-[#FF8C00] tabular-nums">Sales: {formatINR(day.sales)}</div>
                          <div className="text-[#00BFFF] tabular-nums">Repair: {formatINR(day.repairs)}</div>
                        </div>
                      )}

                      <div className="flex h-36 w-full max-w-[36px] flex-col justify-end overflow-hidden rounded-lg bg-[#171923] p-0.5">
                        {total > 0 ? (
                          <div className="flex h-full w-full flex-col justify-end gap-0.5">
                            {day.repairs > 0 && (
                              <div
                                style={{ height: `${Math.max(8, repairsPct)}%` }}
                                className="w-full rounded-sm bg-[#00BFFF] transition-all"
                              />
                            )}
                            {day.sales > 0 && (
                              <div
                                style={{ height: `${Math.max(8, salesPct)}%` }}
                                className="w-full rounded-sm bg-gradient-to-t from-[#FF8C00] to-[#FF4D6D] transition-all"
                              />
                            )}
                          </div>
                        ) : (
                          <div className="h-1 w-full rounded-sm bg-white/10" />
                        )}
                      </div>

                      <span className="text-[11px] font-medium text-[#A1A1AA] group-hover:text-white whitespace-nowrap">
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Payment Method Mix */}
        <div className="rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6 lg:col-span-4 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Payment Breakdown</h2>
            <p className="text-xs text-[#A1A1AA]">Across all sales &amp; repairs</p>

            <div className="mt-5 space-y-3.5">
              {(['Cash', 'UPI', 'Card', 'EMI'] as PaymentMethod[]).map((method) => {
                const amount = paymentMix.totals[method];
                const pct = paymentMix.grand > 0 ? Math.round((amount / paymentMix.grand) * 100) : 0;
                const barColor =
                  method === 'Cash'
                    ? 'bg-[#FF8C00]'
                    : method === 'UPI'
                      ? 'bg-[#00BFFF]'
                      : method === 'Card'
                        ? 'bg-[#FF4D6D]'
                        : 'bg-white';

                return (
                  <div key={method}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-semibold text-neutral-200">{method}</span>
                      <span className="tabular-nums text-[#A1A1AA]">
                        {formatINR(amount)} · {pct}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#171923]">
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full rounded-full ${barColor} transition-all duration-300`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Recent Invoices & Recent Repairing Bills */}
      {(canViewInvoices || canViewRepairs) && (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Recent Invoices */}
          {canViewInvoices && (
            <div className="rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4 mb-4">
                <h2 className="text-base font-bold text-white">Recent Invoices</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('invoice-history')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF8C00] hover:underline whitespace-nowrap"
                >
                  <span>View all</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {recentSales.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 bg-[#0A0B0F] p-6 text-center">
                  <p className="text-sm text-[#A1A1AA]">No sales invoices created yet.</p>
                  {canCreateInvoice && (
                    <button
                      type="button"
                      onClick={() => onNavigate('new-invoice')}
                      className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/15"
                    >
                      <FilePlus2 className="h-4 w-4 text-[#FF8C00]" />
                      <span>Create Invoice</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="divide-y divide-white/10">
                  {recentSales.map((inv) => (
                    <button
                      key={inv.id}
                      type="button"
                      onClick={() => onOpenSale(inv)}
                      className="flex min-h-[56px] w-full items-center justify-between gap-3 py-3 text-left transition hover:bg-white/[0.02] rounded-lg px-2 -mx-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">{inv.customerName}</p>
                        <p className="truncate text-xs text-[#A1A1AA]">
                          {inv.productName} · {inv.invoiceNumber}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-bold tabular-nums text-white">
                          {formatINR(inv.totalAmount)}
                        </span>
                        <ChevronRight className="h-4 w-4 text-neutral-500" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Recent Repairing Bills */}
          {canViewRepairs && (
            <div className="rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4 mb-4">
                <h2 className="text-base font-bold text-white">Recent Repairing Bills</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('repair-history')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#00BFFF] hover:underline whitespace-nowrap"
                >
                  <span>View all</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {recentRepairs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/10 bg-[#0A0B0F] p-6 text-center">
                  <p className="text-sm text-[#A1A1AA]">No repairing bills created yet.</p>
                  {canCreateRepair && (
                    <button
                      type="button"
                      onClick={() => onNavigate('new-repair')}
                      className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/15"
                    >
                      <ClipboardList className="h-4 w-4 text-[#00BFFF]" />
                      <span>Create Repairing Bill</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="divide-y divide-white/10">
                  {recentRepairs.map((bill) => (
                    <button
                      key={bill.id}
                      type="button"
                      onClick={() => onOpenRepair(bill)}
                      className="flex min-h-[56px] w-full items-center justify-between gap-3 py-3 text-left transition hover:bg-white/[0.02] rounded-lg px-2 -mx-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">{bill.customerName}</p>
                        <p className="truncate text-xs text-[#A1A1AA]">
                          {bill.mobileBrand} {bill.mobileModel} · {bill.billNumber}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 text-right">
                        <div>
                          <span className="block text-sm font-bold tabular-nums text-white">
                            {formatINR(bill.totalAmount)}
                          </span>
                          {bill.remainingBalance > 0 && (
                            <span className="block text-[11px] tabular-nums text-[#FF8C00]">
                              Due {formatINR(bill.remainingBalance)}
                            </span>
                          )}
                        </div>
                        <ChevronRight className="h-4 w-4 text-neutral-500" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
