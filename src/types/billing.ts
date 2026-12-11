export type PaymentMethod = 'Cash' | 'UPI' | 'Card' | 'EMI';

export type NavSection =
  | 'dashboard'
  | 'new-invoice'
  | 'new-repair'
  | 'invoice-history'
  | 'repair-history'
  | 'settings';

export interface ShopSettings {
  shopName: string;
  shopTagline: string;
  shopAddress: string;
  shopMobile: string;
  gstin: string;
  gstEnabled: boolean;
  gstRate: number;
  customLogoDataUrl: string;
}

export interface SalesInvoiceRecord {
  id: string;
  type: 'sale';
  invoiceNumber: string;
  createdAt: string;
  dateFormatted: string;
  dateTimeFormatted: string;
  customerName: string;
  customerMobile: string;
  productName: string;
  phoneModel: string;
  imei: string;
  warrantyMonths: number;
  price: number;
  discount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  shopSnapshot: ShopSettings;
}

export interface RepairBillRecord {
  id: string;
  type: 'repair';
  billNumber: string;
  createdAt: string;
  dateFormatted: string;
  dateTimeFormatted: string;
  customerName: string;
  customerMobile: string;
  productName: string;
  mobileBrand: string;
  mobileModel: string;
  imei: string;
  problemComplaint: string;
  repairingDescription: string;
  partsUsed: string;
  partsCost: number;
  labourCharges: number;
  warrantyMonths: number;
  subtotalCost: number;
  discount: number;
  totalAmount: number;
  advancePayment: number;
  remainingBalance: number;
  paymentMethod: PaymentMethod;
  shopSnapshot: ShopSettings;
}

export interface SalesInvoiceDraft {
  customerName: string;
  customerMobile: string;
  productName: string;
  phoneModel: string;
  imei: string;
  warrantyMonths: number;
  price: number;
  discount: number;
  paymentMethod: PaymentMethod;
}

export interface RepairBillDraft {
  customerName: string;
  customerMobile: string;
  productName: string;
  mobileBrand: string;
  mobileModel: string;
  imei: string;
  problemComplaint: string;
  repairingDescription: string;
  partsUsed: string;
  partsCost: number;
  labourCharges: number;
  warrantyMonths: number;
  discount: number;
  advancePayment: number;
  paymentMethod: PaymentMethod;
}

export type ActiveReceipt =
  | { kind: 'sale'; record: SalesInvoiceRecord; returnTo: NavSection }
  | { kind: 'repair'; record: RepairBillRecord; returnTo: NavSection };

export interface BackupPayload {
  version: number;
  exportedAt: string;
  settings: ShopSettings;
  salesInvoices: SalesInvoiceRecord[];
  repairBills: RepairBillRecord[];
  counters: {
    sale: Record<string, number>;
    repair: Record<string, number>;
  };
}
