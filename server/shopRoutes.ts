import crypto from 'node:crypto';
import express from 'express';
import type { Router } from 'express';
import type {
  BackupPayload,
  PaymentMethod,
  RepairBillDraft,
  RepairBillRecord,
  SalesInvoiceDraft,
  SalesInvoiceItem,
  SalesInvoiceRecord,
  ShopSettings,
} from '../src/types/billing.ts';
import {
  formatDateDDMMMYYYY,
  formatDateSlash,
  formatDateTime,
  parseInputDateToSlash,
} from '../src/utils/format.ts';
import {
  getAuthUserFromLocals,
  requireAdmin,
  requireAuth,
  requirePermission,
} from './auth.ts';
import { db, runInTransaction } from './db.ts';

const DEFAULT_TERMS_TEXT = [
  '15 Months Warranty covers manufacturing/service defects only.',
  'Warranty does not cover physical damage, liquid/water damage, or burnt components.',
  'Original invoice is mandatory for all warranty claims.',
  'All disputes subject to local shop jurisdiction only.',
].join('\n');

const DEFAULT_SETTINGS: ShopSettings = {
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

const ALLOWED_PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'UPI', 'Card', 'EMI'];

function sanitizePaymentMethod(raw: unknown): PaymentMethod {
  return ALLOWED_PAYMENT_METHODS.includes(raw as PaymentMethod)
    ? (raw as PaymentMethod)
    : 'Cash';
}

function normalizeSettings(raw: Record<string, unknown> | null | undefined): ShopSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SETTINGS };
  }
  const mobileVal =
    typeof raw.shopMobile === 'string'
      ? raw.shopMobile
      : typeof raw.shopPhone === 'string'
        ? raw.shopPhone
        : '';

  return {
    shopName:
      typeof raw.shopName === 'string' && raw.shopName.trim()
        ? raw.shopName.trim()
        : DEFAULT_SETTINGS.shopName,
    shopTagline:
      typeof raw.shopTagline === 'string' ? raw.shopTagline : DEFAULT_SETTINGS.shopTagline,
    ownerName: typeof raw.ownerName === 'string' ? raw.ownerName : '',
    shopAddress: typeof raw.shopAddress === 'string' ? raw.shopAddress : '',
    shopMobile: mobileVal,
    gstin: typeof raw.gstin === 'string' ? raw.gstin.trim().toUpperCase() : '',
    panNumber: typeof raw.panNumber === 'string' ? raw.panNumber.trim().toUpperCase() : '',
    gstEnabled: Boolean(raw.gstEnabled),
    gstRate:
      typeof raw.gstRate === 'number' && Number.isFinite(raw.gstRate) && raw.gstRate >= 0
        ? raw.gstRate
        : DEFAULT_SETTINGS.gstRate,
    customLogoDataUrl:
      typeof raw.customLogoDataUrl === 'string' ? raw.customLogoDataUrl : '',
    signatureDataUrl:
      typeof raw.signatureDataUrl === 'string' ? raw.signatureDataUrl : '',
    defaultTerms:
      typeof raw.defaultTerms === 'string' && raw.defaultTerms.trim()
        ? raw.defaultTerms
        : DEFAULT_SETTINGS.defaultTerms,
  };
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
    gstEnabled: Boolean(settings.gstEnabled),
    gstRate: Number.isFinite(settings.gstRate) && settings.gstRate >= 0 ? settings.gstRate : 18,
    customLogoDataUrl: settings.customLogoDataUrl,
    signatureDataUrl: settings.signatureDataUrl,
    defaultTerms: settings.defaultTerms.trim() || DEFAULT_TERMS_TEXT,
  };
}

function readSettingsFromDb(): ShopSettings {
  const row = db
    .prepare('SELECT data_json FROM shop_settings WHERE id = 1')
    .get() as { data_json: string } | undefined;
  if (!row) {
    return { ...DEFAULT_SETTINGS };
  }
  try {
    return normalizeSettings(JSON.parse(row.data_json) as Record<string, unknown>);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function writeSettingsToDb(settings: ShopSettings): ShopSettings {
  const sanitized = sanitizeSnapshot(settings);
  db.prepare(
    'INSERT OR REPLACE INTO shop_settings (id, data_json, updated_at) VALUES (1, ?, ?)'
  ).run(JSON.stringify(sanitized), new Date().toISOString());
  return sanitized;
}

function readAllSalesInvoices(): SalesInvoiceRecord[] {
  const rows = db
    .prepare('SELECT data_json FROM sales_invoices ORDER BY created_at DESC')
    .all() as unknown as { data_json: string }[];
  return rows.map((r) => JSON.parse(r.data_json) as SalesInvoiceRecord);
}

function readAllRepairBills(): RepairBillRecord[] {
  const rows = db
    .prepare('SELECT data_json FROM repair_bills ORDER BY created_at DESC')
    .all() as unknown as { data_json: string }[];
  return rows.map((r) => JSON.parse(r.data_json) as RepairBillRecord);
}

function allocateNumberInTx(
  counterType: 'sale' | 'repair',
  prefixCode: 'INV' | 'RPR',
  date: Date
): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const monthKey = `${year}${month}`;
  const fullPrefix = `${prefixCode}-${monthKey}-`;

  const counterRow = db
    .prepare('SELECT last_seq FROM counters WHERE counter_type = ? AND month_key = ?')
    .get(counterType, monthKey) as { last_seq: number } | undefined;
  let highest = counterRow?.last_seq ?? 0;

  const existingNumbers =
    counterType === 'sale'
      ? (db
          .prepare('SELECT invoice_number AS num FROM sales_invoices WHERE invoice_number LIKE ?')
          .all(`${fullPrefix}%`) as unknown as { num: string }[])
      : (db
          .prepare('SELECT bill_number AS num FROM repair_bills WHERE bill_number LIKE ?')
          .all(`${fullPrefix}%`) as unknown as { num: string }[]);

  for (const row of existingNumbers) {
    const seq = Number.parseInt(row.num.slice(fullPrefix.length), 10);
    if (Number.isFinite(seq) && seq > highest) {
      highest = seq;
    }
  }

  const next = highest + 1;
  db.prepare(
    'INSERT OR REPLACE INTO counters (counter_type, month_key, last_seq) VALUES (?, ?, ?)'
  ).run(counterType, monthKey, next);

  return `${fullPrefix}${String(next).padStart(4, '0')}`;
}

function normalizeImportedSaleRecord(raw: Record<string, unknown>): SalesInvoiceRecord {
  const rawTotal =
    typeof raw.totalAmount === 'number'
      ? raw.totalAmount
      : typeof raw.total === 'number'
        ? raw.total
        : 0;
  const rawCreated = typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString();
  const createdDate = new Date(rawCreated);
  const snap = normalizeSettings((raw.shopSnapshot ?? {}) as Record<string, unknown>);
  const price = typeof raw.price === 'number' ? raw.price : rawTotal;
  const discount = typeof raw.discount === 'number' ? raw.discount : 0;
  const productName = String(raw.productName ?? '');
  const phoneModel = String(raw.phoneModel ?? '');
  const imei = String(raw.imei ?? '');
  const warrantyMonths = typeof raw.warrantyMonths === 'number' ? raw.warrantyMonths : 15;

  const rawItems = Array.isArray(raw.items) ? (raw.items as SalesInvoiceItem[]) : null;
  const items: SalesInvoiceItem[] =
    rawItems && rawItems.length > 0
      ? rawItems.map((it) => ({
          id: String(it.id || crypto.randomUUID()),
          productName: String(it.productName || ''),
          phoneModel: String(it.phoneModel || ''),
          imei: String(it.imei || ''),
          warrantyMonths: Number(it.warrantyMonths) || 0,
          qty: Math.max(1, Math.round(Number(it.qty) || 1)),
          rate: Math.max(0, Number(it.rate) || 0),
          amount: Math.max(0, Number(it.amount) || 0),
        }))
      : [
          {
            id: crypto.randomUUID(),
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
    id: String(raw.id ?? crypto.randomUUID()),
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
    paymentMethod: sanitizePaymentMethod(raw.paymentMethod),
    termsAndConditions: String(raw.termsAndConditions ?? snap.defaultTerms ?? DEFAULT_TERMS_TEXT),
    shopSnapshot: snap,
  };
}

function normalizeImportedRepairRecord(raw: Record<string, unknown>): RepairBillRecord {
  const rawCreated = typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString();
  const createdDate = new Date(rawCreated);
  const snap = normalizeSettings((raw.shopSnapshot ?? {}) as Record<string, unknown>);

  return {
    id: String(raw.id ?? crypto.randomUUID()),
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
    paymentMethod: sanitizePaymentMethod(raw.paymentMethod),
    termsAndConditions: String(raw.termsAndConditions ?? snap.defaultTerms ?? DEFAULT_TERMS_TEXT),
    shopSnapshot: snap,
  };
}

export function createShopRouter(): Router {
  const router = express.Router();
  router.use(requireAuth);

  // Bootstrap workspace data respecting server-side permissions
  router.get('/bootstrap', (_req, res) => {
    const user = getAuthUserFromLocals(res)!;
    const isAdmin = user.role === 'ADMIN';
    const settings = readSettingsFromDb();
    const canViewInvoices = isAdmin || user.permissions.viewInvoices;
    const canViewRepairs = isAdmin || user.permissions.viewRepairs;
    const canViewDashboard = isAdmin || user.permissions.viewDashboard;

    const salesInvoices = canViewInvoices || canViewDashboard ? readAllSalesInvoices() : [];
    const repairBills = canViewRepairs || canViewDashboard ? readAllRepairBills() : [];

    res.json({
      settings,
      salesInvoices: canViewInvoices ? salesInvoices : canViewDashboard ? salesInvoices : [],
      repairBills: canViewRepairs ? repairBills : canViewDashboard ? repairBills : [],
    });
  });

  // Sales invoices
  router.get('/invoices', requirePermission('viewInvoices'), (_req, res) => {
    res.json({ salesInvoices: readAllSalesInvoices() });
  });

  router.post('/invoices', requirePermission('createInvoice'), (req, res) => {
    const authUser = getAuthUserFromLocals(res)!;
    const draft = req.body as Partial<SalesInvoiceDraft>;

    const customerName = typeof draft?.customerName === 'string' ? draft.customerName.trim() : '';
    const customerMobile =
      typeof draft?.customerMobile === 'string' ? draft.customerMobile.trim() : '';
    if (!customerName || !customerMobile) {
      res.status(400).json({ error: 'Customer name and mobile number are required.' });
      return;
    }

    if (!Array.isArray(draft?.items) || draft.items.length === 0) {
      res.status(400).json({ error: 'At least one invoice item is required.' });
      return;
    }

    const items: SalesInvoiceItem[] = draft.items.map((item) => {
      const qty = Math.max(1, Math.round(Number(item?.qty) || 1));
      const rate = Math.max(0, Number(item?.rate) || 0);
      return {
        id: typeof item?.id === 'string' && item.id ? item.id : crypto.randomUUID(),
        productName: typeof item?.productName === 'string' ? item.productName.trim() : '',
        phoneModel: typeof item?.phoneModel === 'string' ? item.phoneModel.trim() : '',
        imei: typeof item?.imei === 'string' ? item.imei.trim() : '',
        warrantyMonths: Math.max(0, Math.round(Number(item?.warrantyMonths) || 0)),
        qty,
        rate,
        amount: qty * rate,
      };
    });

    if (items.some((it) => !it.productName)) {
      res.status(400).json({ error: 'Every invoice item must have a product name.' });
      return;
    }

    const subtotal = items.reduce((sum, i) => sum + i.amount, 0);
    const discount = Math.max(0, Math.min(subtotal, Number(draft.discount) || 0));
    const totalAmount = Math.max(0, subtotal - discount);
    const receivedAmount = Math.max(
      0,
      Math.min(totalAmount, Number(draft.receivedAmount) ?? totalAmount)
    );
    const balanceDue = Math.max(0, totalAmount - receivedAmount);

    const now = new Date();
    const settings = readSettingsFromDb();
    const snap = sanitizeSnapshot(settings);
    const firstItem = items[0];
    const summaryProductName =
      items.length > 1
        ? `${firstItem.productName} (+${items.length - 1} more)`
        : firstItem.productName;

    const created = runInTransaction(() => {
      const invoiceNumber = allocateNumberInTx('sale', 'INV', now);
      const record: SalesInvoiceRecord = {
        id: crypto.randomUUID(),
        type: 'sale',
        invoiceNumber,
        createdAt: now.toISOString(),
        dateFormatted: formatDateDDMMMYYYY(now),
        dateTimeFormatted: formatDateTime(now),
        dueDateFormatted: parseInputDateToSlash(
          typeof draft.dueDate === 'string' ? draft.dueDate : '',
          now
        ),
        customerName,
        customerMobile,
        customerAddress:
          typeof draft.customerAddress === 'string' ? draft.customerAddress.trim() : '',
        shipToName:
          typeof draft.shipToName === 'string' && draft.shipToName.trim()
            ? draft.shipToName.trim()
            : customerName,
        shipToAddress:
          typeof draft.shipToAddress === 'string' && draft.shipToAddress.trim()
            ? draft.shipToAddress.trim()
            : typeof draft.customerAddress === 'string'
              ? draft.customerAddress.trim()
              : '',
        items,
        productName: summaryProductName,
        phoneModel: firstItem.phoneModel,
        imei: firstItem.imei,
        warrantyMonths: firstItem.warrantyMonths,
        price: subtotal,
        discount,
        totalAmount,
        receivedAmount,
        balanceDue,
        paymentMethod: sanitizePaymentMethod(draft.paymentMethod),
        termsAndConditions:
          (typeof draft.termsAndConditions === 'string'
            ? draft.termsAndConditions
            : snap.defaultTerms
          ).trim() || DEFAULT_TERMS_TEXT,
        shopSnapshot: snap,
      };

      db.prepare(
        `INSERT INTO sales_invoices (id, invoice_number, created_at, created_by_user_id, data_json)
         VALUES (?, ?, ?, ?, ?)`
      ).run(record.id, record.invoiceNumber, record.createdAt, authUser.id, JSON.stringify(record));

      return record;
    });

    res.status(201).json({ invoice: created });
  });

  router.delete('/invoices/:id', requirePermission('deleteRecords'), (req, res) => {
    const id = req.params.id;
    const result = db.prepare('DELETE FROM sales_invoices WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Invoice not found.' });
      return;
    }
    res.json({ ok: true, salesInvoices: readAllSalesInvoices() });
  });

  // Repair bills
  router.get('/repairs', requirePermission('viewRepairs'), (_req, res) => {
    res.json({ repairBills: readAllRepairBills() });
  });

  router.post('/repairs', requirePermission('createRepair'), (req, res) => {
    const authUser = getAuthUserFromLocals(res)!;
    const draft = req.body as Partial<RepairBillDraft>;

    const customerName = typeof draft?.customerName === 'string' ? draft.customerName.trim() : '';
    const customerMobile =
      typeof draft?.customerMobile === 'string' ? draft.customerMobile.trim() : '';
    const mobileBrand = typeof draft?.mobileBrand === 'string' ? draft.mobileBrand.trim() : '';
    const mobileModel = typeof draft?.mobileModel === 'string' ? draft.mobileModel.trim() : '';
    const problemComplaint =
      typeof draft?.problemComplaint === 'string' ? draft.problemComplaint.trim() : '';
    const repairingDescription =
      typeof draft?.repairingDescription === 'string' ? draft.repairingDescription.trim() : '';

    if (!customerName || !customerMobile || !mobileBrand || !mobileModel || !problemComplaint || !repairingDescription) {
      res.status(400).json({ error: 'Required customer and repair details are missing.' });
      return;
    }

    const partsCost = Math.max(0, Number(draft.partsCost) || 0);
    const labourCharges = Math.max(0, Number(draft.labourCharges) || 0);
    const subtotalCost = partsCost + labourCharges;
    const discount = Math.max(0, Math.min(subtotalCost, Number(draft.discount) || 0));
    const totalAmount = Math.max(0, subtotalCost - discount);
    const advancePayment = Math.max(0, Math.min(totalAmount, Number(draft.advancePayment) || 0));
    const remainingBalance = Math.max(0, totalAmount - advancePayment);

    const now = new Date();
    const settings = readSettingsFromDb();
    const snap = sanitizeSnapshot(settings);

    const created = runInTransaction(() => {
      const billNumber = allocateNumberInTx('repair', 'RPR', now);
      const record: RepairBillRecord = {
        id: crypto.randomUUID(),
        type: 'repair',
        billNumber,
        createdAt: now.toISOString(),
        dateFormatted: formatDateDDMMMYYYY(now),
        dateTimeFormatted: formatDateTime(now),
        dueDateFormatted: parseInputDateToSlash(
          typeof draft.dueDate === 'string' ? draft.dueDate : '',
          now
        ),
        customerName,
        customerMobile,
        customerAddress:
          typeof draft.customerAddress === 'string' ? draft.customerAddress.trim() : '',
        productName:
          typeof draft.productName === 'string' && draft.productName.trim()
            ? draft.productName.trim()
            : 'Mobile Phone',
        mobileBrand,
        mobileModel,
        imei: typeof draft.imei === 'string' ? draft.imei.trim() : '',
        problemComplaint,
        repairingDescription,
        partsUsed: typeof draft.partsUsed === 'string' ? draft.partsUsed.trim() : '',
        partsCost,
        labourCharges,
        warrantyMonths: Math.max(0, Math.round(Number(draft.warrantyMonths) || 0)),
        subtotalCost,
        discount,
        totalAmount,
        advancePayment,
        remainingBalance,
        paymentMethod: sanitizePaymentMethod(draft.paymentMethod),
        termsAndConditions:
          (typeof draft.termsAndConditions === 'string'
            ? draft.termsAndConditions
            : snap.defaultTerms
          ).trim() || DEFAULT_TERMS_TEXT,
        shopSnapshot: snap,
      };

      db.prepare(
        `INSERT INTO repair_bills (id, bill_number, created_at, created_by_user_id, data_json)
         VALUES (?, ?, ?, ?, ?)`
      ).run(record.id, record.billNumber, record.createdAt, authUser.id, JSON.stringify(record));

      return record;
    });

    res.status(201).json({ repair: created });
  });

  router.delete('/repairs/:id', requirePermission('deleteRecords'), (req, res) => {
    const id = req.params.id;
    const result = db.prepare('DELETE FROM repair_bills WHERE id = ?').run(id);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Repairing bill not found.' });
      return;
    }
    res.json({ ok: true, repairBills: readAllRepairBills() });
  });

  // Shop settings (read for any authenticated user, write only for ADMIN)
  router.get('/settings', (_req, res) => {
    res.json({ settings: readSettingsFromDb() });
  });

  router.put('/settings', requireAdmin, (req, res) => {
    const next = writeSettingsToDb(normalizeSettings(req.body as Record<string, unknown>));
    res.json({ settings: next });
  });

  // Backup export & restore (ADMIN only)
  router.get('/backup/export', requireAdmin, (_req, res) => {
    const counterRows = db
      .prepare('SELECT counter_type, month_key, last_seq FROM counters')
      .all() as unknown as { counter_type: 'sale' | 'repair'; month_key: string; last_seq: number }[];
    const saleCounters: Record<string, number> = {};
    const repairCounters: Record<string, number> = {};
    for (const c of counterRows) {
      if (c.counter_type === 'sale') saleCounters[c.month_key] = c.last_seq;
      else repairCounters[c.month_key] = c.last_seq;
    }

    const payload: BackupPayload = {
      version: 3,
      exportedAt: new Date().toISOString(),
      settings: readSettingsFromDb(),
      salesInvoices: readAllSalesInvoices(),
      repairBills: readAllRepairBills(),
      counters: {
        sale: saleCounters,
        repair: repairCounters,
      },
    };
    res.json(payload);
  });

  router.post('/backup/restore', requireAdmin, (req, res) => {
    const authUser = getAuthUserFromLocals(res)!;
    const payload = req.body as Partial<BackupPayload>;
    if (
      !payload ||
      typeof payload !== 'object' ||
      (!Array.isArray(payload.salesInvoices) &&
        !Array.isArray(payload.repairBills) &&
        !payload.settings)
    ) {
      res.status(400).json({ error: 'Invalid backup payload.' });
      return;
    }

    const result = runInTransaction(() => {
      const nextSettings = payload.settings
        ? writeSettingsToDb(normalizeSettings(payload.settings as unknown as Record<string, unknown>))
        : readSettingsFromDb();

      if (Array.isArray(payload.salesInvoices)) {
        db.prepare('DELETE FROM sales_invoices').run();
        const insertSale = db.prepare(
          `INSERT INTO sales_invoices (id, invoice_number, created_at, created_by_user_id, data_json)
           VALUES (?, ?, ?, ?, ?)`
        );
        for (const raw of payload.salesInvoices) {
          if (raw && typeof raw === 'object') {
            const rec = normalizeImportedSaleRecord(raw as unknown as Record<string, unknown>);
            insertSale.run(
              rec.id,
              rec.invoiceNumber,
              rec.createdAt,
              authUser.id,
              JSON.stringify(rec)
            );
          }
        }
      }

      if (Array.isArray(payload.repairBills)) {
        db.prepare('DELETE FROM repair_bills').run();
        const insertRepair = db.prepare(
          `INSERT INTO repair_bills (id, bill_number, created_at, created_by_user_id, data_json)
           VALUES (?, ?, ?, ?, ?)`
        );
        for (const raw of payload.repairBills) {
          if (raw && typeof raw === 'object') {
            const rec = normalizeImportedRepairRecord(raw as unknown as Record<string, unknown>);
            insertRepair.run(
              rec.id,
              rec.billNumber,
              rec.createdAt,
              authUser.id,
              JSON.stringify(rec)
            );
          }
        }
      }

      if (payload.counters?.sale && typeof payload.counters.sale === 'object') {
        for (const [monthKey, seq] of Object.entries(payload.counters.sale)) {
          if (typeof seq === 'number' && Number.isFinite(seq)) {
            const existing = db
              .prepare("SELECT last_seq FROM counters WHERE counter_type = 'sale' AND month_key = ?")
              .get(monthKey) as { last_seq: number } | undefined;
            db.prepare(
              "INSERT OR REPLACE INTO counters (counter_type, month_key, last_seq) VALUES ('sale', ?, ?)"
            ).run(monthKey, Math.max(existing?.last_seq ?? 0, seq));
          }
        }
      }

      if (payload.counters?.repair && typeof payload.counters.repair === 'object') {
        for (const [monthKey, seq] of Object.entries(payload.counters.repair)) {
          if (typeof seq === 'number' && Number.isFinite(seq)) {
            const existing = db
              .prepare("SELECT last_seq FROM counters WHERE counter_type = 'repair' AND month_key = ?")
              .get(monthKey) as { last_seq: number } | undefined;
            db.prepare(
              "INSERT OR REPLACE INTO counters (counter_type, month_key, last_seq) VALUES ('repair', ?, ?)"
            ).run(monthKey, Math.max(existing?.last_seq ?? 0, seq));
          }
        }
      }

      return {
        settings: nextSettings,
        salesInvoices: readAllSalesInvoices(),
        repairBills: readAllRepairBills(),
      };
    });

    res.json(result);
  });

  // One-time safe migration of pre-auth browser localStorage records into shared backend DB
  router.post('/migration/import-local', requireAdmin, (req, res) => {
    const authUser = getAuthUserFromLocals(res)!;
    const payload = req.body as Partial<BackupPayload>;

    if (!payload || typeof payload !== 'object') {
      res.status(400).json({ error: 'Invalid migration payload.' });
      return;
    }

    const result = runInTransaction(() => {
      const existingSettingsRow = db
        .prepare('SELECT id FROM shop_settings WHERE id = 1')
        .get();
      if (!existingSettingsRow && payload.settings) {
        writeSettingsToDb(normalizeSettings(payload.settings as unknown as Record<string, unknown>));
      }

      if (Array.isArray(payload.salesInvoices)) {
        const insertIgnoreSale = db.prepare(
          `INSERT OR IGNORE INTO sales_invoices (id, invoice_number, created_at, created_by_user_id, data_json)
           VALUES (?, ?, ?, ?, ?)`
        );
        for (const raw of payload.salesInvoices) {
          if (raw && typeof raw === 'object') {
            const rec = normalizeImportedSaleRecord(raw as unknown as Record<string, unknown>);
            insertIgnoreSale.run(
              rec.id,
              rec.invoiceNumber,
              rec.createdAt,
              authUser.id,
              JSON.stringify(rec)
            );
          }
        }
      }

      if (Array.isArray(payload.repairBills)) {
        const insertIgnoreRepair = db.prepare(
          `INSERT OR IGNORE INTO repair_bills (id, bill_number, created_at, created_by_user_id, data_json)
           VALUES (?, ?, ?, ?, ?)`
        );
        for (const raw of payload.repairBills) {
          if (raw && typeof raw === 'object') {
            const rec = normalizeImportedRepairRecord(raw as unknown as Record<string, unknown>);
            insertIgnoreRepair.run(
              rec.id,
              rec.billNumber,
              rec.createdAt,
              authUser.id,
              JSON.stringify(rec)
            );
          }
        }
      }

      if (payload.counters?.sale && typeof payload.counters.sale === 'object') {
        for (const [monthKey, seq] of Object.entries(payload.counters.sale)) {
          if (typeof seq === 'number' && Number.isFinite(seq)) {
            const existing = db
              .prepare("SELECT last_seq FROM counters WHERE counter_type = 'sale' AND month_key = ?")
              .get(monthKey) as { last_seq: number } | undefined;
            db.prepare(
              "INSERT OR REPLACE INTO counters (counter_type, month_key, last_seq) VALUES ('sale', ?, ?)"
            ).run(monthKey, Math.max(existing?.last_seq ?? 0, seq));
          }
        }
      }

      if (payload.counters?.repair && typeof payload.counters.repair === 'object') {
        for (const [monthKey, seq] of Object.entries(payload.counters.repair)) {
          if (typeof seq === 'number' && Number.isFinite(seq)) {
            const existing = db
              .prepare("SELECT last_seq FROM counters WHERE counter_type = 'repair' AND month_key = ?")
              .get(monthKey) as { last_seq: number } | undefined;
            db.prepare(
              "INSERT OR REPLACE INTO counters (counter_type, month_key, last_seq) VALUES ('repair', ?, ?)"
            ).run(monthKey, Math.max(existing?.last_seq ?? 0, seq));
          }
        }
      }

      return {
        settings: readSettingsFromDb(),
        salesInvoices: readAllSalesInvoices(),
        repairBills: readAllRepairBills(),
      };
    });

    res.json(result);
  });

  return router;
}
