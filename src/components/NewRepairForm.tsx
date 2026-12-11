import { AlertCircle, Check, Wrench } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { PaymentMethod, RepairBillDraft, ShopSettings } from '../types/billing';
import {
  calculateGstBreakdown,
  formatDateInputValue,
  formatINR,
  numberToIndianWords,
} from '../utils/format';

interface NewRepairFormProps {
  settings: ShopSettings;
  onGenerateRepairBill: (draft: RepairBillDraft) => void;
}

type FieldKey =
  | 'customerName'
  | 'customerMobile'
  | 'productName'
  | 'mobileBrand'
  | 'mobileModel'
  | 'imei'
  | 'problemComplaint'
  | 'repairingDescription'
  | 'partsCost'
  | 'labourCharges'
  | 'warrantyMonths'
  | 'discount'
  | 'advancePayment';

const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'UPI', 'Card', 'EMI'];

export function NewRepairForm({ settings, onGenerateRepairBill }: NewRepairFormProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [dueDate, setDueDate] = useState(() => formatDateInputValue(new Date()));
  const [productName, setProductName] = useState('Mobile Phone');
  const [mobileBrand, setMobileBrand] = useState('');
  const [mobileModel, setMobileModel] = useState('');
  const [imei, setImei] = useState('');
  const [problemComplaint, setProblemComplaint] = useState('');
  const [repairingDescription, setRepairingDescription] = useState('');
  const [partsUsed, setPartsUsed] = useState('');
  const [partsCostStr, setPartsCostStr] = useState('0');
  const [labourChargesStr, setLabourChargesStr] = useState('0');
  const [warrantyStr, setWarrantyStr] = useState('15');
  const [discountStr, setDiscountStr] = useState('0');
  const [advancePaymentStr, setAdvancePaymentStr] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});

  const fieldRefs = useRef<Partial<Record<FieldKey, HTMLElement | null>>>({});

  const totals = useMemo(() => {
    const partsCost = Math.max(0, Number.parseFloat(partsCostStr) || 0);
    const labourCharges = Math.max(0, Number.parseFloat(labourChargesStr) || 0);
    const subtotalCost = partsCost + labourCharges;
    const discount = Math.max(0, Number.parseFloat(discountStr) || 0);
    const totalAmount = Math.max(0, subtotalCost - discount);
    const advancePayment = Math.max(0, Number.parseFloat(advancePaymentStr) || 0);
    const remainingBalance = Math.max(0, totalAmount - advancePayment);

    return {
      partsCost,
      labourCharges,
      subtotalCost,
      discount,
      totalAmount,
      advancePayment,
      remainingBalance,
    };
  }, [partsCostStr, labourChargesStr, discountStr, advancePaymentStr]);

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
      'mobileBrand',
      'mobileModel',
      'imei',
      'problemComplaint',
      'repairingDescription',
      'partsCost',
      'labourCharges',
      'warrantyMonths',
      'discount',
      'advancePayment',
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

    if (!mobileBrand.trim()) {
      nextErrors.mobileBrand = 'Mobile brand is required.';
    }

    if (!mobileModel.trim()) {
      nextErrors.mobileModel = 'Mobile model is required.';
    }

    const cleanImei = imei.replace(/\D/g, '');
    if (imei.trim().length > 0 && cleanImei.length !== 15) {
      nextErrors.imei = 'IMEI must be exactly 15 digits.';
    }

    if (!problemComplaint.trim()) {
      nextErrors.problemComplaint = 'Enter the customer complaint or problem.';
    }

    if (!repairingDescription.trim()) {
      nextErrors.repairingDescription = 'Enter the repairing description.';
    }

    const parsedPartsCost = partsCostStr.trim() === '' ? 0 : Number.parseFloat(partsCostStr);
    if (!Number.isFinite(parsedPartsCost) || parsedPartsCost < 0) {
      nextErrors.partsCost = 'Parts cost cannot be negative.';
    }

    const parsedLabour = labourChargesStr.trim() === '' ? 0 : Number.parseFloat(labourChargesStr);
    if (!Number.isFinite(parsedLabour) || parsedLabour < 0) {
      nextErrors.labourCharges = 'Labour charges cannot be negative.';
    }

    if (
      Number.isFinite(parsedPartsCost) &&
      Number.isFinite(parsedLabour) &&
      parsedPartsCost + parsedLabour <= 0
    ) {
      nextErrors.labourCharges = 'Enter parts cost or labour charges greater than zero.';
    }

    const parsedWarranty = warrantyStr.trim() === '' ? 15 : Number.parseInt(warrantyStr, 10);
    if (!Number.isFinite(parsedWarranty) || parsedWarranty < 0) {
      nextErrors.warrantyMonths = 'Enter valid warranty months (0 or more).';
    }

    const parsedDiscount = discountStr.trim() === '' ? 0 : Number.parseFloat(discountStr);
    const subtotal =
      (Number.isFinite(parsedPartsCost) ? parsedPartsCost : 0) +
      (Number.isFinite(parsedLabour) ? parsedLabour : 0);
    if (!Number.isFinite(parsedDiscount) || parsedDiscount < 0) {
      nextErrors.discount = 'Discount cannot be negative.';
    } else if (parsedDiscount > subtotal) {
      nextErrors.discount = 'Discount cannot exceed total repairing cost.';
    }

    const netTotal = Math.max(0, subtotal - (Number.isFinite(parsedDiscount) ? parsedDiscount : 0));
    const parsedAdvance =
      advancePaymentStr.trim() === '' ? 0 : Number.parseFloat(advancePaymentStr);
    if (!Number.isFinite(parsedAdvance) || parsedAdvance < 0) {
      nextErrors.advancePayment = 'Advance payment cannot be negative.';
    } else if (parsedAdvance > netTotal) {
      nextErrors.advancePayment = 'Advance payment cannot exceed total repairing cost.';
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

    onGenerateRepairBill({
      customerName: customerName.trim(),
      customerMobile: cleanMobile,
      customerAddress: customerAddress.trim(),
      dueDate,
      productName: productName.trim(),
      mobileBrand: mobileBrand.trim(),
      mobileModel: mobileModel.trim(),
      imei: cleanImei,
      problemComplaint: problemComplaint.trim(),
      repairingDescription: repairingDescription.trim(),
      partsUsed: partsUsed.trim(),
      partsCost: parsedPartsCost,
      labourCharges: parsedLabour,
      warrantyMonths: parsedWarranty,
      discount: parsedDiscount,
      advancePayment: parsedAdvance,
      paymentMethod,
      termsAndConditions: settings.defaultTerms,
    });

    setCustomerName('');
    setCustomerMobile('');
    setCustomerAddress('');
    setDueDate(formatDateInputValue(new Date()));
    setProductName('Mobile Phone');
    setMobileBrand('');
    setMobileModel('');
    setImei('');
    setProblemComplaint('');
    setRepairingDescription('');
    setPartsUsed('');
    setPartsCostStr('0');
    setLabourChargesStr('0');
    setWarrantyStr('15');
    setDiscountStr('0');
    setAdvancePaymentStr('0');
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
                <label htmlFor="rpr-customerName" className="block text-sm font-medium text-neutral-200 mb-2">
                  Customer Name <span className="text-[#FF4D6D]">*</span>
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.customerName = el;
                  }}
                  id="rpr-customerName"
                  type="text"
                  placeholder="e.g. Amit Verma"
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
                <label htmlFor="rpr-customerMobile" className="block text-sm font-medium text-neutral-200 mb-2">
                  Customer Mobile Number <span className="text-[#FF4D6D]">*</span>
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.customerMobile = el;
                  }}
                  id="rpr-customerMobile"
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
                  <label htmlFor="rpr-customerAddress" className="block text-sm font-medium text-neutral-200">
                    Customer Address
                  </label>
                  <span className="text-xs text-[#A1A1AA]">Optional</span>
                </div>
                <input
                  id="rpr-customerAddress"
                  type="text"
                  placeholder="City / Area / Address"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  className={inputClass(false)}
                />
              </div>

              <div>
                <label htmlFor="rpr-dueDate" className="block text-sm font-medium text-neutral-200 mb-2">
                  Delivery / Due Date
                </label>
                <input
                  id="rpr-dueDate"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className={`${inputClass(false)} tabular-nums`}
                />
              </div>
            </div>
          </section>

          {/* Device Details */}
          <section className="rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-white">Device Details</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="rpr-productName" className="block text-sm font-medium text-neutral-200 mb-2">
                  Product Name <span className="text-[#FF4D6D]">*</span>
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.productName = el;
                  }}
                  id="rpr-productName"
                  type="text"
                  placeholder="e.g. Mobile Phone"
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
                <label htmlFor="rpr-mobileBrand" className="block text-sm font-medium text-neutral-200 mb-2">
                  Mobile Brand <span className="text-[#FF4D6D]">*</span>
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.mobileBrand = el;
                  }}
                  id="rpr-mobileBrand"
                  type="text"
                  placeholder="e.g. Apple / Samsung / OnePlus"
                  value={mobileBrand}
                  onChange={(e) => {
                    setMobileBrand(e.target.value);
                    clearError('mobileBrand');
                  }}
                  aria-invalid={Boolean(errors.mobileBrand)}
                  className={inputClass(Boolean(errors.mobileBrand))}
                />
                {errors.mobileBrand && <FieldError message={errors.mobileBrand} />}
              </div>

              <div>
                <label htmlFor="rpr-mobileModel" className="block text-sm font-medium text-neutral-200 mb-2">
                  Mobile Model <span className="text-[#FF4D6D]">*</span>
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.mobileModel = el;
                  }}
                  id="rpr-mobileModel"
                  type="text"
                  placeholder="e.g. iPhone 14 Pro"
                  value={mobileModel}
                  onChange={(e) => {
                    setMobileModel(e.target.value);
                    clearError('mobileModel');
                  }}
                  aria-invalid={Boolean(errors.mobileModel)}
                  className={inputClass(Boolean(errors.mobileModel))}
                />
                {errors.mobileModel && <FieldError message={errors.mobileModel} />}
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="rpr-imei" className="block text-sm font-medium text-neutral-200">
                    IMEI Number
                  </label>
                  <span className="text-xs text-[#A1A1AA]">Optional</span>
                </div>
                <input
                  ref={(el) => {
                    fieldRefs.current.imei = el;
                  }}
                  id="rpr-imei"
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
            </div>
          </section>

          {/* Repairing Details */}
          <section className="rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-white">Repairing Details</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="rpr-problem" className="block text-sm font-medium text-neutral-200 mb-2">
                  Problem / Customer Complaint <span className="text-[#FF4D6D]">*</span>
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.problemComplaint = el;
                  }}
                  id="rpr-problem"
                  type="text"
                  placeholder="e.g. Cracked display, no touch"
                  value={problemComplaint}
                  onChange={(e) => {
                    setProblemComplaint(e.target.value);
                    clearError('problemComplaint');
                  }}
                  aria-invalid={Boolean(errors.problemComplaint)}
                  className={inputClass(Boolean(errors.problemComplaint))}
                />
                {errors.problemComplaint && <FieldError message={errors.problemComplaint} />}
              </div>

              <div>
                <label htmlFor="rpr-desc" className="block text-sm font-medium text-neutral-200 mb-2">
                  Repairing Description <span className="text-[#FF4D6D]">*</span>
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.repairingDescription = el;
                  }}
                  id="rpr-desc"
                  type="text"
                  placeholder="e.g. OLED display assembly replacement"
                  value={repairingDescription}
                  onChange={(e) => {
                    setRepairingDescription(e.target.value);
                    clearError('repairingDescription');
                  }}
                  aria-invalid={Boolean(errors.repairingDescription)}
                  className={inputClass(Boolean(errors.repairingDescription))}
                />
                {errors.repairingDescription && <FieldError message={errors.repairingDescription} />}
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="rpr-partsUsed" className="block text-sm font-medium text-neutral-200">
                    Parts Used
                  </label>
                  <span className="text-xs text-[#A1A1AA]">Optional</span>
                </div>
                <input
                  id="rpr-partsUsed"
                  type="text"
                  placeholder="e.g. Original OLED Screen, Display Adhesive"
                  value={partsUsed}
                  onChange={(e) => setPartsUsed(e.target.value)}
                  className={inputClass(false)}
                />
              </div>

              <div>
                <label htmlFor="rpr-partsCost" className="block text-sm font-medium text-neutral-200 mb-2">
                  Parts Cost (INR)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base font-semibold text-[#A1A1AA]">
                    ₹
                  </span>
                  <input
                    ref={(el) => {
                      fieldRefs.current.partsCost = el;
                    }}
                    id="rpr-partsCost"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    step="1"
                    value={partsCostStr}
                    onChange={(e) => {
                      setPartsCostStr(e.target.value);
                      clearError('partsCost');
                      clearError('labourCharges');
                      clearError('discount');
                      clearError('advancePayment');
                    }}
                    aria-invalid={Boolean(errors.partsCost)}
                    className={`${inputClass(Boolean(errors.partsCost))} pl-9 tabular-nums`}
                  />
                </div>
                {errors.partsCost && <FieldError message={errors.partsCost} />}
              </div>

              <div>
                <label htmlFor="rpr-labour" className="block text-sm font-medium text-neutral-200 mb-2">
                  Labour / Service Charges (INR)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base font-semibold text-[#A1A1AA]">
                    ₹
                  </span>
                  <input
                    ref={(el) => {
                      fieldRefs.current.labourCharges = el;
                    }}
                    id="rpr-labour"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    step="1"
                    value={labourChargesStr}
                    onChange={(e) => {
                      setLabourChargesStr(e.target.value);
                      clearError('labourCharges');
                      clearError('discount');
                      clearError('advancePayment');
                    }}
                    aria-invalid={Boolean(errors.labourCharges)}
                    className={`${inputClass(Boolean(errors.labourCharges))} pl-9 tabular-nums`}
                  />
                </div>
                {errors.labourCharges && <FieldError message={errors.labourCharges} />}
              </div>

              <div>
                <label htmlFor="rpr-warranty" className="block text-sm font-medium text-neutral-200 mb-2">
                  Repairing Warranty (Months)
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.warrantyMonths = el;
                  }}
                  id="rpr-warranty"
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
                <label htmlFor="rpr-discount" className="block text-sm font-medium text-neutral-200 mb-2">
                  Discount (INR)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base font-semibold text-[#A1A1AA]">
                    ₹
                  </span>
                  <input
                    ref={(el) => {
                      fieldRefs.current.discount = el;
                    }}
                    id="rpr-discount"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    step="1"
                    value={discountStr}
                    onChange={(e) => {
                      setDiscountStr(e.target.value);
                      clearError('discount');
                      clearError('advancePayment');
                    }}
                    aria-invalid={Boolean(errors.discount)}
                    className={`${inputClass(Boolean(errors.discount))} pl-9 tabular-nums`}
                  />
                </div>
                {errors.discount && <FieldError message={errors.discount} />}
              </div>

              <div>
                <label htmlFor="rpr-advance" className="block text-sm font-medium text-neutral-200 mb-2">
                  Advance Payment (INR)
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-base font-semibold text-[#A1A1AA]">
                    ₹
                  </span>
                  <input
                    ref={(el) => {
                      fieldRefs.current.advancePayment = el;
                    }}
                    id="rpr-advance"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    step="1"
                    value={advancePaymentStr}
                    onChange={(e) => {
                      setAdvancePaymentStr(e.target.value);
                      clearError('advancePayment');
                    }}
                    aria-invalid={Boolean(errors.advancePayment)}
                    className={`${inputClass(Boolean(errors.advancePayment))} pl-9 tabular-nums`}
                  />
                </div>
                {errors.advancePayment && <FieldError message={errors.advancePayment} />}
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

        {/* Live Repair Calculation Panel */}
        <aside className="mt-5 lg:mt-0 lg:col-span-5 lg:sticky lg:top-8">
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6 space-y-5">
            <div className="pointer-events-none absolute -top-20 -right-20 h-44 w-44 rounded-full bg-[#00BFFF]/15 blur-3xl" />

            <div className="relative space-y-4">
              <h2 className="text-sm font-semibold text-[#A1A1AA]">Repairing Cost Summary</h2>

              <div className="space-y-2.5 text-sm">
                <div className="flex items-center justify-between text-neutral-300">
                  <span>Parts Cost</span>
                  <span className="tabular-nums font-medium text-white">
                    {formatINR(totals.partsCost)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-neutral-300">
                  <span>Labour / Service Charges</span>
                  <span className="tabular-nums font-medium text-white">
                    {formatINR(totals.labourCharges)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-neutral-300 pt-2 border-t border-white/10">
                  <span>Total Repairing Cost</span>
                  <span className="tabular-nums font-semibold text-white">
                    {formatINR(totals.subtotalCost)}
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
                  <span className="text-sm font-semibold text-neutral-300">Total Amount</span>
                  <span className="text-xl font-bold tabular-nums text-white">
                    {formatINR(totals.totalAmount)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-4 text-sm text-[#A1A1AA]">
                  <span>Advance Payment</span>
                  <span className="tabular-nums font-medium text-neutral-200">
                    -{formatINR(totals.advancePayment)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-4 pt-2 border-t border-white/10">
                  <span className="text-base font-bold text-white">Remaining Balance</span>
                  <span className="text-3xl font-extrabold tabular-nums tracking-tight text-[#00BFFF]">
                    {formatINR(totals.remainingBalance)}
                  </span>
                </div>
                <p className="pt-1 text-xs leading-relaxed text-[#A1A1AA]">
                  {numberToIndianWords(totals.totalAmount)}
                </p>
              </div>

              <button
                type="submit"
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl border border-[#00BFFF]/50 bg-[#00BFFF]/15 px-6 py-3.5 text-base font-bold text-[#00BFFF] transition hover:bg-[#00BFFF]/25 active:scale-[0.98]"
              >
                <Wrench className="h-5 w-5" />
                <span>Generate Repairing Bill</span>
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
