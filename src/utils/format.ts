import type { RepairBillRecord, SalesInvoiceRecord } from '../types/billing';

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatINR(amount: number, decimals = 0): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
  return `₹${formatted}`;
}

export function formatPdfCurrency(amount: number, decimals = 0): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
  return `Rs. ${formatted}`;
}

export function formatDateDDMMMYYYY(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTHS_SHORT[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

export function formatDateTime(date: Date): string {
  const datePart = formatDateDDMMMYYYY(date);
  const timePart = date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart}, ${timePart.toUpperCase()}`;
}

export function calculateGstBreakdown(total: number, ratePercent: number) {
  const safeTotal = Math.max(0, total);
  const safeRate = Math.max(0, ratePercent);
  const taxable = safeTotal / (1 + safeRate / 100);
  const totalTax = safeTotal - taxable;
  const halfRate = safeRate / 2;
  const cgst = totalTax / 2;
  const sgst = totalTax / 2;

  return {
    taxable,
    cgst,
    sgst,
    halfRate,
    totalTax,
  };
}

export function buildSalesInvoiceText(invoice: SalesInvoiceRecord): string {
  const { shopSnapshot } = invoice;
  const lines: string[] = [];

  lines.push(`*${shopSnapshot.shopName || 'F Solution'}*`);
  if (shopSnapshot.shopTagline) {
    lines.push(shopSnapshot.shopTagline);
  }
  if (shopSnapshot.shopAddress) {
    lines.push(shopSnapshot.shopAddress);
  }
  if (shopSnapshot.shopMobile) {
    lines.push(`Phone: ${shopSnapshot.shopMobile}`);
  }
  if (shopSnapshot.gstin) {
    lines.push(`GSTIN: ${shopSnapshot.gstin}`);
  }

  lines.push('--------------------------------');
  lines.push(`Invoice No: ${invoice.invoiceNumber}`);
  lines.push(`Date: ${invoice.dateTimeFormatted}`);
  lines.push(`Customer: ${invoice.customerName}`);
  lines.push(`Mobile: ${invoice.customerMobile}`);
  lines.push('--------------------------------');
  lines.push(`Product: ${invoice.productName}`);
  if (invoice.phoneModel) {
    lines.push(`Model: ${invoice.phoneModel}`);
  }
  if (invoice.imei) {
    lines.push(`IMEI: ${invoice.imei}`);
  }
  lines.push(`Warranty: ${invoice.warrantyMonths} ${invoice.warrantyMonths === 1 ? 'month' : 'months'}`);
  lines.push(`Price: ${formatINR(invoice.price)}`);

  if (invoice.discount > 0) {
    lines.push(`Discount: -${formatINR(invoice.discount)}`);
  }

  if (shopSnapshot.gstEnabled && shopSnapshot.gstRate > 0) {
    const gst = calculateGstBreakdown(invoice.totalAmount, shopSnapshot.gstRate);
    lines.push('--------------------------------');
    lines.push(`Taxable Value: ${formatINR(gst.taxable, 2)}`);
    lines.push(`CGST (${gst.halfRate}%): ${formatINR(gst.cgst, 2)}`);
    lines.push(`SGST (${gst.halfRate}%): ${formatINR(gst.sgst, 2)}`);
  }

  lines.push('--------------------------------');
  lines.push(`*Total Amount: ${formatINR(invoice.totalAmount)}*`);
  lines.push(`Payment Method: ${invoice.paymentMethod}`);
  lines.push('--------------------------------');
  lines.push('Thank you for choosing F Solution!');

  return lines.join('\n');
}

export function buildRepairBillText(bill: RepairBillRecord): string {
  const { shopSnapshot } = bill;
  const lines: string[] = [];

  lines.push(`*${shopSnapshot.shopName || 'F Solution'}*`);
  if (shopSnapshot.shopTagline) {
    lines.push(shopSnapshot.shopTagline);
  }
  if (shopSnapshot.shopAddress) {
    lines.push(shopSnapshot.shopAddress);
  }
  if (shopSnapshot.shopMobile) {
    lines.push(`Phone: ${shopSnapshot.shopMobile}`);
  }
  if (shopSnapshot.gstin) {
    lines.push(`GSTIN: ${shopSnapshot.gstin}`);
  }

  lines.push('--------------------------------');
  lines.push(`Repair Bill No: ${bill.billNumber}`);
  lines.push(`Date: ${bill.dateTimeFormatted}`);
  lines.push(`Customer: ${bill.customerName}`);
  lines.push(`Mobile: ${bill.customerMobile}`);
  lines.push('--------------------------------');
  lines.push(`Device: ${bill.productName} (${bill.mobileBrand} ${bill.mobileModel})`);
  if (bill.imei) {
    lines.push(`IMEI: ${bill.imei}`);
  }
  lines.push(`Complaint: ${bill.problemComplaint}`);
  lines.push(`Repair Work: ${bill.repairingDescription}`);
  if (bill.partsUsed) {
    lines.push(`Parts Used: ${bill.partsUsed}`);
  }
  lines.push(`Parts Cost: ${formatINR(bill.partsCost)}`);
  lines.push(`Labour / Service: ${formatINR(bill.labourCharges)}`);
  lines.push(`Repair Warranty: ${bill.warrantyMonths} ${bill.warrantyMonths === 1 ? 'month' : 'months'}`);

  if (bill.discount > 0) {
    lines.push(`Discount: -${formatINR(bill.discount)}`);
  }

  if (shopSnapshot.gstEnabled && shopSnapshot.gstRate > 0) {
    const gst = calculateGstBreakdown(bill.totalAmount, shopSnapshot.gstRate);
    lines.push('--------------------------------');
    lines.push(`Taxable Value: ${formatINR(gst.taxable, 2)}`);
    lines.push(`CGST (${gst.halfRate}%): ${formatINR(gst.cgst, 2)}`);
    lines.push(`SGST (${gst.halfRate}%): ${formatINR(gst.sgst, 2)}`);
  }

  lines.push('--------------------------------');
  lines.push(`*Total Cost: ${formatINR(bill.totalAmount)}*`);
  lines.push(`Advance Paid: ${formatINR(bill.advancePayment)}`);
  lines.push(`*Remaining Balance: ${formatINR(bill.remainingBalance)}*`);
  lines.push(`Payment Method: ${bill.paymentMethod}`);
  lines.push('--------------------------------');
  lines.push('Thank you for choosing F Solution!');

  return lines.join('\n');
}
