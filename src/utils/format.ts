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

export function formatPlainIndianNumber(amount: number, decimals = 0): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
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

export function formatDateSlash(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseInputDateToSlash(isoDate: string, fallback: Date): string {
  if (!isoDate) return formatDateSlash(fallback);
  const parts = isoDate.split('-');
  if (parts.length !== 3) return formatDateSlash(fallback);
  const [y, m, d] = parts;
  return `${d}/${m}/${y}`;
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

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = [
  '',
  '',
  'Twenty',
  'Thirty',
  'Forty',
  'Fifty',
  'Sixty',
  'Seventy',
  'Eighty',
  'Ninety',
];

function twoDigitsToWords(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o > 0 ? `${TENS[t]} ${ONES[o]}` : TENS[t];
}

function threeDigitsToWords(n: number): string {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];
  if (h > 0) parts.push(`${ONES[h]} Hundred`);
  if (rem > 0) parts.push(twoDigitsToWords(rem));
  return parts.join(' ');
}

/**
 * Converts a numeric INR amount into Indian Rupees in words.
 * Example: 19200 -> "Nineteen Thousand Two Hundred Rupees Only"
 */
export function numberToIndianWords(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const rounded = Math.round(safe * 100) / 100;
  const whole = Math.floor(rounded);
  const paise = Math.round((rounded - whole) * 100);

  if (whole === 0 && paise === 0) {
    return 'Zero Rupees Only';
  }

  const convertWhole = (num: number): string => {
    if (num === 0) return '';
    const parts: string[] = [];
    const crore = Math.floor(num / 10000000);
    const lakh = Math.floor((num % 10000000) / 100000);
    const thousand = Math.floor((num % 100000) / 1000);
    const rest = num % 1000;

    if (crore > 0) parts.push(`${convertWhole(crore)} Crore`);
    if (lakh > 0) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
    if (thousand > 0) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
    if (rest > 0) parts.push(threeDigitsToWords(rest));
    return parts.join(' ');
  };

  const rupeeWords = whole > 0 ? `${convertWhole(whole)} ${whole === 1 ? 'Rupee' : 'Rupees'}` : '';
  const paiseWords = paise > 0 ? `${twoDigitsToWords(paise)} Paise` : '';

  if (rupeeWords && paiseWords) {
    return `${rupeeWords} and ${paiseWords} Only`;
  }
  return `${rupeeWords || paiseWords} Only`;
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
  lines.push(`BILL OF SUPPLY`);
  lines.push(`Invoice No: ${invoice.invoiceNumber}`);
  lines.push(`Date: ${invoice.dateFormatted}`);
  lines.push(`Customer: ${invoice.customerName}`);
  lines.push(`Mobile: ${invoice.customerMobile}`);
  if (invoice.customerAddress) {
    lines.push(`Address: ${invoice.customerAddress}`);
  }
  lines.push('--------------------------------');

  for (const item of invoice.items) {
    const title = [item.productName, item.phoneModel].filter(Boolean).join(' - ');
    lines.push(`${title} (x${item.qty}): ${formatINR(item.amount)}`);
    if (item.imei) {
      lines.push(`  IMEI: ${item.imei}`);
    }
    lines.push(`  Warranty: ${item.warrantyMonths} ${item.warrantyMonths === 1 ? 'month' : 'months'}`);
  }

  lines.push('--------------------------------');
  lines.push(`Subtotal: ${formatINR(invoice.price)}`);

  if (invoice.discount > 0) {
    lines.push(`Discount: -${formatINR(invoice.discount)}`);
  }

  if (shopSnapshot.gstEnabled && shopSnapshot.gstRate > 0) {
    const gst = calculateGstBreakdown(invoice.totalAmount, shopSnapshot.gstRate);
    lines.push(`Taxable Amount: ${formatINR(gst.taxable, 2)}`);
    lines.push(`CGST (${gst.halfRate}%): ${formatINR(gst.cgst, 2)}`);
    lines.push(`SGST (${gst.halfRate}%): ${formatINR(gst.sgst, 2)}`);
  }

  lines.push(`*Total Amount: ${formatINR(invoice.totalAmount)}*`);
  lines.push(`Received: ${formatINR(invoice.receivedAmount)}`);
  if (invoice.balanceDue > 0) {
    lines.push(`Balance Due: ${formatINR(invoice.balanceDue)}`);
  }
  lines.push(`Payment Method: ${invoice.paymentMethod}`);
  lines.push(`In Words: ${numberToIndianWords(invoice.totalAmount)}`);
  lines.push('--------------------------------');
  lines.push(`Thank you for choosing ${shopSnapshot.shopName || 'F Solution'}!`);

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
  lines.push(`REPAIRING SERVICE BILL`);
  lines.push(`Repair Bill No: ${bill.billNumber}`);
  lines.push(`Date: ${bill.dateFormatted}`);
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
    lines.push(`Taxable Amount: ${formatINR(gst.taxable, 2)}`);
    lines.push(`CGST (${gst.halfRate}%): ${formatINR(gst.cgst, 2)}`);
    lines.push(`SGST (${gst.halfRate}%): ${formatINR(gst.sgst, 2)}`);
  }

  lines.push('--------------------------------');
  lines.push(`*Total Amount: ${formatINR(bill.totalAmount)}*`);
  lines.push(`Advance Paid: ${formatINR(bill.advancePayment)}`);
  lines.push(`*Balance Due: ${formatINR(bill.remainingBalance)}*`);
  lines.push(`Payment Method: ${bill.paymentMethod}`);
  lines.push(`In Words: ${numberToIndianWords(bill.totalAmount)}`);
  lines.push('--------------------------------');
  lines.push(`Thank you for choosing ${shopSnapshot.shopName || 'F Solution'}!`);

  return lines.join('\n');
}
