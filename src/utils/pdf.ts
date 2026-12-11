import { jsPDF } from 'jspdf';
import type { RepairBillRecord, SalesInvoiceRecord, ShopSettings } from '../types/billing';
import { calculateGstBreakdown, formatPdfCurrency } from './format';

async function loadImageAsDataUrl(src: string): Promise<string | null> {
  if (!src) return null;
  if (src.startsWith('data:image/')) return src;

  try {
    const res = await fetch(src);
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read logo'));
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

async function addHeaderToPdf(doc: jsPDF, shop: ShopSettings, docTitle: string): Promise<number> {
  const pageW = doc.internal.pageSize.getWidth();
  let y = 14;

  const logoSrc = shop.customLogoDataUrl || '/logo-small.png';
  const logoData = await loadImageAsDataUrl(logoSrc);
  if (logoData) {
    try {
      doc.addImage(logoData, 'PNG', (pageW - 18) / 2, y, 18, 18);
      y += 22;
    } catch {
      // Skip logo if malformed data URL
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(15, 15, 15);
  doc.text(shop.shopName || 'F Solution', pageW / 2, y, { align: 'center' });
  y += 5;

  if (shop.shopTagline) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(85, 85, 85);
    doc.text(shop.shopTagline, pageW / 2, y, { align: 'center' });
    y += 5;
  }

  if (shop.shopAddress) {
    doc.setFontSize(8.5);
    doc.setTextColor(95, 95, 95);
    const addrLines = doc.splitTextToSize(shop.shopAddress, pageW - 40);
    doc.text(addrLines, pageW / 2, y, { align: 'center' });
    y += addrLines.length * 4;
  }

  if (shop.shopMobile) {
    doc.setFontSize(8.5);
    doc.text(`Mobile: ${shop.shopMobile}`, pageW / 2, y, { align: 'center' });
    y += 4.5;
  }

  if (shop.gstin) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 30, 30);
    doc.text(`GSTIN: ${shop.gstin}`, pageW / 2, y, { align: 'center' });
    y += 5;
  }

  y += 2;
  doc.setDrawColor(210, 210, 210);
  doc.line(18, y, pageW - 18, y);
  y += 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(20, 20, 20);
  doc.text(docTitle, pageW / 2, y, { align: 'center' });
  y += 7;

  return y;
}

function drawKeyValueRow(
  doc: jsPDF,
  y: number,
  label: string,
  value: string,
  boldValue = false
): number {
  const pageW = doc.internal.pageSize.getWidth();
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(90, 90, 90);
  doc.text(label, 18, y);

  doc.setFont('helvetica', boldValue ? 'bold' : 'normal');
  doc.setTextColor(15, 15, 15);
  const lines = doc.splitTextToSize(value, pageW - 88);
  doc.text(lines, pageW - 18, y, { align: 'right' });

  return y + Math.max(5.5, lines.length * 4.5);
}

export async function downloadSalesInvoicePdf(invoice: SalesInvoiceRecord): Promise<void> {
  const doc = new jsPDF({ unit: 'mm', format: 'a5' });
  const pageW = doc.internal.pageSize.getWidth();
  let y = await addHeaderToPdf(doc, invoice.shopSnapshot, 'SALES INVOICE');

  y = drawKeyValueRow(doc, y, 'Invoice Number', invoice.invoiceNumber, true);
  y = drawKeyValueRow(doc, y, 'Date & Time', invoice.dateTimeFormatted);
  y = drawKeyValueRow(doc, y, 'Customer Name', invoice.customerName, true);
  y = drawKeyValueRow(doc, y, 'Customer Mobile', invoice.customerMobile);

  y += 2;
  doc.setDrawColor(225, 225, 225);
  doc.line(18, y, pageW - 18, y);
  y += 6;

  y = drawKeyValueRow(doc, y, 'Product', invoice.productName, true);
  if (invoice.phoneModel) {
    y = drawKeyValueRow(doc, y, 'Phone Model', invoice.phoneModel);
  }
  if (invoice.imei) {
    y = drawKeyValueRow(doc, y, 'IMEI Number', invoice.imei);
  }
  y = drawKeyValueRow(
    doc,
    y,
    'Warranty',
    `${invoice.warrantyMonths} ${invoice.warrantyMonths === 1 ? 'month' : 'months'}`
  );

  y += 2;
  doc.line(18, y, pageW - 18, y);
  y += 6;

  y = drawKeyValueRow(doc, y, 'Product Price', formatPdfCurrency(invoice.price));
  if (invoice.discount > 0) {
    y = drawKeyValueRow(doc, y, 'Discount', `-${formatPdfCurrency(invoice.discount)}`);
  }

  if (invoice.shopSnapshot.gstEnabled && invoice.shopSnapshot.gstRate > 0) {
    const gst = calculateGstBreakdown(invoice.totalAmount, invoice.shopSnapshot.gstRate);
    y += 1;
    y = drawKeyValueRow(doc, y, 'Taxable Value', formatPdfCurrency(gst.taxable, 2));
    y = drawKeyValueRow(doc, y, `CGST (${gst.halfRate}%)`, formatPdfCurrency(gst.cgst, 2));
    y = drawKeyValueRow(doc, y, `SGST (${gst.halfRate}%)`, formatPdfCurrency(gst.sgst, 2));
  }

  y += 2;
  doc.setDrawColor(40, 40, 40);
  doc.line(18, y, pageW - 18, y);
  y += 7;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(10, 10, 10);
  doc.text('TOTAL AMOUNT', 18, y);
  doc.text(formatPdfCurrency(invoice.totalAmount), pageW - 18, y, { align: 'right' });
  y += 6.5;

  y = drawKeyValueRow(doc, y, 'Payment Method', invoice.paymentMethod, true);

  y += 6;
  doc.setDrawColor(225, 225, 225);
  doc.line(18, y, pageW - 18, y);
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(95, 95, 95);
  doc.text('Thank you for your business!', pageW / 2, y, { align: 'center' });

  doc.save(`${invoice.invoiceNumber}.pdf`);
}

export async function downloadRepairBillPdf(bill: RepairBillRecord): Promise<void> {
  const doc = new jsPDF({ unit: 'mm', format: 'a5' });
  const pageW = doc.internal.pageSize.getWidth();
  let y = await addHeaderToPdf(doc, bill.shopSnapshot, 'REPAIRING SERVICE BILL');

  y = drawKeyValueRow(doc, y, 'Repair Bill No', bill.billNumber, true);
  y = drawKeyValueRow(doc, y, 'Date & Time', bill.dateTimeFormatted);
  y = drawKeyValueRow(doc, y, 'Customer Name', bill.customerName, true);
  y = drawKeyValueRow(doc, y, 'Customer Mobile', bill.customerMobile);

  y += 2;
  doc.setDrawColor(225, 225, 225);
  doc.line(18, y, pageW - 18, y);
  y += 6;

  y = drawKeyValueRow(doc, y, 'Product', bill.productName, true);
  y = drawKeyValueRow(doc, y, 'Device', `${bill.mobileBrand} ${bill.mobileModel}`.trim());
  if (bill.imei) {
    y = drawKeyValueRow(doc, y, 'IMEI Number', bill.imei);
  }
  y = drawKeyValueRow(doc, y, 'Complaint', bill.problemComplaint);
  y = drawKeyValueRow(doc, y, 'Repair Work', bill.repairingDescription);
  if (bill.partsUsed) {
    y = drawKeyValueRow(doc, y, 'Parts Used', bill.partsUsed);
  }
  y = drawKeyValueRow(
    doc,
    y,
    'Repair Warranty',
    `${bill.warrantyMonths} ${bill.warrantyMonths === 1 ? 'month' : 'months'}`
  );

  y += 2;
  doc.line(18, y, pageW - 18, y);
  y += 6;

  y = drawKeyValueRow(doc, y, 'Parts Cost', formatPdfCurrency(bill.partsCost));
  y = drawKeyValueRow(doc, y, 'Labour / Service', formatPdfCurrency(bill.labourCharges));
  y = drawKeyValueRow(doc, y, 'Subtotal', formatPdfCurrency(bill.subtotalCost));
  if (bill.discount > 0) {
    y = drawKeyValueRow(doc, y, 'Discount', `-${formatPdfCurrency(bill.discount)}`);
  }

  if (bill.shopSnapshot.gstEnabled && bill.shopSnapshot.gstRate > 0) {
    const gst = calculateGstBreakdown(bill.totalAmount, bill.shopSnapshot.gstRate);
    y += 1;
    y = drawKeyValueRow(doc, y, 'Taxable Value', formatPdfCurrency(gst.taxable, 2));
    y = drawKeyValueRow(doc, y, `CGST (${gst.halfRate}%)`, formatPdfCurrency(gst.cgst, 2));
    y = drawKeyValueRow(doc, y, `SGST (${gst.halfRate}%)`, formatPdfCurrency(gst.sgst, 2));
  }

  y += 2;
  doc.setDrawColor(40, 40, 40);
  doc.line(18, y, pageW - 18, y);
  y += 7;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(10, 10, 10);
  doc.text('TOTAL REPAIRING COST', 18, y);
  doc.text(formatPdfCurrency(bill.totalAmount), pageW - 18, y, { align: 'right' });
  y += 6;

  y = drawKeyValueRow(doc, y, 'Advance Payment', formatPdfCurrency(bill.advancePayment));
  y = drawKeyValueRow(doc, y, 'Remaining Balance', formatPdfCurrency(bill.remainingBalance), true);
  y = drawKeyValueRow(doc, y, 'Payment Method', bill.paymentMethod, true);

  y += 5;
  doc.setDrawColor(225, 225, 225);
  doc.line(18, y, pageW - 18, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(95, 95, 95);
  doc.text('Thank you for choosing F Solution!', pageW / 2, y, { align: 'center' });

  doc.save(`${bill.billNumber}.pdf`);
}
