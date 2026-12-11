import type {
  BackupPayload,
  RepairBillDraft,
  RepairBillRecord,
  SalesInvoiceDraft,
  SalesInvoiceItem,
  SalesInvoiceRecord,
  ShopSettings,
} from '../types/billing';
import {
  formatDateDDMMMYYYY,
  formatDateSlash,
  formatDateTime,
  parseInputDateToSlash,
} from './format';

const SETTINGS_KEY = 'fsolution_settings_v2';
const LEGACY_SETTINGS_KEY = 'fsolution_settings_v1';
const SALES_KEY = 'fsolution_invoices_v1';
const REPAIRS_KEY = 'fsolution_repairs_v1';
const SALE_COUNTERS_KEY = 'fsolution_invoice_counters_v1';
const REPAIR_COUNTERS_KEY = 'fsolution_repair_counters_v1';

export const DEFAULT_TERMS_TEXT = [
  '15 Months Warranty covers manufacturing/service defects only.',
  'Warranty does not cover physical damage, liquid/water damage, or burnt components.',
  'Original invoice is mandatory for all warranty claims.',
  'All disputes subject to local shop jurisdiction only.',
].join('\n');

export const DEFAULT_SETTINGS: ShopSettings = {
  shopName: 'F Solution',
  shopTagline: 'The Mobile Technician',
  ownerName: '',
  shopAddress: '',
  shopMobile: '',
  gstin: '',
  panNumber: '',
  gstEnabled: false,
  gstRate: 18,
  customLogoDataUrl: '',
  signatureDataUrl: '',
  defaultTerms: DEFAULT_TERMS_TEXT,
};

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function normalizeSnapshot(raw: Record<string, unknown>): ShopSettings {
  const mobileVal =
    typeof raw.shopMobile === 'string'
      ? raw.shopMobile
      : typeof raw.shopPhone === 'string'
        ? raw.shopPhone
        : '';

  return {
    shopName:
      typeof raw.shopName === 'string' && raw.shopName.trim()
        ? raw.shopName
        : DEFAULT_SETTINGS.shopName,
    shopTagline:
      typeof raw.shopTagline === 'string' ? raw.shopTagline : DEFAULT_SETTINGS.shopTagline,
    ownerName: typeof raw.ownerName === 'string' ? raw.ownerName : '',
    shopAddress: typeof raw.shopAddress === 'string' ? raw.shopAddress : '',
    shopMobile: mobileVal,
    gstin: typeof raw.gstin === 'string' ? raw.gstin : '',
    panNumber: typeof raw.panNumber === 'string' ? raw.panNumber : '',
    gstEnabled: Boolean(raw.gstEnabled),
    gstRate:
      typeof raw.gstRate === 'number' && Number.isFinite(raw.gstRate)
        ? raw.gstRate
        : DEFAULT_SETTINGS.gstRate,
    customLogoDataUrl:
      typeof raw.customLogoDataUrl === 'string' ? raw.customLogoDataUrl : '',
    signatureDataUrl:
      typeof raw.signatureDataUrl === 'string' ? raw.signatureDataUrl : '',
    defaultTerms:
      typeof raw.defaultTerms === 'string' && raw.defaultTerms.trim()
        ? raw.defaultTerms
        : DEFAULT_TERMS_TEXT,
  };
}

export function loadSettings(): ShopSettings {
  const v2 = readJson<Record<string, unknown> | null>(SETTINGS_KEY, null);
  const legacy = !v2 ? readJson<Record<string, unknown> | null>(LEGACY_SETTINGS_KEY, null) : null;
  const source = v2 || legacy;
  if (!source) return { ...DEFAULT_SETTINGS };
  return normalizeSnapshot(source);
}

export function saveSettings(settings: ShopSettings): void {
  writeJson(SETTINGS_KEY, settings);
}

function sanitizeSnapshot(settings: ShopSettings): ShopSettings {
  return {
    shopName: settings.shopName.trim() || DEFAULT_SETTINGS.shopName,
    shopTagline: settings.shopTagline.trim(),
    ownerName: settings.ownerName.trim(),
    shopAddress: settings.shopAddress.trim(),
    shopMobile: settings.shopMobile.trim(),
    gstin: settings.gstin.trim().toUpperCase(),
    panNumber: settings.panNumber.trim().toUpperCase(),
    gstEnabled: settings.gstEnabled,
    gstRate: settings.gstRate,
    customLogoDataUrl: settings.customLogoDataUrl,
    signatureDataUrl: settings.signatureDataUrl,
    defaultTerms: settings.defaultTerms.trim() || DEFAULT_TERMS_TEXT,
  };
}

function normalizeLegacySaleRecord(raw: Record<string, unknown>): SalesInvoiceRecord {
  const rawTotal =
    typeof raw.totalAmount === 'number'
      ? raw.totalAmount
      : typeof raw.total === 'number'
        ? raw.total
        : 0;
  const rawCreated = typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString();
  const createdDate = new Date(rawCreated);
  const snap = normalizeSnapshot((raw.shopSnapshot ?? {}) as Record<string, unknown>);
  const price = typeof raw.price === 'number' ? raw.price : rawTotal;
  const discount = typeof raw.discount === 'number' ? raw.discount : 0;
  const productName = String(raw.productName ?? '');
  const phoneModel = String(raw.phoneModel ?? '');
  const imei = String(raw.imei ?? '');
  const warrantyMonths = typeof raw.warrantyMonths === 'number' ? raw.warrantyMonths : 15;

  const rawItems = Array.isArray(raw.items) ? (raw.items as SalesInvoiceItem[]) : null;
  const items: SalesInvoiceItem[] =
    rawItems && rawItems.length > 0
      ? rawItems
      : [
          {
            id: generateId('item'),
            productName,
            phoneModel,
            imei,
            warrantyMonths,
            qty: 1,
            rate: price,
            amount: price,
          },
        ];

  const receivedAmount =
    typeof raw.receivedAmount === 'number' ? raw.receivedAmount : rawTotal;
  const balanceDue =
    typeof raw.balanceDue === 'number'
      ? raw.balanceDue
      : Math.max(0, rawTotal - receivedAmount);

  return {
    id: String(raw.id ?? generateId('inv')),
    type: 'sale',
    invoiceNumber: String(raw.invoiceNumber ?? 'INV-000000-0001'),
    createdAt: rawCreated,
    dateFormatted: String(raw.dateFormatted ?? formatDateDDMMMYYYY(createdDate)),
    dateTimeFormatted: String(raw.dateTimeFormatted ?? formatDateTime(createdDate)),
    dueDateFormatted: String(raw.dueDateFormatted ?? formatDateSlash(createdDate)),
    customerName: String(raw.customerName ?? ''),
    customerMobile: String(raw.customerMobile ?? ''),
    customerAddress: String(raw.customerAddress ?? ''),
    shipToName: String(raw.shipToName ?? raw.customerName ?? ''),
    shipToAddress: String(raw.shipToAddress ?? raw.customerAddress ?? ''),
    items,
    productName,
    phoneModel,
    imei,
    warrantyMonths,
    price,
    discount,
    totalAmount: rawTotal,
    receivedAmount,
    balanceDue,
    paymentMethod: (raw.paymentMethod as SalesInvoiceRecord['paymentMethod']) || 'Cash',
    termsAndConditions: String(raw.termsAndConditions ?? snap.defaultTerms ?? DEFAULT_TERMS_TEXT),
    shopSnapshot: snap,
  };
}

function normalizeLegacyRepairRecord(raw: Record<string, unknown>): RepairBillRecord {
  const rawCreated = typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString();
  const createdDate = new Date(rawCreated);
  const snap = normalizeSnapshot((raw.shopSnapshot ?? {}) as Record<string, unknown>);

  return {
    id: String(raw.id ?? generateId('rpr')),
    type: 'repair',
    billNumber: String(raw.billNumber ?? 'RPR-000000-0001'),
    createdAt: rawCreated,
    dateFormatted: String(raw.dateFormatted ?? formatDateDDMMMYYYY(createdDate)),
    dateTimeFormatted: String(raw.dateTimeFormatted ?? formatDateTime(createdDate)),
    dueDateFormatted: String(raw.dueDateFormatted ?? formatDateSlash(createdDate)),
    customerName: String(raw.customerName ?? ''),
    customerMobile: String(raw.customerMobile ?? ''),
    customerAddress: String(raw.customerAddress ?? ''),
    productName: String(raw.productName ?? 'Mobile Phone'),
    mobileBrand: String(raw.mobileBrand ?? ''),
    mobileModel: String(raw.mobileModel ?? ''),
    imei: String(raw.imei ?? ''),
    problemComplaint: String(raw.problemComplaint ?? ''),
    repairingDescription: String(raw.repairingDescription ?? ''),
    partsUsed: String(raw.partsUsed ?? ''),
    partsCost: typeof raw.partsCost === 'number' ? raw.partsCost : 0,
    labourCharges: typeof raw.labourCharges === 'number' ? raw.labourCharges : 0,
    warrantyMonths: typeof raw.warrantyMonths === 'number' ? raw.warrantyMonths : 15,
    subtotalCost: typeof raw.subtotalCost === 'number' ? raw.subtotalCost : 0,
    discount: typeof raw.discount === 'number' ? raw.discount : 0,
    totalAmount: typeof raw.totalAmount === 'number' ? raw.totalAmount : 0,
    advancePayment: typeof raw.advancePayment === 'number' ? raw.advancePayment : 0,
    remainingBalance: typeof raw.remainingBalance === 'number' ? raw.remainingBalance : 0,
    paymentMethod: (raw.paymentMethod as RepairBillRecord['paymentMethod']) || 'Cash',
    termsAndConditions: String(raw.termsAndConditions ?? snap.defaultTerms ?? DEFAULT_TERMS_TEXT),
    shopSnapshot: snap,
  };
}

export function loadSalesInvoices(): SalesInvoiceRecord[] {
  const list = readJson<unknown[]>(SALES_KEY, []);
  if (!Array.isArray(list)) return [];
  return list
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map(normalizeLegacySaleRecord);
}

export function loadRepairBills(): RepairBillRecord[] {
  const list = readJson<unknown[]>(REPAIRS_KEY, []);
  if (!Array.isArray(list)) return [];
  return list
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map(normalizeLegacyRepairRecord);
}

function allocateNumber(
  prefixCode: 'INV' | 'RPR',
  counterStorageKey: string,
  existingNumbers: string[],
  date: Date
): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const monthKey = `${year}${month}`;
  const fullPrefix = `${prefixCode}-${monthKey}-`;

  const counters = readJson<Record<string, number>>(counterStorageKey, {});
  let highest = counters[monthKey] ?? 0;

  for (const num of existingNumbers) {
    if (num.startsWith(fullPrefix)) {
      const seq = Number.parseInt(num.slice(fullPrefix.length), 10);
      if (Number.isFinite(seq) && seq > highest) {
        highest = seq;
      }
    }
  }

  const next = highest + 1;
  counters[monthKey] = next;
  writeJson(counterStorageKey, counters);

  return `${fullPrefix}${String(next).padStart(4, '0')}`;
}

export function createSalesInvoice(
  draft: SalesInvoiceDraft,
  settings: ShopSettings
): SalesInvoiceRecord {
  const now = new Date();
  const existing = loadSalesInvoices();
  const invoiceNumber = allocateNumber(
    'INV',
    SALE_COUNTERS_KEY,
    existing.map((i) => i.invoiceNumber),
    now
  );

  const items: SalesInvoiceItem[] = draft.items.map((item) => {
    const qty = Math.max(1, Math.round(item.qty));
    const rate = Math.max(0, item.rate);
    return {
      id: item.id || generateId('item'),
      productName: item.productName.trim(),
      phoneModel: item.phoneModel.trim(),
      imei: item.imei.trim(),
      warrantyMonths: Math.max(0, Math.round(item.warrantyMonths)),
      qty,
      rate,
      amount: qty * rate,
    };
  });

  const subtotal = items.reduce((sum, i) => sum + i.amount, 0);
  const totalAmount = Math.max(0, subtotal - draft.discount);
  const receivedAmount = Math.max(0, Math.min(totalAmount, draft.receivedAmount));
  const balanceDue = Math.max(0, totalAmount - receivedAmount);
  const snap = sanitizeSnapshot(settings);

  const firstItem = items[0];
  const summaryProductName =
    items.length > 1
      ? `${firstItem.productName} (+${items.length - 1} more)`
      : firstItem?.productName || '';

  const record: SalesInvoiceRecord = {
    id: generateId('inv'),
    type: 'sale',
    invoiceNumber,
    createdAt: now.toISOString(),
    dateFormatted: formatDateDDMMMYYYY(now),
    dateTimeFormatted: formatDateTime(now),
    dueDateFormatted: parseInputDateToSlash(draft.dueDate, now),
    customerName: draft.customerName.trim(),
    customerMobile: draft.customerMobile.trim(),
    customerAddress: draft.customerAddress.trim(),
    shipToName: draft.shipToName.trim() || draft.customerName.trim(),
    shipToAddress: draft.shipToAddress.trim() || draft.customerAddress.trim(),
    items,
    productName: summaryProductName,
    phoneModel: firstItem?.phoneModel || '',
    imei: firstItem?.imei || '',
    warrantyMonths: firstItem?.warrantyMonths ?? 15,
    price: subtotal,
    discount: draft.discount,
    totalAmount,
    receivedAmount,
    balanceDue,
    paymentMethod: draft.paymentMethod,
    termsAndConditions: (draft.termsAndConditions ?? snap.defaultTerms).trim() || DEFAULT_TERMS_TEXT,
    shopSnapshot: snap,
  };

  writeJson(SALES_KEY, [record, ...existing]);
  return record;
}

export function createRepairBill(
  draft: RepairBillDraft,
  settings: ShopSettings
): RepairBillRecord {
  const now = new Date();
  const existing = loadRepairBills();
  const billNumber = allocateNumber(
    'RPR',
    REPAIR_COUNTERS_KEY,
    existing.map((r) => r.billNumber),
    now
  );

  const subtotalCost = Math.max(0, draft.partsCost + draft.labourCharges);
  const totalAmount = Math.max(0, subtotalCost - draft.discount);
  const advancePayment = Math.max(0, Math.min(totalAmount, draft.advancePayment));
  const remainingBalance = Math.max(0, totalAmount - advancePayment);
  const snap = sanitizeSnapshot(settings);

  const record: RepairBillRecord = {
    id: generateId('rpr'),
    type: 'repair',
    billNumber,
    createdAt: now.toISOString(),
    dateFormatted: formatDateDDMMMYYYY(now),
    dateTimeFormatted: formatDateTime(now),
    dueDateFormatted: parseInputDateToSlash(draft.dueDate, now),
    customerName: draft.customerName.trim(),
    customerMobile: draft.customerMobile.trim(),
    customerAddress: draft.customerAddress.trim(),
    productName: draft.productName.trim(),
    mobileBrand: draft.mobileBrand.trim(),
    mobileModel: draft.mobileModel.trim(),
    imei: draft.imei.trim(),
    problemComplaint: draft.problemComplaint.trim(),
    repairingDescription: draft.repairingDescription.trim(),
    partsUsed: draft.partsUsed.trim(),
    partsCost: draft.partsCost,
    labourCharges: draft.labourCharges,
    warrantyMonths: draft.warrantyMonths,
    subtotalCost,
    discount: draft.discount,
    totalAmount,
    advancePayment,
    remainingBalance,
    paymentMethod: draft.paymentMethod,
    termsAndConditions: (draft.termsAndConditions ?? snap.defaultTerms).trim() || DEFAULT_TERMS_TEXT,
    shopSnapshot: snap,
  };

  writeJson(REPAIRS_KEY, [record, ...existing]);
  return record;
}

export function deleteSalesInvoice(id: string): SalesInvoiceRecord[] {
  const updated = loadSalesInvoices().filter((item) => item.id !== id);
  writeJson(SALES_KEY, updated);
  return updated;
}

export function deleteRepairBill(id: string): RepairBillRecord[] {
  const updated = loadRepairBills().filter((item) => item.id !== id);
  writeJson(REPAIRS_KEY, updated);
  return updated;
}

export function exportBackupPayload(): BackupPayload {
  return {
    version: 3,
    exportedAt: new Date().toISOString(),
    settings: loadSettings(),
    salesInvoices: loadSalesInvoices(),
    repairBills: loadRepairBills(),
    counters: {
      sale: readJson<Record<string, number>>(SALE_COUNTERS_KEY, {}),
      repair: readJson<Record<string, number>>(REPAIR_COUNTERS_KEY, {}),
    },
  };
}

export function restoreBackupPayload(payload: unknown): {
  settings: ShopSettings;
  salesInvoices: SalesInvoiceRecord[];
  repairBills: RepairBillRecord[];
} {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Invalid backup file format.');
  }
  const data = payload as Partial<BackupPayload>;
  if (!Array.isArray(data.salesInvoices) && !Array.isArray(data.repairBills) && !data.settings) {
    throw new Error('This JSON file does not contain F Solution backup data.');
  }

  const nextSettings = data.settings
    ? normalizeSnapshot(data.settings as unknown as Record<string, unknown>)
    : loadSettings();
  saveSettings(nextSettings);

  const nextSales = Array.isArray(data.salesInvoices)
    ? (data.salesInvoices as unknown[])
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map(normalizeLegacySaleRecord)
    : loadSalesInvoices();
  writeJson(SALES_KEY, nextSales);

  const nextRepairs = Array.isArray(data.repairBills)
    ? (data.repairBills as unknown[])
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map(normalizeLegacyRepairRecord)
    : loadRepairBills();
  writeJson(REPAIRS_KEY, nextRepairs);

  if (data.counters?.sale && typeof data.counters.sale === 'object') {
    const existingSaleCounters = readJson<Record<string, number>>(SALE_COUNTERS_KEY, {});
    const mergedSale = { ...existingSaleCounters };
    for (const [k, v] of Object.entries(data.counters.sale)) {
      if (typeof v === 'number') {
        mergedSale[k] = Math.max(mergedSale[k] ?? 0, v);
      }
    }
    writeJson(SALE_COUNTERS_KEY, mergedSale);
  }

  if (data.counters?.repair && typeof data.counters.repair === 'object') {
    const existingRepairCounters = readJson<Record<string, number>>(REPAIR_COUNTERS_KEY, {});
    const mergedRepair = { ...existingRepairCounters };
    for (const [k, v] of Object.entries(data.counters.repair)) {
      if (typeof v === 'number') {
        mergedRepair[k] = Math.max(mergedRepair[k] ?? 0, v);
      }
    }
    writeJson(REPAIR_COUNTERS_KEY, mergedRepair);
  }

  return {
    settings: nextSettings,
    salesInvoices: nextSales,
    repairBills: nextRepairs,
  };
}
