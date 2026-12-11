import type {
  BackupPayload,
  RepairBillDraft,
  RepairBillRecord,
  SalesInvoiceDraft,
  SalesInvoiceRecord,
  ShopSettings,
} from '../types/billing';
import { formatDateDDMMMYYYY, formatDateTime } from './format';

const SETTINGS_KEY = 'fsolution_settings_v2';
const LEGACY_SETTINGS_KEY = 'fsolution_settings_v1';
const SALES_KEY = 'fsolution_invoices_v1';
const REPAIRS_KEY = 'fsolution_repairs_v1';
const SALE_COUNTERS_KEY = 'fsolution_invoice_counters_v1';
const REPAIR_COUNTERS_KEY = 'fsolution_repair_counters_v1';

export const DEFAULT_SETTINGS: ShopSettings = {
  shopName: 'F Solution',
  shopTagline: 'The Mobile Technician',
  shopAddress: '',
  shopMobile: '',
  gstin: '',
  gstEnabled: false,
  gstRate: 18,
  customLogoDataUrl: '',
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

export function loadSettings(): ShopSettings {
  const v2 = readJson<Partial<ShopSettings> | null>(SETTINGS_KEY, null);
  const legacy = !v2 ? readJson<Record<string, unknown> | null>(LEGACY_SETTINGS_KEY, null) : null;
  const source = v2 || legacy;

  if (!source) return { ...DEFAULT_SETTINGS };

  const mobileVal =
    typeof source.shopMobile === 'string'
      ? source.shopMobile
      : typeof (source as Record<string, unknown>).shopPhone === 'string'
        ? String((source as Record<string, unknown>).shopPhone)
        : '';

  return {
    shopName:
      typeof source.shopName === 'string' && source.shopName.trim()
        ? source.shopName
        : DEFAULT_SETTINGS.shopName,
    shopTagline:
      typeof source.shopTagline === 'string'
        ? source.shopTagline
        : DEFAULT_SETTINGS.shopTagline,
    shopAddress: typeof source.shopAddress === 'string' ? source.shopAddress : '',
    shopMobile: mobileVal,
    gstin: typeof source.gstin === 'string' ? source.gstin : '',
    gstEnabled: Boolean(source.gstEnabled),
    gstRate:
      typeof source.gstRate === 'number' && Number.isFinite(source.gstRate)
        ? source.gstRate
        : DEFAULT_SETTINGS.gstRate,
    customLogoDataUrl:
      typeof source.customLogoDataUrl === 'string' ? source.customLogoDataUrl : '',
  };
}

export function saveSettings(settings: ShopSettings): void {
  writeJson(SETTINGS_KEY, settings);
}

function sanitizeSnapshot(settings: ShopSettings): ShopSettings {
  return {
    shopName: settings.shopName.trim() || DEFAULT_SETTINGS.shopName,
    shopTagline: settings.shopTagline.trim(),
    shopAddress: settings.shopAddress.trim(),
    shopMobile: settings.shopMobile.trim(),
    gstin: settings.gstin.trim().toUpperCase(),
    gstEnabled: settings.gstEnabled,
    gstRate: settings.gstRate,
    customLogoDataUrl: settings.customLogoDataUrl,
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
  const snap = (raw.shopSnapshot ?? {}) as Record<string, unknown>;

  return {
    id: String(raw.id ?? generateId('inv')),
    type: 'sale',
    invoiceNumber: String(raw.invoiceNumber ?? 'INV-000000-0001'),
    createdAt: rawCreated,
    dateFormatted: String(raw.dateFormatted ?? formatDateDDMMMYYYY(new Date(rawCreated))),
    dateTimeFormatted: String(raw.dateTimeFormatted ?? formatDateTime(new Date(rawCreated))),
    customerName: String(raw.customerName ?? ''),
    customerMobile: String(raw.customerMobile ?? ''),
    productName: String(raw.productName ?? ''),
    phoneModel: String(raw.phoneModel ?? ''),
    imei: String(raw.imei ?? ''),
    warrantyMonths: typeof raw.warrantyMonths === 'number' ? raw.warrantyMonths : 15,
    price: typeof raw.price === 'number' ? raw.price : 0,
    discount: typeof raw.discount === 'number' ? raw.discount : 0,
    totalAmount: rawTotal,
    paymentMethod: (raw.paymentMethod as SalesInvoiceRecord['paymentMethod']) || 'Cash',
    shopSnapshot: {
      shopName: String(snap.shopName ?? DEFAULT_SETTINGS.shopName),
      shopTagline: String(snap.shopTagline ?? DEFAULT_SETTINGS.shopTagline),
      shopAddress: String(snap.shopAddress ?? ''),
      shopMobile: String(snap.shopMobile ?? snap.shopPhone ?? ''),
      gstin: String(snap.gstin ?? ''),
      gstEnabled: Boolean(snap.gstEnabled),
      gstRate: typeof snap.gstRate === 'number' ? snap.gstRate : 18,
      customLogoDataUrl: String(snap.customLogoDataUrl ?? ''),
    },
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
  return list as RepairBillRecord[];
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

  const totalAmount = Math.max(0, draft.price - draft.discount);

  const record: SalesInvoiceRecord = {
    id: generateId('inv'),
    type: 'sale',
    invoiceNumber,
    createdAt: now.toISOString(),
    dateFormatted: formatDateDDMMMYYYY(now),
    dateTimeFormatted: formatDateTime(now),
    customerName: draft.customerName.trim(),
    customerMobile: draft.customerMobile.trim(),
    productName: draft.productName.trim(),
    phoneModel: draft.phoneModel.trim(),
    imei: draft.imei.trim(),
    warrantyMonths: draft.warrantyMonths,
    price: draft.price,
    discount: draft.discount,
    totalAmount,
    paymentMethod: draft.paymentMethod,
    shopSnapshot: sanitizeSnapshot(settings),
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
  const remainingBalance = Math.max(0, totalAmount - draft.advancePayment);

  const record: RepairBillRecord = {
    id: generateId('rpr'),
    type: 'repair',
    billNumber,
    createdAt: now.toISOString(),
    dateFormatted: formatDateDDMMMYYYY(now),
    dateTimeFormatted: formatDateTime(now),
    customerName: draft.customerName.trim(),
    customerMobile: draft.customerMobile.trim(),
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
    advancePayment: draft.advancePayment,
    remainingBalance,
    paymentMethod: draft.paymentMethod,
    shopSnapshot: sanitizeSnapshot(settings),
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
    version: 2,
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
    ? { ...DEFAULT_SETTINGS, ...data.settings }
    : loadSettings();
  saveSettings(nextSettings);

  const nextSales = Array.isArray(data.salesInvoices)
    ? (data.salesInvoices as unknown[])
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map(normalizeLegacySaleRecord)
    : loadSalesInvoices();
  writeJson(SALES_KEY, nextSales);

  const nextRepairs = Array.isArray(data.repairBills)
    ? (data.repairBills as RepairBillRecord[])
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
