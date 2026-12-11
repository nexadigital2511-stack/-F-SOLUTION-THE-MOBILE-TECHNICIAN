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
  formatDateSlash,
  formatINR,
  formatPlainIndianNumber,
  numberToIndianWords,
} from '../utils/format';
import { downloadRepairBillPdf, downloadSalesInvoicePdf } from '../utils/pdf';

interface ReceiptViewProps {
  activeReceipt: ActiveReceipt;
  canExportPdfShare?: boolean;
  canDelete?: boolean;
  onBackToDashboard: () => void;
  onBackToOrigin: () => void;
  onDelete: (kind: 'sale' | 'repair', id: string) => void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

export function ReceiptView({
  activeReceipt,
  canExportPdfShare = true,
  canDelete = true,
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

  const invoiceDateSlash = useMemo(() => {
    return formatDateSlash(new Date(record.createdAt));
  }, [record.createdAt]);

  const termsList = useMemo(() => {
    return record.termsAndConditions
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  }, [record.termsAndConditions]);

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
      onNotify('A4 PDF downloaded');
    } catch {
      onNotify('Could not generate PDF. Please try printing instead.', 'error');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const saleRecord = isSale ? (record as SalesInvoiceRecord) : null;
  const repairRecord = !isSale ? (record as RepairBillRecord) : null;

  const ownerAndAddress = [
    shop.ownerName ? `By ${shop.ownerName}` : '',
    shop.shopAddress,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="space-y-6">
      {/* Top Action Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToOrigin}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-[#101116] px-4 py-2 text-sm font-semibold text-white transition hover:border-white/30"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={onBackToDashboard}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/10 bg-[#101116] px-4 py-2 text-xs font-semibold text-[#A1A1AA] transition hover:text-white"
          >
            <span>Back to Dashboard</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canExportPdfShare && (
            <>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#25D366] px-4 py-2 text-xs sm:text-sm font-bold text-black transition hover:brightness-105"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Send on WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={downloadingPdf}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl brand-orange-gradient px-4 py-2 text-xs sm:text-sm font-bold text-white transition hover:brightness-110 disabled:opacity-60"
              >
                <Download className="h-4 w-4" />
                <span>{downloadingPdf ? 'Generating...' : 'Download PDF'}</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#00BFFF]/40 bg-[#00BFFF]/10 px-4 py-2 text-xs sm:text-sm font-bold text-[#00BFFF] transition hover:bg-[#00BFFF]/20"
              >
                <Printer className="h-4 w-4" />
                <span>Print</span>
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-[#101116] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white transition hover:border-white/30"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-[#00BFFF]" />
                    <span className="text-[#00BFFF]">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copy Text</span>
                  </>
                )}
              </button>
            </>
          )}

          {canDelete && (
            confirmDelete ? (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[44px] rounded-xl border border-white/15 bg-[#101116] px-3 py-2 text-xs font-semibold text-[#A1A1AA] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(activeReceipt.kind, record.id)}
                  className="min-h-[44px] rounded-xl bg-[#FF4D6D] px-3.5 py-2 text-xs font-semibold text-white hover:brightness-110"
                >
                  Confirm Delete
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label="Delete invoice"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/15 bg-[#101116] px-3 text-[#A1A1AA] transition hover:border-[#FF4D6D]/50 hover:text-[#FF4D6D]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )
          )}
        </div>
      </div>

      {/* White A4 Professional Invoice Document */}
      <div className="print-only-container flex justify-center">
        <article className="a4-invoice-sheet w-full max-w-[820px] bg-white text-[#111111] p-5 sm:p-10 shadow-2xl border border-neutral-300">
          {/* 1. Top Bill Label & Original Stamp */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[11px] font-bold tracking-wider uppercase text-neutral-700">
              {isSale ? 'BILL OF SUPPLY' : 'REPAIRING SERVICE BILL'}
            </span>
            <span className="border border-neutral-400 px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase text-neutral-600">
              ORIGINAL FOR RECIPIENT
            </span>
          </div>

          {/* 2. Shop Logo & Shop Identity Header */}
          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-5">
            <img
              src={logoSrc}
              alt={shop.shopName || 'F Solution'}
              className="invoice-logo-img h-20 w-20 rounded-full object-contain border border-neutral-200 bg-black shrink-0"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight uppercase text-black">
                {shop.shopName || 'F SOLUTION'}
              </h1>
              {shop.shopTagline && (
                <p className="text-xs font-semibold uppercase tracking-wide text-neutral-600">
                  {shop.shopTagline}
                </p>
              )}
              {ownerAndAddress && (
                <p className="text-xs leading-relaxed text-neutral-800 whitespace-pre-line">
                  {ownerAndAddress}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 pt-0.5 text-xs text-neutral-800">
                {shop.shopMobile && (
                  <span>
                    <strong className="font-semibold text-black">Mobile:</strong> {shop.shopMobile}
                  </span>
                )}
                {shop.gstin && (
                  <span>
                    <strong className="font-semibold text-black">GSTIN:</strong> {shop.gstin}
                  </span>
                )}
                {shop.panNumber && (
                  <span>
                    <strong className="font-semibold text-black">PAN Number:</strong> {shop.panNumber}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 3. Bold Black Top Border + Light-Grey Invoice Info Bar */}
          <div className="mt-5 border-t-[4px] border-black bg-[#E5E7EB] px-4 py-2.5">
            <div className="grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-3 sm:gap-4">
              <div>
                <span className="font-bold text-black">
                  {isSale ? 'Invoice No.:' : 'Repair Bill No.:'}
                </span>{' '}
                <span className="font-semibold text-neutral-900 tabular-nums">
                  {saleRecord ? saleRecord.invoiceNumber : repairRecord?.billNumber}
                </span>
              </div>
              <div className="sm:text-center">
                <span className="font-bold text-black">
                  {isSale ? 'Invoice Date:' : 'Bill Date:'}
                </span>{' '}
                <span className="font-medium text-neutral-900 tabular-nums">{invoiceDateSlash}</span>
              </div>
              <div className="sm:text-right">
                <span className="font-bold text-black">Due Date:</span>{' '}
                <span className="font-medium text-neutral-900 tabular-nums">
                  {record.dueDateFormatted}
                </span>
              </div>
            </div>
          </div>

          {/* 4. Two-Column Customer / Shipping or Device Info */}
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-700">
                BILL TO
              </p>
              <p className="mt-1 text-sm font-bold text-black">{record.customerName}</p>
              {record.customerAddress && (
                <p className="mt-0.5 text-xs text-neutral-700 whitespace-pre-line">
                  {record.customerAddress}
                </p>
              )}
              <p className="mt-0.5 text-xs text-neutral-700 tabular-nums">
                Mobile: {record.customerMobile}
              </p>
            </div>

            {saleRecord ? (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-700">
                  SHIP TO
                </p>
                <p className="mt-1 text-sm font-bold text-black">
                  {saleRecord.shipToName || saleRecord.customerName}
                </p>
                {(saleRecord.shipToAddress || saleRecord.customerAddress) && (
                  <p className="mt-0.5 text-xs text-neutral-700 whitespace-pre-line">
                    {saleRecord.shipToAddress || saleRecord.customerAddress}
                  </p>
                )}
              </div>
            ) : repairRecord ? (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-700">
                  DEVICE DETAILS
                </p>
                <p className="mt-1 text-sm font-bold text-black">
                  {repairRecord.mobileBrand} {repairRecord.mobileModel}
                </p>
                <p className="mt-0.5 text-xs text-neutral-700">
                  Product: {repairRecord.productName}
                </p>
                {repairRecord.imei && (
                  <p className="mt-0.5 text-xs text-neutral-700 tabular-nums">
                    IMEI: {repairRecord.imei}
                  </p>
                )}
                <p className="mt-0.5 text-xs text-neutral-700">
                  Repair Warranty: {repairRecord.warrantyMonths}{' '}
                  {repairRecord.warrantyMonths === 1 ? 'Month' : 'Months'}
                </p>
              </div>
            ) : null}
          </div>

          {/* 5. Items Table */}
          <div className="mt-6 overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-t-2 border-b border-black text-[11px] font-bold uppercase tracking-wider text-black">
                  <th className="py-2.5 pr-3">ITEMS</th>
                  <th className="py-2.5 px-2 text-right whitespace-nowrap w-20">QTY.</th>
                  <th className="py-2.5 px-2 text-right whitespace-nowrap w-28">RATE</th>
                  <th className="py-2.5 pl-2 text-right whitespace-nowrap w-28">AMOUNT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 text-xs">
                {saleRecord ? (
                  saleRecord.items.map((item) => (
                    <tr key={item.id} className="align-top">
                      <td className="py-3 pr-3">
                        <p className="font-semibold uppercase text-black">
                          {[item.productName, item.phoneModel].filter(Boolean).join(' - ')}
                        </p>
                        {item.imei && (
                          <p className="mt-0.5 text-[11px] text-neutral-600 tabular-nums">
                            IMEI: {item.imei}
                          </p>
                        )}
                        <p className="mt-0.5 text-[11px] text-neutral-600">
                          Warranty: {item.warrantyMonths}{' '}
                          {item.warrantyMonths === 1 ? 'Month' : 'Months'}
                        </p>
                      </td>
                      <td className="py-3 px-2 text-right text-neutral-800 tabular-nums whitespace-nowrap">
                        {item.qty} PCS
                      </td>
                      <td className="py-3 px-2 text-right text-neutral-800 tabular-nums whitespace-nowrap">
                        {formatPlainIndianNumber(item.rate)}
                      </td>
                      <td className="py-3 pl-2 text-right font-semibold text-black tabular-nums whitespace-nowrap">
                        {formatPlainIndianNumber(item.amount)}
                      </td>
                    </tr>
                  ))
                ) : repairRecord ? (
                  <>
                    {(repairRecord.partsCost > 0 || repairRecord.partsUsed) && (
                      <tr className="align-top">
                        <td className="py-3 pr-3">
                          <p className="font-semibold uppercase text-black">
                            PARTS &amp; COMPONENTS
                          </p>
                          <p className="mt-0.5 text-[11px] text-neutral-700">
                            Parts Used: {repairRecord.partsUsed || 'Replacement Parts'}
                          </p>
                        </td>
                        <td className="py-3 px-2 text-right text-neutral-800 tabular-nums whitespace-nowrap">
                          1 PCS
                        </td>
                        <td className="py-3 px-2 text-right text-neutral-800 tabular-nums whitespace-nowrap">
                          {formatPlainIndianNumber(repairRecord.partsCost)}
                        </td>
                        <td className="py-3 pl-2 text-right font-semibold text-black tabular-nums whitespace-nowrap">
                          {formatPlainIndianNumber(repairRecord.partsCost)}
                        </td>
                      </tr>
                    )}
                    <tr className="align-top">
                      <td className="py-3 pr-3">
                        <p className="font-semibold uppercase text-black">
                          REPAIRING / SERVICE CHARGES
                        </p>
                        <p className="mt-0.5 text-[11px] text-neutral-700">
                          Complaint: {repairRecord.problemComplaint}
                        </p>
                        <p className="mt-0.5 text-[11px] text-neutral-700">
                          Work Done: {repairRecord.repairingDescription}
                        </p>
                      </td>
                      <td className="py-3 px-2 text-right text-neutral-800 tabular-nums whitespace-nowrap">
                        1 SRV
                      </td>
                      <td className="py-3 px-2 text-right text-neutral-800 tabular-nums whitespace-nowrap">
                        {formatPlainIndianNumber(repairRecord.labourCharges)}
                      </td>
                      <td className="py-3 pl-2 text-right font-semibold text-black tabular-nums whitespace-nowrap">
                        {formatPlainIndianNumber(repairRecord.labourCharges)}
                      </td>
                    </tr>
                  </>
                ) : null}
              </tbody>
            </table>
          </div>

          {/* Open Body Spacer matching reference accounting layout */}
          <div className="min-h-[70px] sm:min-h-[110px]" />

          {/* 6. Subtotal Bar */}
          <div className="border-t-[1.5px] border-b-[1.5px] border-black py-2 text-xs font-bold text-black">
            <div className="grid grid-cols-12 items-center">
              <div className="col-span-6">SUBTOTAL</div>
              <div className="col-span-2 text-right tabular-nums">
                {saleRecord
                  ? saleRecord.items.reduce((s, i) => s + i.qty, 0)
                  : repairRecord && (repairRecord.partsCost > 0 || repairRecord.partsUsed)
                    ? 2
                    : 1}
              </div>
              <div className="col-span-4 text-right tabular-nums">
                {formatINR(saleRecord ? saleRecord.price : repairRecord?.subtotalCost || 0)}
              </div>
            </div>
          </div>

          {/* 7. Bottom Split: Terms & Conditions (Left) + Totals, Words & Signature (Right) */}
          <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-12">
            {/* Left: Terms & Conditions */}
            <div className="md:col-span-7">
              <p className="text-[11px] font-bold uppercase tracking-wide text-black">
                TERMS AND CONDITIONS
              </p>
              <ol className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-neutral-800">
                {termsList.map((line, i) => {
                  const cleaned = line.replace(/^\d+[.)]\s*/, '');
                  return (
                    <li key={i}>
                      {i + 1}. {cleaned}
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Right: Totals, Words, Signatory */}
            <div className="md:col-span-5">
              <div className="space-y-1.5 text-xs">
                {record.discount > 0 && (
                  <div className="flex items-center justify-between gap-4 text-neutral-800">
                    <span>DISCOUNT</span>
                    <span className="tabular-nums font-medium">
                      -{formatINR(record.discount)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-4 text-neutral-800">
                  <span>TAXABLE AMOUNT</span>
                  <span className="tabular-nums font-medium">
                    {gstBreakdown
                      ? formatINR(gstBreakdown.taxable, 2)
                      : formatINR(record.totalAmount)}
                  </span>
                </div>

                {gstBreakdown && (
                  <>
                    <div className="flex items-center justify-between gap-4 text-neutral-800">
                      <span>CGST ({gstBreakdown.halfRate}%)</span>
                      <span className="tabular-nums">{formatINR(gstBreakdown.cgst, 2)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4 text-neutral-800">
                      <span>SGST ({gstBreakdown.halfRate}%)</span>
                      <span className="tabular-nums">{formatINR(gstBreakdown.sgst, 2)}</span>
                    </div>
                  </>
                )}

                <div className="flex items-center justify-between gap-4 border-t border-b border-neutral-300 py-1.5 text-sm font-bold text-black">
                  <span>TOTAL AMOUNT</span>
                  <span className="tabular-nums">{formatINR(record.totalAmount)}</span>
                </div>

                <div className="flex items-center justify-between gap-4 text-neutral-700">
                  <span>{isSale ? 'Received Amount' : 'Advance Received'}</span>
                  <span className="tabular-nums font-medium">
                    {formatINR(
                      saleRecord
                        ? saleRecord.receivedAmount
                        : repairRecord?.advancePayment || 0
                    )}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 text-neutral-900 font-semibold">
                  <span>{isSale ? 'Balance Due' : 'Remaining Balance'}</span>
                  <span className="tabular-nums">
                    {formatINR(
                      saleRecord
                        ? saleRecord.balanceDue
                        : repairRecord?.remainingBalance || 0
                    )}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-4 text-neutral-600 text-[11px]">
                  <span>Payment Mode</span>
                  <span className="font-semibold text-neutral-900">{record.paymentMethod}</span>
                </div>
              </div>

              {/* Amount in Words */}
              <div className="mt-4 text-right">
                <p className="text-[11px] font-bold text-black">Total Amount (in words)</p>
                <p className="mt-0.5 text-xs leading-snug text-neutral-800">
                  {numberToIndianWords(record.totalAmount)}
                </p>
              </div>

              {/* Authorised Signatory */}
              <div className="mt-7 text-right">
                {shop.signatureDataUrl ? (
                  <img
                    src={shop.signatureDataUrl}
                    alt="Authorised signature"
                    className="ml-auto mb-1.5 h-12 max-w-[160px] object-contain"
                  />
                ) : (
                  <div className="h-8" aria-hidden="true" />
                )}
                <p className="text-[11px] font-bold uppercase text-black">
                  AUTHORISED SIGNATORY FOR
                </p>
                <p className="mt-0.5 text-xs uppercase text-neutral-700">
                  {shop.shopName || 'F SOLUTION'}
                </p>
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
