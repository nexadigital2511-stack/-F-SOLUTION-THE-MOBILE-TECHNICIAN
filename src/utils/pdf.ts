import { jsPDF } from 'jspdf';
import type { RepairBillRecord, SalesInvoiceRecord, ShopSettings } from '../types/billing';
import {
  calculateGstBreakdown,
  formatDateSlash,
  formatPdfCurrency,
  formatPlainIndianNumber,
  numberToIndianWords,
} from './format';

async function loadImageAsDataUrl(src: string): Promise<string | null> {
  if (!src) return null;
  if (src.startsWith('data:image/')) return src;

  try {
    const res = await fetch(src);
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to load image'));
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

interface PdfTableRow {
  title: string;
  sublines: string[];
  qty: string;
  rate: string;
  amount: string;
}

async function renderA4Document(params: {
  docLabel: string;
  numberLabel: string;
  billNumber: string;
  dateLabel: string;
  dateValue: string;
  dueDateValue: string;
  customerName: string;
  customerAddress: string;
  customerMobile: string;
  rightBoxTitle: string;
  rightBoxLines: string[];
  rows: PdfTableRow[];
  subtotalQty: number;
  subtotalAmount: number;
  discount: number;
  totalAmount: number;
  receivedLabel: string;
  receivedAmount: number;
  balanceLabel: string;
  balanceAmount: number;
  paymentMethod: string;
  termsAndConditions: string;
  shop: ShopSettings;
  fileName: string;
}): Promise<void> {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth(); // 210
  const pageH = doc.internal.pageSize.getHeight(); // 297
  const marginX = 14;
  const contentW = pageW - marginX * 2; // 182mm

  let y = 14;

  // 1. BILL OF SUPPLY + ORIGINAL FOR RECIPIENT
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(60, 60, 60);
  doc.text(params.docLabel, marginX, y);
  const labelW = doc.getTextWidth(params.docLabel);

  doc.setDrawColor(160, 160, 160);
  doc.setLineWidth(0.25);
  doc.rect(marginX + labelW + 3, y - 3.6, 40, 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(80, 80, 80);
  doc.text('ORIGINAL FOR RECIPIENT', marginX + labelW + 23, y - 0.3, { align: 'center' });
  y += 6;

  // 2. Shop Logo (left) + Shop Info (right)
  const logoData = await loadImageAsDataUrl(params.shop.customLogoDataUrl || '/logo-small.png');
  const logoSize = 20;
  let textX = marginX;
  let textW = contentW;

  if (logoData) {
    try {
      doc.addImage(logoData, 'PNG', marginX, y, logoSize, logoSize);
      textX = marginX + logoSize + 5;
      textW = contentW - logoSize - 5;
    } catch {
      // Skip logo if malformed
    }
  }

  let headerTextY = y + 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(10, 10, 10);
  doc.text((params.shop.shopName || 'F SOLUTION').toUpperCase(), textX, headerTextY);
  headerTextY += 5;

  if (params.shop.shopTagline) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(85, 85, 85);
    doc.text(params.shop.shopTagline.toUpperCase(), textX, headerTextY);
    headerTextY += 4.2;
  }

  const ownerAddr = [
    params.shop.ownerName ? `By ${params.shop.ownerName}` : '',
    params.shop.shopAddress,
  ]
    .filter(Boolean)
    .join(' ');

  if (ownerAddr) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(45, 45, 45);
    const addrLines = doc.splitTextToSize(ownerAddr, textW);
    doc.text(addrLines, textX, headerTextY);
    headerTextY += addrLines.length * 3.8;
  }

  const contactBits: string[] = [];
  if (params.shop.shopMobile) contactBits.push(`Mobile: ${params.shop.shopMobile}`);
  if (params.shop.gstin) contactBits.push(`GSTIN: ${params.shop.gstin}`);
  if (params.shop.panNumber) contactBits.push(`PAN Number: ${params.shop.panNumber}`);

  if (contactBits.length > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(35, 35, 35);
    const contactLine = doc.splitTextToSize(contactBits.join('     '), textW);
    doc.text(contactLine, textX, headerTextY);
    headerTextY += contactLine.length * 3.8;
  }

  y = Math.max(y + logoSize + 4, headerTextY + 3);

  // 3. Bold Black Line + Grey Info Bar
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(1.2);
  doc.line(marginX, y, pageW - marginX, y);
  y += 0.6;

  doc.setFillColor(229, 231, 235);
  doc.rect(marginX, y, contentW, 8.5, 'F');

  doc.setFontSize(8.5);
  doc.setTextColor(15, 15, 15);
  doc.setFont('helvetica', 'bold');
  doc.text(`${params.numberLabel} ${params.billNumber}`, marginX + 3, y + 5.5);
  doc.text(`${params.dateLabel} ${params.dateValue}`, marginX + contentW * 0.42, y + 5.5);
  doc.text(`Due Date: ${params.dueDateValue}`, pageW - marginX - 3, y + 5.5, { align: 'right' });
  y += 14;

  // 4. Two-Column Bill To / Right Box
  const colMid = marginX + contentW * 0.52;
  let leftY = y;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(75, 75, 75);
  doc.text('BILL TO', marginX, leftY);
  leftY += 4.5;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(10, 10, 10);
  doc.text(params.customerName, marginX, leftY);
  leftY += 4.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(50, 50, 50);
  if (params.customerAddress) {
    const cAddr = doc.splitTextToSize(params.customerAddress, contentW * 0.46);
    doc.text(cAddr, marginX, leftY);
    leftY += cAddr.length * 3.8;
  }
  doc.text(`Mobile: ${params.customerMobile}`, marginX, leftY);
  leftY += 4.5;

  let rightY = y;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(75, 75, 75);
  doc.text(params.rightBoxTitle, colMid, rightY);
  rightY += 4.5;

  params.rightBoxLines.forEach((line, idx) => {
    doc.setFont('helvetica', idx === 0 ? 'bold' : 'normal');
    doc.setFontSize(idx === 0 ? 10 : 8.5);
    doc.setTextColor(idx === 0 ? 10 : 50, idx === 0 ? 10 : 50, idx === 0 ? 10 : 50);
    const wrapped = doc.splitTextToSize(line, contentW * 0.46);
    doc.text(wrapped, colMid, rightY);
    rightY += wrapped.length * 4;
  });

  y = Math.max(leftY, rightY) + 6;

  // 5. Table Header helper (reused on page breaks!)
  const drawTableHeader = (startY: number): number => {
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.7);
    doc.line(marginX, startY, pageW - marginX, startY);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(10, 10, 10);
    doc.text('ITEMS', marginX + 1, startY + 5);
    doc.text('QTY.', marginX + contentW * 0.64, startY + 5, { align: 'right' });
    doc.text('RATE', marginX + contentW * 0.82, startY + 5, { align: 'right' });
    doc.text('AMOUNT', pageW - marginX - 1, startY + 5, { align: 'right' });

    doc.setLineWidth(0.35);
    doc.line(marginX, startY + 7.5, pageW - marginX, startY + 7.5);
    return startY + 12;
  };

  y = drawTableHeader(y);

  // Render rows with automatic page breaks
  for (const row of params.rows) {
    const titleLines = doc.splitTextToSize(row.title.toUpperCase(), contentW * 0.54);
    const subWrapped = row.sublines.flatMap((s) => doc.splitTextToSize(s, contentW * 0.54));
    const rowHeight = titleLines.length * 4.2 + subWrapped.length * 3.8 + 4;

    if (y + rowHeight > pageH - 65) {
      doc.addPage();
      y = 18;
      y = drawTableHeader(y);
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(10, 10, 10);
    doc.text(titleLines, marginX + 1, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(row.qty, marginX + contentW * 0.64, y, { align: 'right' });
    doc.text(row.rate, marginX + contentW * 0.82, y, { align: 'right' });

    doc.setFont('helvetica', 'bold');
    doc.text(row.amount, pageW - marginX - 1, y, { align: 'right' });

    let subY = y + titleLines.length * 4.2;
    if (subWrapped.length > 0) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(85, 85, 85);
      doc.text(subWrapped, marginX + 1, subY);
      subY += subWrapped.length * 3.8;
    }

    y = subY + 2.5;
    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.2);
    doc.line(marginX, y, pageW - marginX, y);
    y += 4;
  }

  // Ensure bottom summary block fits on current page cleanly
  const gstEnabled = params.shop.gstEnabled && params.shop.gstRate > 0;
  const gst = gstEnabled ? calculateGstBreakdown(params.totalAmount, params.shop.gstRate) : null;
  const termsLines = params.termsAndConditions
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const estimatedBottomHeight = 82 + termsLines.length * 4;
  if (y + estimatedBottomHeight > pageH - 14) {
    doc.addPage();
    y = 20;
  } else {
    // Push bottom section toward a clean anchor if plenty of space remains on page 1
    const targetAnchor = Math.max(y + 12, pageH - 102);
    y = Math.min(targetAnchor, pageH - estimatedBottomHeight - 12);
    if (y < 140) y = Math.max(y, 140);
  }

  // 6. SUBTOTAL BAR
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.line(marginX, y, pageW - marginX, y);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(10, 10, 10);
  doc.text('SUBTOTAL', marginX + 1, y + 5);
  doc.text(String(params.subtotalQty), marginX + contentW * 0.64, y + 5, { align: 'right' });
  doc.text(formatPdfCurrency(params.subtotalAmount), pageW - marginX - 1, y + 5, {
    align: 'right',
  });

  doc.line(marginX, y + 7.5, pageW - marginX, y + 7.5);
  y += 13;

  // 7. Bottom Two-Column Split: Terms (Left) & Totals + Words + Signatory (Right)
  const rightColX = marginX + contentW * 0.56;
  const rightColW = contentW * 0.44;
  const termsW = contentW * 0.52;

  let termsY = y;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(10, 10, 10);
  doc.text('TERMS AND CONDITIONS', marginX, termsY);
  termsY += 4.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(65, 65, 65);
  termsLines.forEach((line, idx) => {
    const cleaned = line.replace(/^\d+[.)]\s*/, '');
    const wrapped = doc.splitTextToSize(`${idx + 1}. ${cleaned}`, termsW);
    doc.text(wrapped, marginX, termsY);
    termsY += wrapped.length * 3.8 + 0.8;
  });

  let totY = y;
  const drawSummaryRow = (label: string, val: string, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 9.5 : 8.5);
    doc.setTextColor(bold ? 10 : 55, bold ? 10 : 55, bold ? 10 : 55);
    doc.text(label, rightColX, totY);
    doc.text(val, pageW - marginX, totY, { align: 'right' });
    totY += bold ? 5.2 : 4.5;
  };

  if (params.discount > 0) {
    drawSummaryRow('DISCOUNT', `-${formatPdfCurrency(params.discount)}`);
  }

  drawSummaryRow(
    'TAXABLE AMOUNT',
    gst ? formatPdfCurrency(gst.taxable, 2) : formatPdfCurrency(params.totalAmount)
  );

  if (gst) {
    drawSummaryRow(`CGST (${gst.halfRate}%)`, formatPdfCurrency(gst.cgst, 2));
    drawSummaryRow(`SGST (${gst.halfRate}%)`, formatPdfCurrency(gst.sgst, 2));
  }

  doc.setDrawColor(190, 190, 190);
  doc.setLineWidth(0.25);
  doc.line(rightColX, totY - 2, pageW - marginX, totY - 2);
  totY += 2;

  drawSummaryRow('TOTAL AMOUNT', formatPdfCurrency(params.totalAmount), true);

  doc.line(rightColX, totY - 2, pageW - marginX, totY - 2);
  totY += 2;

  drawSummaryRow(params.receivedLabel, formatPdfCurrency(params.receivedAmount));
  drawSummaryRow(params.balanceLabel, formatPdfCurrency(params.balanceAmount), true);
  drawSummaryRow('Payment Mode', params.paymentMethod);

  totY += 3;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(10, 10, 10);
  doc.text('Total Amount (in words)', pageW - marginX, totY, { align: 'right' });
  totY += 4;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(45, 45, 45);
  const wordLines = doc.splitTextToSize(numberToIndianWords(params.totalAmount), rightColW);
  doc.text(wordLines, pageW - marginX, totY, { align: 'right' });
  totY += wordLines.length * 4 + 5;

  // Signature Image
  if (params.shop.signatureDataUrl) {
    const sigData = await loadImageAsDataUrl(params.shop.signatureDataUrl);
    if (sigData) {
      try {
        doc.addImage(sigData, 'PNG', pageW - marginX - 34, totY, 34, 12);
        totY += 14;
      } catch {
        totY += 8;
      }
    }
  } else {
    totY += 8;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(10, 10, 10);
  doc.text('AUTHORISED SIGNATORY FOR', pageW - marginX, totY, { align: 'right' });
  totY += 4;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(65, 65, 65);
  doc.text((params.shop.shopName || 'F SOLUTION').toUpperCase(), pageW - marginX, totY, {
    align: 'right',
  });

  doc.save(params.fileName);
}

export async function downloadSalesInvoicePdf(invoice: SalesInvoiceRecord): Promise<void> {
  const rows: PdfTableRow[] = invoice.items.map((item) => {
    const sublines: string[] = [];
    if (item.imei) sublines.push(`IMEI: ${item.imei}`);
    sublines.push(`Warranty: ${item.warrantyMonths} ${item.warrantyMonths === 1 ? 'Month' : 'Months'}`);
    return {
      title: [item.productName, item.phoneModel].filter(Boolean).join(' - '),
      sublines,
      qty: `${item.qty} PCS`,
      rate: formatPlainIndianNumber(item.rate),
      amount: formatPlainIndianNumber(item.amount),
    };
  });

  const rightLines: string[] = [invoice.shipToName || invoice.customerName];
  if (invoice.shipToAddress || invoice.customerAddress) {
    rightLines.push(invoice.shipToAddress || invoice.customerAddress);
  }

  await renderA4Document({
    docLabel: 'BILL OF SUPPLY',
    numberLabel: 'Invoice No.:',
    billNumber: invoice.invoiceNumber,
    dateLabel: 'Invoice Date:',
    dateValue: formatDateSlash(new Date(invoice.createdAt)),
    dueDateValue: invoice.dueDateFormatted,
    customerName: invoice.customerName,
    customerAddress: invoice.customerAddress,
    customerMobile: invoice.customerMobile,
    rightBoxTitle: 'SHIP TO',
    rightBoxLines: rightLines,
    rows,
    subtotalQty: invoice.items.reduce((s, i) => s + i.qty, 0),
    subtotalAmount: invoice.price,
    discount: invoice.discount,
    totalAmount: invoice.totalAmount,
    receivedLabel: 'Received Amount',
    receivedAmount: invoice.receivedAmount,
    balanceLabel: 'Balance Due',
    balanceAmount: invoice.balanceDue,
    paymentMethod: invoice.paymentMethod,
    termsAndConditions: invoice.termsAndConditions,
    shop: invoice.shopSnapshot,
    fileName: `${invoice.invoiceNumber}.pdf`,
  });
}

export async function downloadRepairBillPdf(bill: RepairBillRecord): Promise<void> {
  const rows: PdfTableRow[] = [];

  if (bill.partsCost > 0 || bill.partsUsed) {
    rows.push({
      title: 'PARTS & COMPONENTS',
      sublines: [`Parts Used: ${bill.partsUsed || 'Replacement Parts'}`],
      qty: '1 PCS',
      rate: formatPlainIndianNumber(bill.partsCost),
      amount: formatPlainIndianNumber(bill.partsCost),
    });
  }

  rows.push({
    title: 'REPAIRING / SERVICE CHARGES',
    sublines: [
      `Complaint: ${bill.problemComplaint}`,
      `Work Done: ${bill.repairingDescription}`,
    ],
    qty: '1 SRV',
    rate: formatPlainIndianNumber(bill.labourCharges),
    amount: formatPlainIndianNumber(bill.labourCharges),
  });

  const rightLines: string[] = [
    `${bill.mobileBrand} ${bill.mobileModel}`.trim(),
    `Product: ${bill.productName}`,
  ];
  if (bill.imei) rightLines.push(`IMEI: ${bill.imei}`);
  rightLines.push(
    `Repair Warranty: ${bill.warrantyMonths} ${bill.warrantyMonths === 1 ? 'Month' : 'Months'}`
  );

  await renderA4Document({
    docLabel: 'REPAIRING SERVICE BILL',
    numberLabel: 'Repair Bill No.:',
    billNumber: bill.billNumber,
    dateLabel: 'Bill Date:',
    dateValue: formatDateSlash(new Date(bill.createdAt)),
    dueDateValue: bill.dueDateFormatted,
    customerName: bill.customerName,
    customerAddress: bill.customerAddress,
    customerMobile: bill.customerMobile,
    rightBoxTitle: 'DEVICE DETAILS',
    rightBoxLines: rightLines,
    rows,
    subtotalQty: rows.length,
    subtotalAmount: bill.subtotalCost,
    discount: bill.discount,
    totalAmount: bill.totalAmount,
    receivedLabel: 'Advance Received',
    receivedAmount: bill.advancePayment,
    balanceLabel: 'Remaining Balance',
    balanceAmount: bill.remainingBalance,
    paymentMethod: bill.paymentMethod,
    termsAndConditions: bill.termsAndConditions,
    shop: bill.shopSnapshot,
    fileName: `${bill.billNumber}.pdf`,
  });
}
