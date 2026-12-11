import { AlertCircle, Check, FilePlus2, Plus, Trash2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { PaymentMethod, SalesInvoiceDraft, ShopSettings } from '../types/billing';
import {
  calculateGstBreakdown,
  formatDateInputValue,
  formatINR,
  numberToIndianWords,
} from '../utils/format';

interface NewInvoiceFormProps {
  settings: ShopSettings;
  onGenerateInvoice: (draft: SalesInvoiceDraft) => void;
}

interface DraftItemRow {
  id: string;
  productName: string;
  phoneModel: string;
  imei: string;
  warrantyStr: string;
  qtyStr: string;
  rateStr: string;
}

const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'UPI', 'Card', 'EMI'];

function createEmptyItemRow(): DraftItemRow {
  return {
    id: `row_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    productName: '',
    phoneModel: '',
    imei: '',
    warrantyStr: '15',
    qtyStr: '1',
    rateStr: '',
  };
}

export function NewInvoiceForm({ settings, onGenerateInvoice }: NewInvoiceFormProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [dueDate, setDueDate] = useState(() => formatDateInputValue(new Date()));
  const [sameAsBilling, setSameAsBilling] = useState(true);
  const [shipToName, setShipToName] = useState('');
  const [shipToAddress, setShipToAddress] = useState('');

  const [items, setItems] = useState<DraftItemRow[]>(() => [createEmptyItemRow()]);
  const [discountStr, setDiscountStr] = useState('0');
  const [fullPaymentReceived, setFullPaymentReceived] = useState(true);
  const [receivedAmountStr, setReceivedAmountStr] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const fieldRefs = useRef<Record<string, HTMLElement | null>>({});

  const totals = useMemo(() => {
    const subtotal = items.reduce((sum, row) => {
      const qty = Math.max(1, Number.parseInt(row.qtyStr, 10) || 1);
      const rate = Math.max(0, Number.parseFloat(row.rateStr) || 0);
      return sum + qty * rate;
    }, 0);
    const discount = Math.max(0, Number.parseFloat(discountStr) || 0);
    const totalAmount = Math.max(0, subtotal - discount);
    const receivedAmount = fullPaymentReceived
      ? totalAmount
      : Math.max(0, Math.min(totalAmount, Number.parseFloat(receivedAmountStr) || 0));
    const balanceDue = Math.max(0, totalAmount - receivedAmount);

    return { subtotal, discount, totalAmount, receivedAmount, balanceDue };
  }, [items, discountStr, fullPaymentReceived, receivedAmountStr]);

  const gstPreview = useMemo(() => {
    if (!settings.gstEnabled || settings.gstRate <= 0) return null;
    return calculateGstBreakdown(totals.totalAmount, settings.gstRate);
  }, [settings.gstEnabled, settings.gstRate, totals.totalAmount]);

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const updateItem = (index: number, patch: Partial<DraftItemRow>) => {
    setItems((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const addItemRow = () => {
    setItems((prev) => [...prev, createEmptyItemRow()]);
  };

  const removeItemRow = (index: number) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const nextErrors: Record<string, string> = {};
    const orderedKeys: string[] = ['customerName', 'customerMobile'];

    if (!customerName.trim()) {
      nextErrors.customerName = 'Customer name is required.';
    }

    const cleanMobile = customerMobile.replace(/\D/g, '');
    if (cleanMobile.length !== 10) {
      nextErrors.customerMobile = 'Enter a valid 10-digit mobile number.';
    }

    let subtotalCalc = 0;
    items.forEach((row, idx) => {
      const kProd = `item_${idx}_productName`;
      const kModel = `item_${idx}_phoneModel`;
      const kImei = `item_${idx}_imei`;
      const kQty = `item_${idx}_qty`;
      const kRate = `item_${idx}_rate`;
      const kWar = `item_${idx}_warranty`;
      orderedKeys.push(kProd, kModel, kImei, kWar, kQty, kRate);

      if (!row.productName.trim()) {
        nextErrors[kProd] = 'Product name is required.';
      }
      if (!row.phoneModel.trim()) {
        nextErrors[kModel] = 'Phone model is required.';
      }
      const cleanImei = row.imei.replace(/\D/g, '');
      if (row.imei.trim().length > 0 && cleanImei.length !== 15) {
        nextErrors[kImei] = 'IMEI must be exactly 15 digits.';
      }
      const parsedQty = Number.parseInt(row.qtyStr, 10);
      if (!Number.isFinite(parsedQty) || parsedQty < 1) {
        nextErrors[kQty] = 'Min qty 1.';
      }
      const parsedRate = Number.parseFloat(row.rateStr);
      if (!row.rateStr.trim() || !Number.isFinite(parsedRate) || parsedRate <= 0) {
        nextErrors[kRate] = 'Enter a valid rate in INR.';
      }
      const parsedWar = row.warrantyStr.trim() === '' ? 15 : Number.parseInt(row.warrantyStr, 10);
      if (!Number.isFinite(parsedWar) || parsedWar < 0) {
        nextErrors[kWar] = 'Invalid warranty.';
      }

      if (Number.isFinite(parsedQty) && Number.isFinite(parsedRate)) {
        subtotalCalc += Math.max(1, parsedQty) * Math.max(0, parsedRate);
      }
    });

    orderedKeys.push('discount', 'receivedAmount');

    const parsedDiscount = discountStr.trim() === '' ? 0 : Number.parseFloat(discountStr);
    if (!Number.isFinite(parsedDiscount) || parsedDiscount < 0) {
      nextErrors.discount = 'Discount cannot be negative.';
    } else if (parsedDiscount > subtotalCalc) {
      nextErrors.discount = 'Discount cannot exceed subtotal.';
    }

    const totalNet = Math.max(0, subtotalCalc - (Number.isFinite(parsedDiscount) ? parsedDiscount : 0));
    const parsedReceived = fullPaymentReceived
      ? totalNet
      : receivedAmountStr.trim() === ''
        ? 0
        : Number.parseFloat(receivedAmountStr);

    if (!fullPaymentReceived) {
      if (!Number.isFinite(parsedReceived) || parsedReceived < 0) {
        nextErrors.receivedAmount = 'Received amount cannot be negative.';
      } else if (parsedReceived > totalNet) {
        nextErrors.receivedAmount = 'Received amount cannot exceed total amount.';
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      const firstInvalid = orderedKeys.find((k) => nextErrors[k]);
      if (firstInvalid) {
        const el = fieldRefs.current[firstInvalid];
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.focus();
        }
      }
      return;
    }

    onGenerateInvoice({
      customerName: customerName.trim(),
      customerMobile: cleanMobile,
      customerAddress: customerAddress.trim(),
      shipToName: sameAsBilling ? customerName.trim() : shipToName.trim() || customerName.trim(),
      shipToAddress: sameAsBilling
        ? customerAddress.trim()
        : shipToAddress.trim() || customerAddress.trim(),
      dueDate,
      items: items.map((row) => ({
        id: row.id,
        productName: row.productName.trim(),
        phoneModel: row.phoneModel.trim(),
        imei: row.imei.replace(/\D/g, ''),
        warrantyMonths:
          row.warrantyStr.trim() === '' ? 15 : Math.max(0, Number.parseInt(row.warrantyStr, 10)),
        qty: Math.max(1, Number.parseInt(row.qtyStr, 10) || 1),
        rate: Number.parseFloat(row.rateStr),
      })),
      discount: parsedDiscount,
      receivedAmount: parsedReceived,
      paymentMethod,
      termsAndConditions: settings.defaultTerms,
    });

    setCustomerName('');
    setCustomerMobile('');
    setCustomerAddress('');
    setDueDate(formatDateInputValue(new Date()));
    setSameAsBilling(true);
    setShipToName('');
    setShipToAddress('');
    setItems([createEmptyItemRow()]);
    setDiscountStr('0');
    setFullPaymentReceived(true);
    setReceivedAmountStr('0');
    setPaymentMethod('Cash');
    setErrors({});
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="lg:grid lg:grid-cols-12 lg:items-start lg:gap-8">
        <div className="space-y-5 lg:col-span-7">
          {/* Customer Details (Bill To & Ship To) */}
          <section className="rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-white">Customer &amp; Billing Details</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sale-customerName" className="block text-sm font-medium text-neutral-200 mb-2">
                  Customer Name <span className="text-[#FF4D6D]">*</span>
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.customerName = el;
                  }}
                  id="sale-customerName"
                  type="text"
                  autoComplete="name"
                  placeholder="e.g. Rahul Patel"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    clearError('customerName');
                  }}
                  aria-invalid={Boolean(errors.customerName)}
                  className={inputClass(Boolean(errors.customerName))}
                />
                {errors.customerName && <FieldError message={errors.customerName} />}
              </div>

              <div>
                <label htmlFor="sale-customerMobile" className="block text-sm font-medium text-neutral-200 mb-2">
                  Customer Mobile Number <span className="text-[#FF4D6D]">*</span>
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.customerMobile = el;
                  }}
                  id="sale-customerMobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  placeholder="10-digit mobile number"
                  value={customerMobile}
                  onChange={(e) => {
                    setCustomerMobile(e.target.value.replace(/\D/g, '').slice(0, 10));
                    clearError('customerMobile');
                  }}
                  aria-invalid={Boolean(errors.customerMobile)}
                  className={`${inputClass(Boolean(errors.customerMobile))} tabular-nums`}
                />
                {errors.customerMobile && <FieldError message={errors.customerMobile} />}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="sale-customerAddress" className="block text-sm font-medium text-neutral-200">
                    Billing Address
                  </label>
                  <span className="text-xs text-[#A1A1AA]">Optional</span>
                </div>
                <input
                  id="sale-customerAddress"
                  type="text"
                  placeholder="City / Area / Address"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  className={inputClass(false)}
                />
              </div>

              <div>
                <label htmlFor="sale-dueDate" className="block text-sm font-medium text-neutral-200 mb-2">
                  Due Date
                </label>
                <input
                  id="sale-dueDate"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className={`${inputClass(false)} tabular-nums`}
                />
              </div>
            </div>

            <div className="pt-2 border-t border-white/10">
              <div className="flex min-h-[44px] items-center justify-between gap-4">
                <span className="text-sm font-medium text-neutral-200">
                  Ship To same as Bill To
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={sameAsBilling}
                  aria-label="Ship To same as Bill To"
                  onClick={() => setSameAsBilling((p) => !p)}
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                    sameAsBilling
                      ? 'border-[#00BFFF] bg-[#00BFFF]'
                      : 'border-white/20 bg-[#050505]'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      sameAsBilling ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {!sameAsBilling && (
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="sale-shipName" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                      Shipping Name
                    </label>
                    <input
                      id="sale-shipName"
                      type="text"
                      placeholder="Recipient name"
                      value={shipToName}
                      onChange={(e) => setShipToName(e.target.value)}
                      className={inputClass(false)}
                    />
                  </div>
                  <div>
                    <label htmlFor="sale-shipAddr" className="block text-xs font-medium text-[#A1A1AA] mb-1.5">
                      Shipping Address
                    </label>
                    <input
                      id="sale-shipAddr"
                      type="text"
                      placeholder="Shipping address"
                      value={shipToAddress}
                      onChange={(e) => setShipToAddress(e.target.value)}
                      className={inputClass(false)}
                    />
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Product Items (Multi-row support) */}
          <section className="rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-white">Product Details</h2>
              <button
                type="button"
                onClick={addItemRow}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#00BFFF]/40 bg-[#00BFFF]/10 px-3.5 py-2 text-xs font-bold text-[#00BFFF] hover:bg-[#00BFFF]/20"
              >
                <Plus className="h-4 w-4" />
                <span>Add Product</span>
              </button>
            </div>

            <div className="space-y-5">
              {items.map((row, idx) => {
                const qty = Math.max(1, Number.parseInt(row.qtyStr, 10) || 1);
                const rate = Math.max(0, Number.parseFloat(row.rateStr) || 0);
                const rowAmt = qty * rate;

                return (
                  <div
                    key={row.id}
                    className="rounded-xl border border-white/10 bg-[#050505] p-4 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">
                        Item {idx + 1}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold tabular-nums text-white">
                          Amount: {formatINR(rowAmt)}
                        </span>
                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeItemRow(idx)}
                            aria-label={`Remove item ${idx + 1}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-white/10 hover:text-[#FF4D6D]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor={`item-${idx}-product`}
                          className="block text-sm font-medium text-neutral-200 mb-2"
                        >
                          Product Name <span className="text-[#FF4D6D]">*</span>
                        </label>
                        <input
                          ref={(el) => {
                            fieldRefs.current[`item_${idx}_productName`] = el;
                          }}
                          id={`item-${idx}-product`}
                          type="text"
                          placeholder="e.g. Samsung Smartphone"
                          value={row.productName}
                          onChange={(e) => {
                            updateItem(idx, { productName: e.target.value });
                            clearError(`item_${idx}_productName`);
                          }}
                          className={inputClass(Boolean(errors[`item_${idx}_productName`]))}
                        />
                        {errors[`item_${idx}_productName`] && (
                          <FieldError message={errors[`item_${idx}_productName`]} />
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor={`item-${idx}-model`}
                          className="block text-sm font-medium text-neutral-200 mb-2"
                        >
                          Phone Model <span className="text-[#FF4D6D]">*</span>
                        </label>
                        <input
                          ref={(el) => {
                            fieldRefs.current[`item_${idx}_phoneModel`] = el;
                          }}
                          id={`item-${idx}-model`}
                          type="text"
                          placeholder="e.g. Galaxy S24 Ultra 256GB"
                          value={row.phoneModel}
                          onChange={(e) => {
                            updateItem(idx, { phoneModel: e.target.value });
                            clearError(`item_${idx}_phoneModel`);
                          }}
                          className={inputClass(Boolean(errors[`item_${idx}_phoneModel`]))}
                        />
                        {errors[`item_${idx}_phoneModel`] && (
                          <FieldError message={errors[`item_${idx}_phoneModel`]} />
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label
                            htmlFor={`item-${idx}-imei`}
                            className="block text-sm font-medium text-neutral-200"
                          >
                            IMEI / Serial Number
                          </label>
                          <span className="text-xs text-[#A1A1AA]">Optional</span>
                        </div>
                        <input
                          ref={(el) => {
                            fieldRefs.current[`item_${idx}_imei`] = el;
                          }}
                          id={`item-${idx}-imei`}
                          type="tel"
                          inputMode="numeric"
                          maxLength={15}
                          placeholder="15-digit IMEI"
                          value={row.imei}
                          onChange={(e) => {
                            updateItem(idx, {
                              imei: e.target.value.replace(/\D/g, '').slice(0, 15),
                            });
                            clearError(`item_${idx}_imei`);
                          }}
                          className={`${inputClass(Boolean(errors[`item_${idx}_imei`]))} font-mono tabular-nums`}
                        />
                        {errors[`item_${idx}_imei`] && (
                          <FieldError message={errors[`item_${idx}_imei`]} />
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-2.5">
                        <div>
                          <label
                            htmlFor={`item-${idx}-qty`}
                            className="block text-xs font-medium text-neutral-200 mb-2"
                          >
                            Qty
                          </label>
                          <input
                            ref={(el) => {
                              fieldRefs.current[`item_${idx}_qty`] = el;
                            }}
                            id={`item-${idx}-qty`}
                            type="number"
                            inputMode="numeric"
                            min="1"
                            step="1"
                            value={row.qtyStr}
                            onChange={(e) => {
                              updateItem(idx, { qtyStr: e.target.value });
                              clearError(`item_${idx}_qty`);
                            }}
                            className={`${inputClass(Boolean(errors[`item_${idx}_qty`]))} px-3 tabular-nums`}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`item-${idx}-warranty`}
                            className="block text-xs font-medium text-neutral-200 mb-2"
                          >
                            Warranty (m)
                          </label>
                          <input
                            ref={(el) => {
                              fieldRefs.current[`item_${idx}_warranty`] = el;
                            }}
                            id={`item-${idx}-warranty`}
                            type="number"
                            inputMode="numeric"
                            min="0"
                            step="1"
                            value={row.warrantyStr}
                            onChange={(e) => {
                              updateItem(idx, { warrantyStr: e.target.value });
                              clearError(`item_${idx}_warranty`);
                            }}
                            className={`${inputClass(Boolean(errors[`item_${idx}_warranty`]))} px-3 tabular-nums`}
                          />
                        </div>

                        <div>
                          <label
                            htmlFor={`item-${idx}-rate`}
                            className="block text-xs font-medium text-neutral-200 mb-2"
                          >
                            Rate (₹) <span className="text-[#FF4D6D]">*</span>
                          </label>
                          <input
                            ref={(el) => {
                              fieldRefs.current[`item_${idx}_rate`] = el;
                            }}
                            id={`item-${idx}-rate`}
                            type="number"
                            inputMode="numeric"
                            min="0"
                            step="1"
                            placeholder="0"
                            value={row.rateStr}
                            onChange={(e) => {
                              updateItem(idx, { rateStr: e.target.value });
                              clearError(`item_${idx}_rate`);
                              clearError('discount');
                            }}
                            className={`${inputClass(Boolean(errors[`item_${idx}_rate`]))} px-3 tabular-nums`}
                          />
                        </div>
                      </div>
                    </div>
                    {errors[`item_${idx}_rate`] && (
                      <FieldError message={errors[`item_${idx}_rate`]} />
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Payment Details */}
          <section className="rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-white">Payment Details</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="sale-discount" className="block text-sm font-medium text-neutral-200">
                    Discount (INR)
                  </label>
                  <span className="text-xs text-[#A1A1AA]">Optional</span>
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base font-semibold text-[#A1A1AA]">
                    ₹
                  </span>
                  <input
                    ref={(el) => {
                      fieldRefs.current.discount = el;
                    }}
                    id="sale-discount"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    step="1"
                    value={discountStr}
                    onChange={(e) => {
                      setDiscountStr(e.target.value);
                      clearError('discount');
                    }}
                    className={`${inputClass(Boolean(errors.discount))} pl-9 tabular-nums`}
                  />
                </div>
                {errors.discount && <FieldError message={errors.discount} />}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="sale-received" className="block text-sm font-medium text-neutral-200">
                    Received Amount (INR)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setFullPaymentReceived((prev) => !prev);
                      clearError('receivedAmount');
                    }}
                    className="text-xs font-semibold text-[#00BFFF] hover:underline"
                  >
                    {fullPaymentReceived ? 'Enter partial' : 'Mark full paid'}
                  </button>
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base font-semibold text-[#A1A1AA]">
                    ₹
                  </span>
                  <input
                    ref={(el) => {
                      fieldRefs.current.receivedAmount = el;
                    }}
                    id="sale-received"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    step="1"
                    disabled={fullPaymentReceived}
                    value={fullPaymentReceived ? String(totals.totalAmount) : receivedAmountStr}
                    onChange={(e) => {
                      setReceivedAmountStr(e.target.value);
                      clearError('receivedAmount');
                    }}
                    className={`${inputClass(Boolean(errors.receivedAmount))} pl-9 tabular-nums disabled:opacity-70`}
                  />
                </div>
                {errors.receivedAmount && <FieldError message={errors.receivedAmount} />}
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-neutral-200 mb-3">
                Payment Method
              </span>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" role="radiogroup" aria-label="Payment method">
                {PAYMENT_METHODS.map((method) => {
                  const selected = paymentMethod === method;
                  return (
                    <button
                      key={method}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setPaymentMethod(method)}
                      className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98] ${
                        selected
                          ? 'border-[#00BFFF] bg-[#00BFFF]/15 text-[#00BFFF]'
                          : 'border-white/15 bg-[#050505] text-[#A1A1AA] hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {selected && <Check className="h-4 w-4 shrink-0" />}
                      <span>{method}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        {/* Live Calculation Summary */}
        <aside className="mt-5 lg:mt-0 lg:col-span-5 lg:sticky lg:top-8">
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6 space-y-5">
            <div className="pointer-events-none absolute -top-20 -right-20 h-44 w-44 rounded-full bg-[#FF8C00]/15 blur-3xl" />

            <div className="relative space-y-4">
              <h2 className="text-sm font-semibold text-[#A1A1AA]">Live Calculation</h2>

              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between text-neutral-300">
                  <span>Subtotal ({items.length} {items.length === 1 ? 'item' : 'items'})</span>
                  <span className="tabular-nums font-medium text-white">
                    {formatINR(totals.subtotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-neutral-300">
                  <span>Discount</span>
                  <span className="tabular-nums font-medium text-[#00BFFF]">
                    -{formatINR(totals.discount)}
                  </span>
                </div>

                {gstPreview && (
                  <div className="pt-2.5 border-t border-white/10 space-y-1.5 text-xs text-[#A1A1AA]">
                    <div className="flex items-center justify-between">
                      <span>Taxable Amount</span>
                      <span className="tabular-nums">{formatINR(gstPreview.taxable, 2)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>CGST ({gstPreview.halfRate}%)</span>
                      <span className="tabular-nums">{formatINR(gstPreview.cgst, 2)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>SGST ({gstPreview.halfRate}%)</span>
                      <span className="tabular-nums">{formatINR(gstPreview.sgst, 2)}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-white/10 space-y-2">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-base font-bold text-white">Total Amount</span>
                  <span className="text-3xl font-extrabold tabular-nums tracking-tight text-white">
                    {formatINR(totals.totalAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
                  <span>Received</span>
                  <span className="tabular-nums font-medium text-neutral-200">
                    {formatINR(totals.receivedAmount)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
                  <span>Balance Due</span>
                  <span className="tabular-nums font-semibold text-[#FF8C00]">
                    {formatINR(totals.balanceDue)}
                  </span>
                </div>
                <p className="pt-2 text-xs leading-relaxed text-[#A1A1AA]">
                  {numberToIndianWords(totals.totalAmount)}
                </p>
              </div>

              <button
                type="submit"
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl brand-orange-gradient px-6 py-3.5 text-base font-bold text-white shadow-lg shadow-[#FF8C00]/20 transition hover:brightness-110 active:scale-[0.98]"
              >
                <FilePlus2 className="h-5 w-5" />
                <span>Generate Invoice</span>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </form>
  );
}

function inputClass(hasError: boolean): string {
  return `min-h-[48px] w-full rounded-xl border bg-[#050505] px-4 py-3 text-sm sm:text-base text-white placeholder:text-neutral-600 focus:outline-none focus:ring-2 ${
    hasError
      ? 'border-[#FF4D6D] focus:ring-[#FF4D6D]/40'
      : 'border-white/15 focus:border-[#00BFFF] focus:ring-[#00BFFF]/30'
  }`;
}

function FieldError({ message }: { message: string }) {
  return (
    <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#FF4D6D]">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      <span>{message}</span>
    </p>
  );
}
