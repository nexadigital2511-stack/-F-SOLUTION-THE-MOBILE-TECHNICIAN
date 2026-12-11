import { AlertCircle, Check, FilePlus2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { PaymentMethod, SalesInvoiceDraft, ShopSettings } from '../types/billing';
import { calculateGstBreakdown, formatINR } from '../utils/format';

interface NewInvoiceFormProps {
  settings: ShopSettings;
  onGenerateInvoice: (draft: SalesInvoiceDraft) => void;
}

type FieldKey =
  | 'customerName'
  | 'customerMobile'
  | 'productName'
  | 'phoneModel'
  | 'imei'
  | 'warrantyMonths'
  | 'price'
  | 'discount';

const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'UPI', 'Card', 'EMI'];

export function NewInvoiceForm({ settings, onGenerateInvoice }: NewInvoiceFormProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const [productName, setProductName] = useState('');
  const [phoneModel, setPhoneModel] = useState('');
  const [imei, setImei] = useState('');
  const [warrantyStr, setWarrantyStr] = useState('15');
  const [priceStr, setPriceStr] = useState('');
  const [discountStr, setDiscountStr] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});

  const fieldRefs = useRef<Partial<Record<FieldKey, HTMLElement | null>>>({});

  const totals = useMemo(() => {
    const subtotal = Math.max(0, Number.parseFloat(priceStr) || 0);
    const discount = Math.max(0, Number.parseFloat(discountStr) || 0);
    const totalAmount = Math.max(0, subtotal - discount);
    return { subtotal, discount, totalAmount };
  }, [priceStr, discountStr]);

  const gstPreview = useMemo(() => {
    if (!settings.gstEnabled || settings.gstRate <= 0) return null;
    return calculateGstBreakdown(totals.totalAmount, settings.gstRate);
  }, [settings.gstEnabled, settings.gstRate, totals.totalAmount]);

  const clearError = (key: FieldKey) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const nextErrors: Partial<Record<FieldKey, string>> = {};
    const orderedKeys: FieldKey[] = [
      'customerName',
      'customerMobile',
      'productName',
      'phoneModel',
      'imei',
      'warrantyMonths',
      'price',
      'discount',
    ];

    if (!customerName.trim()) {
      nextErrors.customerName = 'Customer name is required.';
    }

    const cleanMobile = customerMobile.replace(/\D/g, '');
    if (cleanMobile.length !== 10) {
      nextErrors.customerMobile = 'Enter a valid 10-digit mobile number.';
    }

    if (!productName.trim()) {
      nextErrors.productName = 'Product name is required.';
    }

    if (!phoneModel.trim()) {
      nextErrors.phoneModel = 'Phone model is required.';
    }

    const cleanImei = imei.replace(/\D/g, '');
    if (imei.trim().length > 0 && cleanImei.length !== 15) {
      nextErrors.imei = 'IMEI must be exactly 15 digits.';
    }

    const parsedWarranty = warrantyStr.trim() === '' ? 15 : Number.parseInt(warrantyStr, 10);
    if (!Number.isFinite(parsedWarranty) || parsedWarranty < 0) {
      nextErrors.warrantyMonths = 'Enter valid warranty months (0 or more).';
    }

    const parsedPrice = Number.parseFloat(priceStr);
    if (!priceStr.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      nextErrors.price = 'Enter a valid product price in INR.';
    }

    const parsedDiscount = discountStr.trim() === '' ? 0 : Number.parseFloat(discountStr);
    if (!Number.isFinite(parsedDiscount) || parsedDiscount < 0) {
      nextErrors.discount = 'Discount cannot be negative.';
    } else if (Number.isFinite(parsedPrice) && parsedDiscount > parsedPrice) {
      nextErrors.discount = 'Discount cannot exceed product price.';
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
      productName: productName.trim(),
      phoneModel: phoneModel.trim(),
      imei: cleanImei,
      warrantyMonths: parsedWarranty,
      price: parsedPrice,
      discount: parsedDiscount,
      paymentMethod,
    });

    setCustomerName('');
    setCustomerMobile('');
    setProductName('');
    setPhoneModel('');
    setImei('');
    setWarrantyStr('15');
    setPriceStr('');
    setDiscountStr('0');
    setPaymentMethod('Cash');
    setErrors({});
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="lg:grid lg:grid-cols-12 lg:items-start lg:gap-8">
        <div className="space-y-5 lg:col-span-7">
          {/* Customer Details */}
          <section className="rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-white">Customer Details</h2>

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
            </div>
          </section>

          {/* Product Details */}
          <section className="rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-white">Product Details</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sale-productName" className="block text-sm font-medium text-neutral-200 mb-2">
                  Product Name <span className="text-[#FF4D6D]">*</span>
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.productName = el;
                  }}
                  id="sale-productName"
                  type="text"
                  placeholder="e.g. Samsung Smartphone"
                  value={productName}
                  onChange={(e) => {
                    setProductName(e.target.value);
                    clearError('productName');
                  }}
                  aria-invalid={Boolean(errors.productName)}
                  className={inputClass(Boolean(errors.productName))}
                />
                {errors.productName && <FieldError message={errors.productName} />}
              </div>

              <div>
                <label htmlFor="sale-phoneModel" className="block text-sm font-medium text-neutral-200 mb-2">
                  Phone Model <span className="text-[#FF4D6D]">*</span>
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.phoneModel = el;
                  }}
                  id="sale-phoneModel"
                  type="text"
                  placeholder="e.g. Galaxy S24 Ultra 256GB"
                  value={phoneModel}
                  onChange={(e) => {
                    setPhoneModel(e.target.value);
                    clearError('phoneModel');
                  }}
                  aria-invalid={Boolean(errors.phoneModel)}
                  className={inputClass(Boolean(errors.phoneModel))}
                />
                {errors.phoneModel && <FieldError message={errors.phoneModel} />}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="sale-imei" className="block text-sm font-medium text-neutral-200">
                    IMEI Number (15 digits)
                  </label>
                  <span className="text-xs text-[#A1A1AA]">Optional</span>
                </div>
                <input
                  ref={(el) => {
                    fieldRefs.current.imei = el;
                  }}
                  id="sale-imei"
                  type="tel"
                  inputMode="numeric"
                  maxLength={15}
                  placeholder="15-digit IMEI"
                  value={imei}
                  onChange={(e) => {
                    setImei(e.target.value.replace(/\D/g, '').slice(0, 15));
                    clearError('imei');
                  }}
                  aria-invalid={Boolean(errors.imei)}
                  className={`${inputClass(Boolean(errors.imei))} font-mono tabular-nums`}
                />
                {errors.imei && <FieldError message={errors.imei} />}
              </div>

              <div>
                <label htmlFor="sale-warranty" className="block text-sm font-medium text-neutral-200 mb-2">
                  Warranty (Months)
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.warrantyMonths = el;
                  }}
                  id="sale-warranty"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  value={warrantyStr}
                  onChange={(e) => {
                    setWarrantyStr(e.target.value);
                    clearError('warrantyMonths');
                  }}
                  aria-invalid={Boolean(errors.warrantyMonths)}
                  className={`${inputClass(Boolean(errors.warrantyMonths))} tabular-nums`}
                />
                {errors.warrantyMonths && <FieldError message={errors.warrantyMonths} />}
              </div>
            </div>
          </section>

          {/* Payment Details */}
          <section className="rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-white">Payment Details</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sale-price" className="block text-sm font-medium text-neutral-200 mb-2">
                  Product Price (INR) <span className="text-[#FF4D6D]">*</span>
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base font-semibold text-[#A1A1AA]">
                    ₹
                  </span>
                  <input
                    ref={(el) => {
                      fieldRefs.current.price = el;
                    }}
                    id="sale-price"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    step="1"
                    placeholder="0"
                    value={priceStr}
                    onChange={(e) => {
                      setPriceStr(e.target.value);
                      clearError('price');
                      clearError('discount');
                    }}
                    aria-invalid={Boolean(errors.price)}
                    className={`${inputClass(Boolean(errors.price))} pl-9 tabular-nums`}
                  />
                </div>
                {errors.price && <FieldError message={errors.price} />}
              </div>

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
                    placeholder="0"
                    value={discountStr}
                    onChange={(e) => {
                      setDiscountStr(e.target.value);
                      clearError('discount');
                    }}
                    aria-invalid={Boolean(errors.discount)}
                    className={`${inputClass(Boolean(errors.discount))} pl-9 tabular-nums`}
                  />
                </div>
                {errors.discount && <FieldError message={errors.discount} />}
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
                  <span>Subtotal</span>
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
                      <span>Taxable Value</span>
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

              <div className="pt-3 border-t border-white/10 flex items-baseline justify-between gap-4">
                <span className="text-base font-bold text-white">Total Amount</span>
                <span className="text-3xl font-extrabold tabular-nums tracking-tight text-white">
                  {formatINR(totals.totalAmount)}
                </span>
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
