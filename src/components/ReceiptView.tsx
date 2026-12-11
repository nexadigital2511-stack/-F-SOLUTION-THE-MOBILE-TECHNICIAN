import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  MessageCircle,
  Printer,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ActiveReceipt, RepairBillRecord, SalesInvoiceRecord } from '../types/billing';
import {
  buildRepairBillText,
  buildSalesInvoiceText,
  calculateGstBreakdown,
  formatINR,
} from '../utils/format';
import { downloadRepairBillPdf, downloadSalesInvoicePdf } from '../utils/pdf';

interface ReceiptViewProps {
  activeReceipt: ActiveReceipt;
  onBackToDashboard: () => void;
  onBackToOrigin: () => void;
  onDelete: (kind: 'sale' | 'repair', id: string) => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

export function ReceiptView({
  activeReceipt,
  onBackToDashboard,
  onBackToOrigin,
  onDelete,
  onNotify,
}: ReceiptViewProps) {
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const isSale = activeReceipt.kind === 'sale';
  const record = activeReceipt.record;
  const shop = record.shopSnapshot;
  const logoSrc = shop.customLogoDataUrl || '/logo-small.png';

  const plainText = useMemo(() => {
    return isSale
      ? buildSalesInvoiceText(record as SalesInvoiceRecord)
      : buildRepairBillText(record as RepairBillRecord);
  }, [isSale, record]);

  const whatsappUrl = useMemo(() => {
    return `https://wa.me/91${record.customerMobile}?text=${encodeURIComponent(plainText)}`;
  }, [record.customerMobile, plainText]);

  const gstBreakdown = useMemo(() => {
    if (!shop.gstEnabled || shop.gstRate <= 0) return null;
    return calculateGstBreakdown(record.totalAmount, shop.gstRate);
  }, [shop.gstEnabled, shop.gstRate, record.totalAmount]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plainText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = plainText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    onNotify('Invoice text copied to clipboard');
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPdf = async () => {
    try {
      setDownloadingPdf(true);
      if (isSale) {
        await downloadSalesInvoicePdf(record as SalesInvoiceRecord);
      } else {
        await downloadRepairBillPdf(record as RepairBillRecord);
      }
      onNotify('PDF downloaded');
    } catch {
      onNotify('Could not generate PDF. Please try printing instead.', 'error');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToOrigin}
          className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/15 bg-[#101116] px-4 py-2 text-sm font-semibold text-white transition hover:border-white/30"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2">
          {confirmDelete ? (
            <>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="min-h-[44px] rounded-xl border border-white/15 bg-[#101116] px-3.5 py-2 text-xs font-semibold text-[#A1A1AA] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => onDelete(activeReceipt.kind, record.id)}
                className="min-h-[44px] rounded-xl bg-[#FF4D6D] px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110"
              >
                Confirm delete
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label="Delete bill"
              className="inline-flex min-h-[46px] min-w-[46px] items-center justify-center rounded-xl border border-white/15 bg-[#101116] px-3 text-[#A1A1AA] transition hover:border-[#FF4D6D]/50 hover:text-[#FF4D6D]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Split: Receipt Card + Action Controls */}
      <div className="lg:grid lg:grid-cols-12 lg:items-start lg:gap-8">
        <div className="print-only-container lg:col-span-7 flex flex-col items-center">
          <div className="w-full max-w-[430px]">
            <article className="receipt-paper receipt-font relative rounded-t-md bg-white px-5 pt-6 pb-5 text-neutral-900 shadow-2xl">
              {/* Shop Header */}
              <div className="flex flex-col items-center text-center">
                <img
                  src={logoSrc}
                  alt={shop.shopName}
                  className="receipt-logo-print h-16 w-16 rounded-xl object-contain"
                />
                <h1 className="mt-3 text-lg font-bold tracking-tight text-neutral-950">
                  {shop.shopName || 'F Solution'}
                </h1>
                {shop.shopTagline && (
                  <p className="mt-0.5 text-xs font-medium text-neutral-600">
                    {shop.shopTagline}
                  </p>
                )}
                {shop.shopAddress && (
                  <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-neutral-700">
                    {shop.shopAddress}
                  </p>
                )}
                {shop.shopMobile && (
                  <p className="mt-1 text-xs text-neutral-700">
                    Mobile: {shop.shopMobile}
                  </p>
                )}
                {shop.gstin && (
                  <p className="mt-0.5 text-xs font-semibold text-neutral-900">
                    GSTIN: {shop.gstin}
                  </p>
                )}
              </div>

              <hr className="my-4 border-dashed border-neutral-400" />

              <p className="mb-3 text-center text-xs font-bold tracking-wider uppercase text-neutral-800">
                {isSale ? 'Sales Invoice' : 'Repairing Service Bill'}
              </p>

              {/* Bill & Customer Metadata */}
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between gap-4">
                  <span className="text-neutral-600">{isSale ? 'Invoice No' : 'Repair Bill No'}</span>
                  <span className="font-bold text-neutral-950">
                    {isSale
                      ? (record as SalesInvoiceRecord).invoiceNumber
                      : (record as RepairBillRecord).billNumber}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-neutral-600">Date &amp; Time</span>
                  <span className="text-right font-medium text-neutral-900">{record.dateTimeFormatted}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-neutral-600">Customer</span>
                  <span className="text-right font-semibold text-neutral-950">{record.customerName}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-neutral-600">Mobile</span>
                  <span className="font-medium text-neutral-900">{record.customerMobile}</span>
                </div>
              </div>

              <hr className="my-4 border-dashed border-neutral-400" />

              {/* Template Specific Body */}
              {isSale ? (
                <SalesReceiptBody
                  invoice={record as SalesInvoiceRecord}
                  gstBreakdown={gstBreakdown}
                />
              ) : (
                <RepairReceiptBody
                  bill={record as RepairBillRecord}
                  gstBreakdown={gstBreakdown}
                />
              )}

              <hr className="my-4 border-dashed border-neutral-400" />

              <p className="text-center text-xs font-medium text-neutral-700">
                Thank you for choosing {shop.shopName || 'F Solution'}!
              </p>
            </article>

            {/* Zigzag Torn Bottom Edge */}
            <div className="receipt-zigzag w-full overflow-hidden leading-none" aria-hidden="true">
              <svg
                viewBox="0 0 420 14"
                preserveAspectRatio="none"
                className="block h-3.5 w-full fill-white"
              >
                <polygon points="0,0 10.5,14 21,0 31.5,14 42,0 52.5,14 63,0 73.5,14 84,0 94.5,14 105,0 115.5,14 126,0 136.5,14 147,0 157.5,14 168,0 178.5,14 189,0 199.5,14 210,0 220.5,14 231,0 241.5,14 252,0 262.5,14 273,0 283.5,14 294,0 304.5,14 315,0 325.5,14 336,0 346.5,14 357,0 367.5,14 378,0 388.5,14 399,0 409.5,14 420,0" />
              </svg>
            </div>
          </div>
        </div>

        {/* Action Panel */}
        <div className="no-print mt-6 lg:mt-0 lg:col-span-5 lg:sticky lg:top-8">
          <div className="mx-auto max-w-[430px] lg:max-w-none space-y-3 rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-[#A1A1AA]">
              Share, Export &amp; Print
            </h2>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#25D366] px-5 py-3 text-sm font-bold text-black transition hover:brightness-105 active:scale-[0.98]"
            >
              <MessageCircle className="h-4.5 w-4.5" />
              <span>Send on WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              className="flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-xl brand-orange-gradient px-5 py-3 text-sm font-bold text-white transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
            >
              <Download className="h-4.5 w-4.5" />
              <span>{downloadingPdf ? 'Generating PDF...' : 'Download PDF'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-xl border border-[#00BFFF]/40 bg-[#00BFFF]/10 px-5 py-3 text-sm font-bold text-[#00BFFF] transition hover:bg-[#00BFFF]/20 active:scale-[0.98]"
            >
              <Printer className="h-4.5 w-4.5" />
              <span>Print Invoice</span>
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-xl border border-white/15 bg-[#050505] px-5 py-3 text-sm font-semibold text-white transition hover:border-white/30 active:scale-[0.98]"
            >
              {copied ? (
                <>
                  <Check className="h-4.5 w-4.5 text-[#00BFFF]" />
                  <span className="text-[#00BFFF]">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4.5 w-4.5" />
                  <span>Copy Invoice Text</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onBackToDashboard}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-transparent px-5 py-2.5 text-sm font-medium text-[#A1A1AA] transition hover:bg-white/5 hover:text-white"
            >
              <span>Back to Dashboard</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SalesReceiptBody({
  invoice,
  gstBreakdown,
}: {
  invoice: SalesInvoiceRecord;
  gstBreakdown: ReturnType<typeof calculateGstBreakdown> | null;
}) {
  return (
    <>
      <div className="space-y-2 text-xs">
        <div className="flex justify-between gap-3">
          <span className="font-semibold text-neutral-950">{invoice.productName}</span>
          <span className="font-semibold text-neutral-950 shrink-0">{formatINR(invoice.price)}</span>
        </div>
        {invoice.phoneModel && (
          <p className="text-[11px] text-neutral-700">Model: {invoice.phoneModel}</p>
        )}
        {invoice.imei && (
          <p className="text-[11px] text-neutral-600">IMEI: {invoice.imei}</p>
        )}
        <p className="text-[11px] text-neutral-600">
          Warranty: {invoice.warrantyMonths} {invoice.warrantyMonths === 1 ? 'month' : 'months'}
        </p>

        {invoice.discount > 0 && (
          <div className="flex justify-between gap-3 pt-1">
            <span className="text-neutral-700">Discount</span>
            <span className="font-medium text-neutral-900">-{formatINR(invoice.discount)}</span>
          </div>
        )}
      </div>

      {gstBreakdown && (
        <>
          <hr className="my-4 border-dashed border-neutral-400" />
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-4">
              <span className="text-neutral-600">Taxable Value</span>
              <span className="text-neutral-900">{formatINR(gstBreakdown.taxable, 2)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-neutral-600">CGST ({gstBreakdown.halfRate}%)</span>
              <span className="text-neutral-900">{formatINR(gstBreakdown.cgst, 2)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-neutral-600">SGST ({gstBreakdown.halfRate}%)</span>
              <span className="text-neutral-900">{formatINR(gstBreakdown.sgst, 2)}</span>
            </div>
          </div>
        </>
      )}

      <hr className="my-4 border-dashed border-neutral-400" />

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between gap-4 text-base font-bold text-neutral-950">
          <span>FINAL TOTAL</span>
          <span>{formatINR(invoice.totalAmount)}</span>
        </div>
        <div className="flex justify-between gap-4 text-xs text-neutral-700">
          <span>Payment Method</span>
          <span className="font-semibold text-neutral-900">{invoice.paymentMethod}</span>
        </div>
      </div>
    </>
  );
}

function RepairReceiptBody({
  bill,
  gstBreakdown,
}: {
  bill: RepairBillRecord;
  gstBreakdown: ReturnType<typeof calculateGstBreakdown> | null;
}) {
  return (
    <>
      <div className="space-y-2 text-xs">
        <div>
          <p className="font-semibold text-neutral-950">
            {bill.productName} ({bill.mobileBrand} {bill.mobileModel})
          </p>
          {bill.imei && <p className="mt-0.5 text-[11px] text-neutral-600">IMEI: {bill.imei}</p>}
          <p className="mt-1 text-[11px] text-neutral-700">
            <span className="font-semibold">Complaint:</span> {bill.problemComplaint}
          </p>
          <p className="mt-0.5 text-[11px] text-neutral-700">
            <span className="font-semibold">Repair:</span> {bill.repairingDescription}
          </p>
          {bill.partsUsed && (
            <p className="mt-0.5 text-[11px] text-neutral-700">
              <span className="font-semibold">Parts:</span> {bill.partsUsed}
            </p>
          )}
          <p className="mt-0.5 text-[11px] text-neutral-600">
            Repair Warranty: {bill.warrantyMonths} {bill.warrantyMonths === 1 ? 'month' : 'months'}
          </p>
        </div>

        <div className="pt-2 space-y-1">
          <div className="flex justify-between gap-3">
            <span className="text-neutral-700">Parts Cost</span>
            <span className="font-medium text-neutral-900">{formatINR(bill.partsCost)}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-neutral-700">Labour / Service Charges</span>
            <span className="font-medium text-neutral-900">{formatINR(bill.labourCharges)}</span>
          </div>
          {bill.discount > 0 && (
            <div className="flex justify-between gap-3">
              <span className="text-neutral-700">Discount</span>
              <span className="font-medium text-neutral-900">-{formatINR(bill.discount)}</span>
            </div>
          )}
        </div>
      </div>

      {gstBreakdown && (
        <>
          <hr className="my-4 border-dashed border-neutral-400" />
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between gap-4">
              <span className="text-neutral-600">Taxable Value</span>
              <span className="text-neutral-900">{formatINR(gstBreakdown.taxable, 2)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-neutral-600">CGST ({gstBreakdown.halfRate}%)</span>
              <span className="text-neutral-900">{formatINR(gstBreakdown.cgst, 2)}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-neutral-600">SGST ({gstBreakdown.halfRate}%)</span>
              <span className="text-neutral-900">{formatINR(gstBreakdown.sgst, 2)}</span>
            </div>
          </div>
        </>
      )}

      <hr className="my-4 border-dashed border-neutral-400" />

      <div className="space-y-1.5 text-xs">
        <div className="flex justify-between gap-4 font-semibold text-neutral-900">
          <span>Total Repairing Cost</span>
          <span>{formatINR(bill.totalAmount)}</span>
        </div>
        <div className="flex justify-between gap-4 text-neutral-700">
          <span>Advance Paid</span>
          <span>{formatINR(bill.advancePayment)}</span>
        </div>
        <div className="flex items-baseline justify-between gap-4 pt-1 text-base font-bold text-neutral-950">
          <span>REMAINING BALANCE</span>
          <span>{formatINR(bill.remainingBalance)}</span>
        </div>
        <div className="flex justify-between gap-4 text-neutral-700">
          <span>Payment Method</span>
          <span className="font-semibold text-neutral-900">{bill.paymentMethod}</span>
        </div>
      </div>
    </>
  );
}
