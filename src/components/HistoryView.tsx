import { Download, Eye, FilePlus2, ReceiptText, Search, Wrench, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { PaymentMethod, RepairBillRecord, SalesInvoiceRecord } from '../types/billing';
import { formatINR } from '../utils/format';
import { downloadRepairBillPdf, downloadSalesInvoicePdf } from '../utils/pdf';

interface HistoryViewProps {
  mode: 'sale' | 'repair';
  salesInvoices?: SalesInvoiceRecord[];
  repairBills?: RepairBillRecord[];
  canCreate?: boolean;
  canExportPdfShare?: boolean;
  onOpenSale?: (record: SalesInvoiceRecord) => void;
  onOpenRepair?: (record: RepairBillRecord) => void;
  onCreateNew: () => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

const FILTER_METHODS: ('All' | PaymentMethod)[] = ['All', 'Cash', 'UPI', 'Card', 'EMI'];

export function HistoryView({
  mode,
  salesInvoices = [],
  repairBills = [],
  canCreate = true,
  canExportPdfShare = true,
  onOpenSale,
  onOpenRepair,
  onCreateNew,
  onNotify,
}: HistoryViewProps) {
  const [query, setQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState<'All' | PaymentMethod>('All');

  const items = mode === 'sale' ? salesInvoices : repairBills;

  const filteredSales = useMemo(() => {
    if (mode !== 'sale') return [];
    const q = query.trim().toLowerCase();
    return salesInvoices.filter((inv) => {
      if (methodFilter !== 'All' && inv.paymentMethod !== methodFilter) return false;
      if (!q) return true;
      return (
        inv.customerName.toLowerCase().includes(q) ||
        inv.customerMobile.toLowerCase().includes(q) ||
        inv.productName.toLowerCase().includes(q) ||
        inv.phoneModel.toLowerCase().includes(q) ||
        inv.invoiceNumber.toLowerCase().includes(q)
      );
    });
  }, [mode, salesInvoices, query, methodFilter]);

  const filteredRepairs = useMemo(() => {
    if (mode !== 'repair') return [];
    const q = query.trim().toLowerCase();
    return repairBills.filter((bill) => {
      if (methodFilter !== 'All' && bill.paymentMethod !== methodFilter) return false;
      if (!q) return true;
      return (
        bill.customerName.toLowerCase().includes(q) ||
        bill.customerMobile.toLowerCase().includes(q) ||
        bill.productName.toLowerCase().includes(q) ||
        bill.mobileBrand.toLowerCase().includes(q) ||
        bill.mobileModel.toLowerCase().includes(q) ||
        bill.billNumber.toLowerCase().includes(q)
      );
    });
  }, [mode, repairBills, query, methodFilter]);

  const handleDownload = async (record: SalesInvoiceRecord | RepairBillRecord) => {
    try {
      if (record.type === 'sale') {
        await downloadSalesInvoicePdf(record);
      } else {
        await downloadRepairBillPdf(record);
      }
      onNotify('PDF downloaded');
    } catch {
      onNotify('Could not download PDF', 'error');
    }
  };

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#101116] px-6 py-16 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/5 text-[#A1A1AA]">
          {mode === 'sale' ? <ReceiptText className="h-6 w-6" /> : <Wrench className="h-6 w-6" />}
        </div>
        <h2 className="mt-4 text-lg font-bold text-white">
          {mode === 'sale' ? 'No sales invoices yet' : 'No repairing bills yet'}
        </h2>
        <p className="mt-1.5 text-sm text-[#A1A1AA]">
          {mode === 'sale'
            ? 'Create your first mobile sales invoice to see it listed here.'
            : 'Create your first repairing bill to track service work and balances here.'}
        </p>
        {canCreate && (
          <button
            type="button"
            onClick={onCreateNew}
            className="mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-xl brand-orange-gradient px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
          >
            <FilePlus2 className="h-4 w-4" />
            <span>{mode === 'sale' ? 'Create Invoice' : 'Create Repairing Bill'}</span>
          </button>
        )}
      </div>
    );
  }

  const visibleCount = mode === 'sale' ? filteredSales.length : filteredRepairs.length;

  return (
    <div className="space-y-4">
      {/* Search + Payment Filter Bar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-neutral-500" />
          <input
            type="search"
            aria-label={mode === 'sale' ? 'Search invoices' : 'Search repairing bills'}
            placeholder={
              mode === 'sale'
                ? 'Search by customer name, mobile, product, or INV number'
                : 'Search by customer name, mobile, brand/model, or RPR number'
            }
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-h-[48px] w-full rounded-xl border border-white/15 bg-[#101116] pl-11 pr-10 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-[#00BFFF] focus:outline-none focus:ring-2 focus:ring-[#00BFFF]/30"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-neutral-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#101116] p-1 overflow-x-auto shrink-0">
          {FILTER_METHODS.map((m) => {
            const active = methodFilter === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setMethodFilter(m)}
                className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                  active
                    ? 'bg-[#171923] text-white border border-white/15'
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                {m}
              </button>
            );
          })}
        </div>
      </div>

      {visibleCount === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#101116] px-6 py-12 text-center">
          <p className="text-sm text-[#A1A1AA]">
            No matching {mode === 'sale' ? 'invoices' : 'repairing bills'} found.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Data Table */}
          <div className="hidden md:block overflow-hidden rounded-2xl border border-white/10 bg-[#101116]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 bg-[#171923]/60 text-xs font-semibold text-[#A1A1AA]">
                  <tr>
                    <th className="px-4 py-3.5 whitespace-nowrap">
                      {mode === 'sale' ? 'Invoice No' : 'Repair Bill No'}
                    </th>
                    <th className="px-4 py-3.5">Customer</th>
                    <th className="px-4 py-3.5">Mobile</th>
                    <th className="px-4 py-3.5">Product / Model</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Date</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">Total Amount</th>
                    {mode === 'repair' && (
                      <th className="px-4 py-3.5 text-right whitespace-nowrap">Balance</th>
                    )}
                    <th className="px-4 py-3.5 whitespace-nowrap">Payment</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {mode === 'sale'
                    ? filteredSales.map((inv) => (
                        <tr
                          key={inv.id}
                          className="transition-colors hover:bg-white/[0.03]"
                        >
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-[#FF8C00] whitespace-nowrap">
                            {inv.invoiceNumber}
                          </td>
                          <td className="px-4 py-3 font-semibold text-white">{inv.customerName}</td>
                          <td className="px-4 py-3 tabular-nums text-[#A1A1AA]">{inv.customerMobile}</td>
                          <td className="px-4 py-3 text-neutral-200">
                            {inv.productName}
                            {inv.phoneModel ? ` · ${inv.phoneModel}` : ''}
                          </td>
                          <td className="px-4 py-3 text-xs text-[#A1A1AA] whitespace-nowrap">
                            {inv.dateFormatted}
                          </td>
                          <td className="px-4 py-3 text-right font-bold tabular-nums text-white whitespace-nowrap">
                            {formatINR(inv.totalAmount)}
                          </td>
                          <td className="px-4 py-3 text-xs font-medium text-neutral-300 whitespace-nowrap">
                            {inv.paymentMethod}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onOpenSale?.(inv)}
                                title="View & Print"
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-[#050505] px-3 text-xs font-semibold text-white hover:border-[#00BFFF]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>View</span>
                              </button>
                              {canExportPdfShare && (
                                <button
                                  type="button"
                                  onClick={() => void handleDownload(inv)}
                                  title="Download PDF"
                                  aria-label={`Download ${inv.invoiceNumber} PDF`}
                                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#050505] text-[#A1A1AA] hover:border-[#FF8C00] hover:text-white"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    : filteredRepairs.map((bill) => (
                        <tr
                          key={bill.id}
                          className="transition-colors hover:bg-white/[0.03]"
                        >
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-[#00BFFF] whitespace-nowrap">
                            {bill.billNumber}
                          </td>
                          <td className="px-4 py-3 font-semibold text-white">{bill.customerName}</td>
                          <td className="px-4 py-3 tabular-nums text-[#A1A1AA]">{bill.customerMobile}</td>
                          <td className="px-4 py-3 text-neutral-200">
                            {bill.mobileBrand} {bill.mobileModel}
                          </td>
                          <td className="px-4 py-3 text-xs text-[#A1A1AA] whitespace-nowrap">
                            {bill.dateFormatted}
                          </td>
                          <td className="px-4 py-3 text-right font-bold tabular-nums text-white whitespace-nowrap">
                            {formatINR(bill.totalAmount)}
                          </td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                            <span className={bill.remainingBalance > 0 ? 'text-[#FF8C00]' : 'text-neutral-400'}>
                              {formatINR(bill.remainingBalance)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs font-medium text-neutral-300 whitespace-nowrap">
                            {bill.paymentMethod}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => onOpenRepair?.(bill)}
                                title="View & Print"
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/15 bg-[#050505] px-3 text-xs font-semibold text-white hover:border-[#00BFFF]"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>View</span>
                              </button>
                              {canExportPdfShare && (
                                <button
                                  type="button"
                                  onClick={() => void handleDownload(bill)}
                                  title="Download PDF"
                                  aria-label={`Download ${bill.billNumber} PDF`}
                                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#050505] text-[#A1A1AA] hover:border-[#00BFFF] hover:text-white"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List */}
          <div className="space-y-3 md:hidden">
            {mode === 'sale'
              ? filteredSales.map((inv) => (
                  <div
                    key={inv.id}
                    className="rounded-2xl border border-white/10 bg-[#101116] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="font-mono text-xs font-semibold text-[#FF8C00]">
                          {inv.invoiceNumber}
                        </span>
                        <h3 className="mt-0.5 truncate text-base font-bold text-white">
                          {inv.customerName}
                        </h3>
                        <p className="text-xs text-[#A1A1AA]">
                          {inv.customerMobile} · {inv.dateFormatted}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="block text-base font-extrabold tabular-nums text-white">
                          {formatINR(inv.totalAmount)}
                        </span>
                        <span className="block text-xs text-[#A1A1AA]">{inv.paymentMethod}</span>
                      </div>
                    </div>

                    <p className="truncate text-sm text-neutral-300">
                      {inv.productName}
                      {inv.phoneModel ? ` · ${inv.phoneModel}` : ''}
                    </p>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenSale?.(inv)}
                        className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#050505] text-xs font-semibold text-white"
                      >
                        <Eye className="h-4 w-4" />
                        <span>View / Print</span>
                      </button>
                      {canExportPdfShare && (
                        <button
                          type="button"
                          onClick={() => void handleDownload(inv)}
                          aria-label={`Download ${inv.invoiceNumber} PDF`}
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/15 bg-[#050505] px-3 text-xs font-semibold text-[#A1A1AA]"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              : filteredRepairs.map((bill) => (
                  <div
                    key={bill.id}
                    className="rounded-2xl border border-white/10 bg-[#101116] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="font-mono text-xs font-semibold text-[#00BFFF]">
                          {bill.billNumber}
                        </span>
                        <h3 className="mt-0.5 truncate text-base font-bold text-white">
                          {bill.customerName}
                        </h3>
                        <p className="text-xs text-[#A1A1AA]">
                          {bill.customerMobile} · {bill.dateFormatted}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="block text-base font-extrabold tabular-nums text-white">
                          {formatINR(bill.totalAmount)}
                        </span>
                        <span className="block text-xs tabular-nums text-[#FF8C00]">
                          Bal: {formatINR(bill.remainingBalance)}
                        </span>
                      </div>
                    </div>

                    <p className="truncate text-sm text-neutral-300">
                      {bill.mobileBrand} {bill.mobileModel} · {bill.paymentMethod}
                    </p>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onOpenRepair?.(bill)}
                        className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#050505] text-xs font-semibold text-white"
                      >
                        <Eye className="h-4 w-4" />
                        <span>View / Print</span>
                      </button>
                      {canExportPdfShare && (
                        <button
                          type="button"
                          onClick={() => void handleDownload(bill)}
                          aria-label={`Download ${bill.billNumber} PDF`}
                          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/15 bg-[#050505] px-3 text-xs font-semibold text-[#A1A1AA]"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
          </div>
        </>
      )}
    </div>
  );
}
