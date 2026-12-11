export type PaymentMethod = 'Cash' | 'UPI' | 'Card' | 'EMI';

export type NavSection =
  | 'dashboard'
  | 'new-invoice'
  | 'new-repair'
  | 'invoice-history'
  | 'repair-history'
  | 'users'
  | 'settings';

export interface ShopSettings {
  shopName: string;
  shopTagline: string;
  ownerName: string;
  shopAddress: string;
  shopMobile: string;
  gstin: string;
  panNumber: string;
  gstEnabled: boolean;
  gstRate: number;
  customLogoDataUrl: string;
  signatureDataUrl: string;
  defaultTerms: string;
}

export interface SalesInvoiceItem {
  id: string;
  productName: string;
  phoneModel: string;
  imei: string;
  warrantyMonths: number;
  qty: number;
  rate: number;
  amount: number;
}

export interface SalesInvoiceRecord {
  id: string;
  type: 'sale';
  invoiceNumber: string;
  createdAt: string;
  dateFormatted: string;
  dateTimeFormatted: string;
  dueDateFormatted: string;
  customerName: string;
  customerMobile: string;
  customerAddress: string;
  shipToName: string;
  shipToAddress: string;
  items: SalesInvoiceItem[];
  // Summary fields preserved for history search & backwards compatibility
  productName: string;
  phoneModel: string;
  imei: string;
  warrantyMonths: number;
  price: number;
  discount: number;
  totalAmount: number;
  receivedAmount: number;
  balanceDue: number;
  paymentMethod: PaymentMethod;
  termsAndConditions: string;
  shopSnapshot: ShopSettings;
}

export interface RepairBillRecord {
  id: string;
  type: 'repair';
  billNumber: string;
  createdAt: string;
  dateFormatted: string;
  dateTimeFormatted: string;
  dueDateFormatted: string;
  customerName: string;
  customerMobile: string;
  customerAddress: string;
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
  termsAndConditions: string;
  shopSnapshot: ShopSettings;
}

export interface SalesInvoiceDraft {
  customerName: string;
  customerMobile: string;
  customerAddress: string;
  shipToName: string;
  shipToAddress: string;
  dueDate: string;
  items: Omit<SalesInvoiceItem, 'amount'>[];
  discount: number;
  receivedAmount: number;
  paymentMethod: PaymentMethod;
  termsAndConditions?: string;
}

export interface RepairBillDraft {
  customerName: string;
  customerMobile: string;
  customerAddress: string;
  dueDate: string;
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
  termsAndConditions?: string;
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
