import {
  ArrowRight,
  Bug,
  CheckCircle2,
  ChevronDown,
  Download,
  HelpCircle,
  LifeBuoy,
  MessageCircle,
  Pencil,
  PhoneCall,
  RotateCcw,
  Star,
  User,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { NavSection, RepairBillRecord, SalesInvoiceRecord, ShopSettings } from '../types/billing';
import {
  ExactA4InvoiceMockup,
  ExactA4RepairBillMockup,
  FeatureCustomerProfileVisual,
  FeatureInventoryVisual,
  FeatureRepairJobVisual,
  FeatureReportsVisual,
  FeatureSalesInvoiceVisual,
  HeroDeviceShowcase,
  IntroWorkspacePreview,
  MultiDeviceShowcase,
} from './LandingMockups';
import {
  LegalModal,
  SAMPLE_TESTIMONIAL_PLACEHOLDERS,
  SupportModal,
  type TestimonialItem,
  TestimonialModal,
} from './LandingModals';

interface LandingPageProps {
  settings: ShopSettings;
  salesInvoices: SalesInvoiceRecord[];
  repairBills: RepairBillRecord[];
  isAuthenticated?: boolean;
  onGetStarted: (targetSection?: NavSection) => void;
}

const TESTIMONIALS_STORAGE_KEY = 'fsolution_testimonials_v1';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Set Up Your Shop',
    description: 'Add your shop details, logo, address and GST information.',
  },
  {
    step: '02',
    title: 'Manage Your Business',
    description: 'Create sales invoices, manage repairing jobs and organize customers.',
  },
  {
    step: '03',
    title: 'Stay Organized',
    description: 'Track payments, download invoices and monitor your business reports.',
  },
];

const GALLERY_SCENES = [
  {
    src: '/src/assets/images/shop_customer_consultation_1797011254509.jpg',
    title: 'Guided Device Selection',
    caption: 'Mobile shop owner helping a customer compare models at the counter',
    span: 'lg:col-span-7',
  },
  {
    src: '/src/assets/images/customer_buying_smartphone_1797011256215.jpg',
    title: 'Smooth Purchase Handover',
    caption: 'Customer unboxing and verifying a new smartphone purchase',
    span: 'lg:col-span-5',
  },
  {
    src: '/src/assets/images/shop_owner_billing_1797011256639.jpg',
    title: 'Fast Digital Billing',
    caption: 'Shop owner generating a clean GST invoice right at the desk',
    span: 'lg:col-span-4',
  },
  {
    src: '/src/assets/images/technician_repairing_phone_1797011257363.jpg',
    title: 'Precision Hardware Repair',
    caption: 'Technician repairing a smartphone motherboard with clear job notes',
    span: 'lg:col-span-4',
  },
  {
    src: '/src/assets/images/happy_customer_repaired_phone_1797011257670.jpg',
    title: 'Trusted Repair Delivery',
    caption: 'Happy customer receiving a repaired smartphone with service bill',
    span: 'lg:col-span-4',
  },
];

const FAQ_ITEMS = [
  {
    q: 'What is F Solution?',
    a: 'F Solution – The Mobile Technician is a complete billing and repair management workspace built specifically for mobile retail shops and repair centers.',
  },
  {
    q: 'Can I create professional sales invoices?',
    a: 'Yes. Create structured A4 Bill of Supply invoices with customer details, IMEI numbers, GST breakdown, warranty terms, and automatic numbering.',
  },
  {
    q: 'Can I manage mobile repairing jobs?',
    a: 'Yes. Record device brand, model, IMEI, customer complaint, parts used, labour charges, repair warranty, advance payment, and remaining balance.',
  },
  {
    q: 'Can I download invoices as PDF?',
    a: 'Yes. Every sales invoice and repairing bill exports directly as a clean, printable A4 PDF document.',
  },
  {
    q: 'Can I share invoices on WhatsApp?',
    a: 'Yes. Send formatted itemized invoice and repair summaries straight to your customer’s WhatsApp number in one click.',
  },
  {
    q: 'Can I use F Solution on my smartphone?',
    a: 'Yes. F Solution is responsive across smartphones, tablets, laptops, and desktop monitors with dedicated mobile quick navigation.',
  },
  {
    q: 'How can I install the application?',
    a: 'Click any Download App button in the header, hero, or footer to install F Solution as a standalone app on Android, Windows, or iPhone.',
  },
  {
    q: 'How can I contact support?',
    a: 'Use the Customer Support section above to message via WhatsApp, submit a contact inquiry, or report an issue directly.',
  },
];

const BILLING_HIGHLIGHTS = [
  'Professional A4 invoice',
  'GST calculations (CGST & SGST)',
  'Product and IMEI details',
  '15-month warranty tracking',
  'One-click PDF download',
  'WhatsApp invoice sharing',
];

function loadSavedTestimonials(): TestimonialItem[] {
  try {
    const raw = localStorage.getItem(TESTIMONIALS_STORAGE_KEY);
    if (!raw) return SAMPLE_TESTIMONIAL_PLACEHOLDERS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as TestimonialItem[];
    }
    return SAMPLE_TESTIMONIAL_PLACEHOLDERS;
  } catch {
    return SAMPLE_TESTIMONIAL_PLACEHOLDERS;
  }
}

export function LandingPage({
  settings,
  salesInvoices,
  repairBills,
  isAuthenticated = false,
  onGetStarted,
}: LandingPageProps) {
  const { isInstalled, install } = usePWAInstall();
  const logoSrc = settings.customLogoDataUrl || '/logo-small.png';

  const [billingPreviewTab, setBillingPreviewTab] = useState<'sale' | 'repair'>('sale');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(() => loadSavedTestimonials());
  const [testimonialModalOpen, setTestimonialModalOpen] = useState(false);
  const [editingTestimonial, setEditingTestimonial] = useState<TestimonialItem | null>(null);
  const [supportModalMode, setSupportModalMode] = useState<'contact' | 'bug' | null>(null);
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      localStorage.setItem(TESTIMONIALS_STORAGE_KEY, JSON.stringify(testimonials));
    } catch {
      // Ignore storage failures cleanly
    }
  }, [testimonials]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSaveTestimonial = (saved: TestimonialItem) => {
    setTestimonials((prev) => {
      const exists = prev.some((item) => item.id === saved.id);
      if (exists) {
        return prev.map((item) => (item.id === saved.id ? saved : item));
      }
      const firstPlaceholderIndex = prev.findIndex((item) => item.isPlaceholder);
      if (firstPlaceholderIndex >= 0) {
        return prev.map((item, idx) => (idx === firstPlaceholderIndex ? saved : item));
      }
      return [saved, ...prev];
    });
  };

  const handleResetTestimonials = () => {
    setTestimonials(SAMPLE_TESTIMONIAL_PLACEHOLDERS);
  };

  const cleanSupportPhone = settings.shopMobile.replace(/\D/g, '');
  const whatsappSupportUrl = cleanSupportPhone
    ? `https://wa.me/${cleanSupportPhone.length === 10 ? `91${cleanSupportPhone}` : cleanSupportPhone}?text=${encodeURIComponent(
        'Hello, I need support with F Solution – The Mobile Technician.'
      )}`
    : null;

  const hasEditedTestimonials = testimonials.some((t) => !t.isPlaceholder);

  return (
    <div id="top" className="min-h-dvh bg-[#050505] text-white overflow-x-hidden">
      {/* Top Bar (3-zone contract) */}
      <header className="sticky top-0 z-30 border-b border-white/10 glass-surface">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3 sm:px-6 lg:px-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
          >
            <img
              src={logoSrc}
              alt={settings.shopName || 'F Solution'}
              className="h-8 w-8 rounded-lg border border-white/10 bg-black object-contain shrink-0"
            />
            <span className="brand-gradient-text text-base sm:text-lg font-extrabold tracking-tight whitespace-nowrap shrink-0">
              F Solution
            </span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A1A1AA]"
          >
            {[
              { label: 'Features', id: 'features' },
              { label: 'Billing', id: 'smart-billing' },
              { label: 'Workflow', id: 'how-it-works' },
              { label: 'Support', id: 'support' },
              { label: 'FAQ', id: 'faq' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {!isInstalled && (
              <button
                type="button"
                onClick={() => void install()}
                className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#00BFFF]/40 bg-[#101116] px-3.5 py-2 text-xs font-semibold text-[#00BFFF] transition hover:border-[#00BFFF] hover:bg-[#00BFFF]/15 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                <span>Download App</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onGetStarted('dashboard')}
              className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl brand-orange-gradient px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-lg shadow-[#FF8C00]/20 transition hover:brightness-110 active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <span>{isAuthenticated ? 'Dashboard' : 'Get Started'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* ====================================================================
          SECTION 01 – PREMIUM HERO SECTION
         ==================================================================== */}
      <section className="relative pt-14 pb-20 sm:pt-20 sm:pb-28">
        <div className="ambient-glow pointer-events-none absolute top-12 -left-40 h-[460px] w-[460px] rounded-full bg-[#FF8C00]/18 blur-[130px]" />
        <div className="ambient-glow pointer-events-none absolute top-24 -right-40 h-[460px] w-[460px] rounded-full bg-[#00BFFF]/18 blur-[130px]" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto max-w-3xl text-center"
          >
            <p className="text-xs font-bold tracking-[0.22em] text-[#FF8C00] uppercase">
              SMART MOBILE SHOP MANAGEMENT
            </p>

            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-6xl lg:text-[64px] leading-[1.06] text-balance">
              Your Mobile Shop.
              <span className="mt-1.5 block brand-gradient-text">
                Managed Smarter.
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[#A1A1AA] sm:text-lg">
              Everything your mobile shop needs to manage sales, create professional invoices, track repairs and organize customers — all in one powerful platform.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                onClick={() => onGetStarted('dashboard')}
                className="inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl brand-orange-gradient px-7 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#FF8C00]/25 transition hover:brightness-110 active:scale-[0.98] whitespace-nowrap"
              >
                <span>{isAuthenticated ? 'Open Dashboard' : 'Get Started'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#101116] px-7 py-3.5 text-sm font-semibold text-white transition hover:border-white/35 active:scale-[0.98] whitespace-nowrap"
              >
                <span>Explore Features</span>
              </button>

              {!isInstalled && (
                <button
                  type="button"
                  onClick={() => void install()}
                  className="inline-flex min-h-[50px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-[#00BFFF]/40 bg-[#101116] px-6 py-3.5 text-sm font-semibold text-[#00BFFF] transition hover:border-[#00BFFF] hover:bg-[#00BFFF]/15 active:scale-[0.98] whitespace-nowrap"
                >
                  <Download className="h-4 w-4 shrink-0" />
                  <span>Download App</span>
                </button>
              )}
            </div>

            <p className="mt-6 text-xs sm:text-sm font-medium text-[#A1A1AA] tracking-wide">
              Smart Billing <span className="mx-2 text-[#FF8C00]">•</span> Repair Management{' '}
              <span className="mx-2 text-[#00BFFF]">•</span> Business Control
            </p>
          </motion.div>

          {/* Realistic Laptop + Mobile Phone Mockup */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          >
            <HeroDeviceShowcase
              settings={settings}
              salesInvoices={salesInvoices}
              repairBills={repairBills}
              isAuthenticated={isAuthenticated}
            />
          </motion.div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 02 – INTRODUCTION
         ==================================================================== */}
      <section className="py-20 sm:py-28 border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold tracking-[0.2em] text-[#00BFFF] uppercase">
              INTRODUCING F SOLUTION
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-5xl text-balance">
              One Platform. Complete Shop Management.
            </h2>
            <p className="mt-5 text-base leading-relaxed text-[#A1A1AA]">
              Running a mobile shop involves more than selling phones. From managing customers and generating invoices to tracking repairs and monitoring payments, everything needs to stay organized.
            </p>
            <p className="mt-3 text-base leading-relaxed text-neutral-300">
              F Solution brings these essential activities together in one simple, powerful workspace.
            </p>
          </div>

          <IntroWorkspacePreview settings={settings} />
        </div>
      </section>

      {/* ====================================================================
          SECTION 03 – MAIN FEATURES (5 Features with Alternating Layouts)
         ==================================================================== */}
      <section id="features" className="py-20 sm:py-28 border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-[0.2em] text-[#FF8C00] uppercase">
              BUILT FOR YOUR BUSINESS
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-5xl text-balance">
              Everything Your Mobile Shop Needs.
            </h2>
          </div>

          <div className="mt-16 space-y-20 sm:space-y-24">
            {/* 01. Sales & Smart Invoices */}
            <FeatureRow
              number="01."
              title="Sales & Smart Invoices"
              description="Create professional invoices in seconds. Manage customer details, product information, GST calculations, payments and warranty records with ease."
              highlights={[
                'A4 Bill of Supply preview with shop logo & GSTIN',
                'IMEI / serial number and warranty per handset',
                'Instant A4 PDF export and WhatsApp invoice sharing',
              ]}
              accent="orange"
              reverse={false}
              visual={<FeatureSalesInvoiceVisual settings={settings} />}
            />

            {/* 02. Mobile Repairing Management */}
            <FeatureRow
              number="02."
              title="Mobile Repairing Management"
              description="Organize every repair job from device receiving to final delivery. Keep customer complaints, repair details, service charges and warranty information organized."
              highlights={[
                'Dedicated repairing job card and service bill format',
                'Device brand, model, IMEI, fault, and repair notes',
                'Parts cost, labour charges, advance paid, and balance due',
              ]}
              accent="blue"
              reverse={true}
              visual={<FeatureRepairJobVisual />}
            />

            {/* 03. Inventory Management */}
            <FeatureRow
              number="03."
              title="Inventory Management"
              description="Keep your mobile stock organized. Track product details, IMEI numbers, purchase prices, selling prices and available stock."
              highlights={[
                'Structured handset & spare parts catalog',
                'IMEI / serial verification on every sale record',
                'Clear purchase vs selling price and stock visibility',
              ]}
              accent="orange"
              reverse={false}
              visual={<FeatureInventoryVisual />}
            />

            {/* 04. Customer Management */}
            <FeatureRow
              number="04."
              title="Customer Management"
              description="Keep customer information, purchase records, previous invoices and repairing history together in one place."
              highlights={[
                'Searchable customer profiles with mobile numbers',
                'Complete purchase and repairing history timeline',
                'Instant access to previous invoices and warranty dates',
              ]}
              accent="blue"
              reverse={true}
              visual={<FeatureCustomerProfileVisual />}
            />

            {/* 05. Business Reports */}
            <FeatureRow
              number="05."
              title="Business Reports"
              description="Understand your business performance with clear sales, revenue, repairing and payment reports."
              highlights={[
                '7-day sales vs repairing billing chart',
                'Cash, UPI, Card, and EMI payment mode split',
                'Pending sales and repair balance tracking',
              ]}
              accent="orange"
              reverse={false}
              visual={<FeatureReportsVisual />}
            />
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 04 – SMART BILLING EXPERIENCE
         ==================================================================== */}
      <section id="smart-billing" className="py-20 sm:py-28 border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            {/* Left Copy, Highlights & Repair Bill Switcher */}
            <div className="lg:col-span-5 space-y-6">
              <div>
                <p className="text-xs font-bold tracking-[0.2em] text-[#FF8C00] uppercase">
                  PROFESSIONAL BILLING
                </p>
                <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl text-balance">
                  Create Invoices That Look Professional.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-[#A1A1AA]">
                  Generate clean, professional invoices for every sale. Keep customer information, product details, taxes, warranty and payments organized.
                </p>
              </div>

              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                {BILLING_HIGHLIGHTS.map((item) => (
                  <li key={item} className="flex items-center gap-3 text-sm text-neutral-200">
                    <CheckCircle2 className="h-4 w-4 text-[#00BFFF] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              {/* Segmented Switcher between Sales Invoice & Repairing Bill */}
              <div className="pt-2">
                <p className="text-xs font-semibold text-[#A1A1AA] mb-2.5">
                  Preview Actual Document Format
                </p>
                <div className="inline-flex rounded-xl border border-white/15 bg-[#101116] p-1">
                  <button
                    type="button"
                    onClick={() => setBillingPreviewTab('sale')}
                    className={`rounded-lg px-4 py-2 text-xs font-bold transition whitespace-nowrap ${
                      billingPreviewTab === 'sale'
                        ? 'brand-orange-gradient text-white shadow'
                        : 'text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    Sales Invoice (A4)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillingPreviewTab('repair')}
                    className={`rounded-lg px-4 py-2 text-xs font-bold transition whitespace-nowrap ${
                      billingPreviewTab === 'repair'
                        ? 'bg-[#00BFFF] text-black shadow'
                        : 'text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    Repairing Service Bill
                  </button>
                </div>
              </div>

              {/* Separate Secondary Preview Card so Repairing Bill & Sales Bill are both visible */}
              <div className="rounded-2xl border border-white/12 bg-[#101116] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">
                    {billingPreviewTab === 'sale'
                      ? 'Also Included: Repairing Service Bill'
                      : 'Also Included: Sales Bill of Supply'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setBillingPreviewTab(billingPreviewTab === 'sale' ? 'repair' : 'sale')
                    }
                    className="text-xs font-semibold text-[#00BFFF] hover:underline whitespace-nowrap"
                  >
                    Switch Full Preview
                  </button>
                </div>
                <p className="text-xs text-[#A1A1AA]">
                  {billingPreviewTab === 'sale'
                    ? 'Dedicated repair receipt format with Device Details, Parts Used, Labour Charges, Advance Paid, and Remaining Balance.'
                    : 'Dedicated GST Bill of Supply with BILL TO / SHIP TO columns, IMEI numbers, 15-Month Warranty, and Total in Words.'}
                </p>
              </div>
            </div>

            {/* Right Large Realistic White A4 Document Mockup */}
            <div className="lg:col-span-7 relative">
              <div className="pointer-events-none absolute -inset-2 rounded-3xl bg-gradient-to-br from-[#FF8C00]/15 via-transparent to-[#00BFFF]/15 blur-lg" />
              <div className="relative">
                {billingPreviewTab === 'sale' ? (
                  <ExactA4InvoiceMockup settings={settings} />
                ) : (
                  <ExactA4RepairBillMockup settings={settings} />
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 05 – WORKS ON EVERY DEVICE
         ==================================================================== */}
      <section id="devices" className="py-20 sm:py-28 border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-[0.2em] text-[#00BFFF] uppercase">
              YOUR BUSINESS. ANYWHERE.
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-5xl text-balance">
              One Experience Across Every Screen.
            </h2>
            <p className="mt-4 text-base text-[#A1A1AA]">
              Access your business workspace from your desktop, laptop, tablet or smartphone.
            </p>
          </div>

          <MultiDeviceShowcase settings={settings} />
        </div>
      </section>

      {/* ====================================================================
          SECTION 06 – HOW IT WORKS
         ==================================================================== */}
      <section id="how-it-works" className="py-20 sm:py-28 border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-[0.2em] text-[#FF8C00] uppercase">
              SIMPLE WORKFLOW
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-5xl text-balance">
              Get Started in Three Simple Steps.
            </h2>
          </div>

          <div className="relative mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Subtle desktop connecting line */}
            <div
              aria-hidden="true"
              className="pointer-events-none hidden md:block absolute top-11 left-[16%] right-[16%] h-px bg-gradient-to-r from-[#FF8C00]/50 via-white/20 to-[#00BFFF]/50"
            />

            {WORKFLOW_STEPS.map((item, index) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-white/12 bg-[#101116] p-7 transition-all duration-200 hover:-translate-y-0.5 hover:border-white/25"
              >
                <div className="relative z-10 flex items-center justify-between">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border font-mono text-sm font-extrabold tabular-nums ${
                      index === 1
                        ? 'border-[#00BFFF]/40 bg-[#00BFFF]/10 text-[#00BFFF]'
                        : 'border-[#FF8C00]/40 bg-[#FF8C00]/10 text-[#FF8C00]'
                    }`}
                  >
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 07 – CUSTOMER FEEDBACK & TESTIMONIALS
         ==================================================================== */}
      <section id="testimonials" className="py-20 sm:py-28 border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-bold tracking-[0.2em] text-[#FF8C00] uppercase">
                CUSTOMER EXPERIENCES
              </p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-5xl text-balance">
                Built to Make Shop Management Easier.
              </h2>
              <p className="mt-3 text-sm text-[#A1A1AA]">
                Editable feedback slots ready for verified reviews from shop owners and technicians.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {hasEditedTestimonials && (
                <button
                  type="button"
                  onClick={handleResetTestimonials}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#101116] px-4 py-2 text-xs font-semibold text-[#A1A1AA] hover:text-white whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Placeholders</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setEditingTestimonial(null);
                  setTestimonialModalOpen(true);
                }}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl brand-orange-gradient px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#FF8C00]/20 transition hover:brightness-110 whitespace-nowrap"
              >
                <Star className="h-4 w-4" />
                <span>Share Your Feedback</span>
              </button>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {testimonials.map((item) => (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl border p-6 transition-colors ${
                  item.isPlaceholder
                    ? 'border-dashed border-white/20 bg-[#101116]/70'
                    : 'border-white/12 bg-[#101116]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1" aria-label={`Rating ${item.rating} of 5`}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-4 w-4 ${
                            item.isPlaceholder
                              ? 'text-neutral-600'
                              : star <= item.rating
                                ? 'fill-[#FF8C00] text-[#FF8C00]'
                                : 'text-neutral-700'
                          }`}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTestimonial(item);
                        setTestimonialModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#00BFFF] hover:underline whitespace-nowrap"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>{item.isPlaceholder ? 'Replace Sample' : 'Edit'}</span>
                    </button>
                  </div>

                  {item.isPlaceholder && (
                    <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-[#FF8C00]">
                      Sample Testimonial Placeholder
                    </p>
                  )}

                  <p className="mt-3 text-sm leading-relaxed text-neutral-300">
                    &ldquo;{item.feedback}&rdquo;
                  </p>
                </div>

                <div className="mt-6 flex items-center gap-3 border-t border-white/10 pt-4">
                  {item.photoDataUrl ? (
                    <img
                      src={item.photoDataUrl}
                      alt={item.customerName}
                      className="h-10 w-10 rounded-full object-cover border border-white/15 shrink-0"
                    />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-dashed border-white/25 bg-[#050505] text-[#A1A1AA] shrink-0">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">{item.customerName}</p>
                    <p className="truncate text-xs text-[#A1A1AA]">
                      {item.shopName} · {item.city}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 08 – HAPPY CUSTOMERS (5-Scene Visual Gallery)
         ==================================================================== */}
      <section className="py-20 sm:py-28 border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-[0.2em] text-[#00BFFF] uppercase">
              BUILT FOR REAL STORES
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-5xl text-balance">
              Better Organization. Happier Customers.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-12">
            {GALLERY_SCENES.map((scene) => {
              const hasFailed = Boolean(failedImages[scene.src]);
              return (
                <figure
                  key={scene.src}
                  className={`${scene.span} group relative overflow-hidden rounded-2xl border border-white/12 bg-[#101116] aspect-[4/3]`}
                >
                  {!hasFailed ? (
                    <img
                      src={scene.src}
                      alt={scene.caption}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [scene.src]: true }))
                      }
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#171923] to-[#050505] p-6 text-center">
                      <p className="text-sm font-bold text-white">{scene.title}</p>
                      <p className="mt-1 text-xs text-[#A1A1AA]">{scene.caption}</p>
                    </div>
                  )}

                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                  <figcaption className="absolute inset-x-0 bottom-0 p-5">
                    <p className="text-sm font-bold text-white">{scene.title}</p>
                    <p className="mt-0.5 text-xs text-neutral-300">{scene.caption}</p>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 09 – CUSTOMER SUPPORT
         ==================================================================== */}
      <section id="support" className="py-20 sm:py-28 border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold tracking-[0.2em] text-[#FF8C00] uppercase">
              WE ARE HERE TO HELP
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-5xl text-balance">
              Need a Hand? We&apos;ve Got You.
            </h2>
            <p className="mt-4 text-base text-[#A1A1AA]">
              Get assistance whenever you need help using F Solution.
            </p>
            {settings.shopMobile && (
              <p className="mt-2 text-xs font-medium text-[#00BFFF] tabular-nums">
                Configured Support Number: {settings.shopMobile}
              </p>
            )}
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* WhatsApp Support */}
            {whatsappSupportUrl ? (
              <a
                href={whatsappSupportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group rounded-2xl border border-white/12 bg-[#101116] p-6 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#25D366]/60"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#25D366]/30 bg-[#25D366]/10 text-[#25D366]">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-white">WhatsApp Support</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
                  Open a WhatsApp chat directly with your configured support number.
                </p>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setSupportModalMode('contact')}
                className="group rounded-2xl border border-white/12 bg-[#101116] p-6 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#25D366]/60"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#25D366]/30 bg-[#25D366]/10 text-[#25D366]">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-white">WhatsApp Support</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
                  Prepare a support message or link your shop WhatsApp number in settings.
                </p>
              </button>
            )}

            {/* Contact Support */}
            <button
              type="button"
              onClick={() => setSupportModalMode('contact')}
              className="group rounded-2xl border border-white/12 bg-[#101116] p-6 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#00BFFF]/50"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#00BFFF]/30 bg-[#00BFFF]/10 text-[#00BFFF]">
                <PhoneCall className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-white">Contact Support</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
                Send an inquiry or copy formatted assistance details for your shop team.
              </p>
            </button>

            {/* Help & FAQ */}
            <button
              type="button"
              onClick={() => scrollToSection('faq')}
              className="group rounded-2xl border border-white/12 bg-[#101116] p-6 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FF8C00]/50"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#FF8C00]/30 bg-[#FF8C00]/10 text-[#FF8C00]">
                <HelpCircle className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-white">Help &amp; FAQ</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
                Read concise answers on invoicing, repairing bills, PDFs, and PWA installation.
              </p>
            </button>

            {/* Report a Problem */}
            <button
              type="button"
              onClick={() => setSupportModalMode('bug')}
              className="group rounded-2xl border border-white/12 bg-[#101116] p-6 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FF4D6D]/50"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#FF4D6D]/30 bg-[#FF4D6D]/10 text-[#FF4D6D]">
                <Bug className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-white">Report a Problem</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
                Log a technical issue or screen bug to send directly to support.
              </p>
            </button>
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 10 – FAQ
         ==================================================================== */}
      <section id="faq" className="py-20 sm:py-28 border-t border-white/10">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold tracking-[0.2em] text-[#00BFFF] uppercase">
              COMMON QUESTIONS
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl text-balance">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-10 divide-y divide-white/10 rounded-2xl border border-white/12 bg-[#101116]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition hover:bg-white/[0.02]"
                  >
                    <span className="text-sm sm:text-base font-bold text-white">{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-[#A1A1AA] shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[#FF8C00]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm leading-relaxed text-[#A1A1AA]">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ====================================================================
          SECTION 11 – FINAL CTA
         ==================================================================== */}
      <section className="relative overflow-hidden py-24 sm:py-32 border-t border-white/10">
        <div className="ambient-glow pointer-events-none absolute -top-20 -left-24 h-80 w-80 rounded-full bg-[#FF8C00]/20 blur-[130px]" />
        <div className="ambient-glow pointer-events-none absolute -bottom-20 -right-24 h-80 w-80 rounded-full bg-[#00BFFF]/20 blur-[130px]" />

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl text-balance">
            Take Your Mobile Shop to the Next Level.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base text-[#A1A1AA] sm:text-lg">
            Bring your sales, repairs, customers and business records together with F Solution.
          </p>
          <div className="mt-9 flex justify-center">
            <button
              type="button"
              onClick={() => onGetStarted('dashboard')}
              className="inline-flex min-h-[54px] items-center justify-center gap-2.5 rounded-xl brand-orange-gradient px-8 py-4 text-base font-bold text-white shadow-xl shadow-[#FF8C00]/25 transition hover:brightness-110 active:scale-[0.98]"
            >
              <span>Get Started Today</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Large Gradient F SOLUTION Display Lockup inspired by MARCO AI reference footer */}
        <div aria-hidden="true" className="pointer-events-none mt-16 select-none overflow-hidden px-4 text-center">
          <p className="brand-gradient-text opacity-35 text-[clamp(3.2rem,13vw,11rem)] font-extrabold tracking-tighter leading-none uppercase">
            F SOLUTION
          </p>
        </div>
      </section>

      {/* ====================================================================
          SECTION 12 – PREMIUM FOOTER
         ==================================================================== */}
      <footer id="contact" className="border-t border-white/10 bg-[#050505] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:items-start">
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-3">
                <img
                  src={logoSrc}
                  alt="F Solution"
                  className="h-11 w-11 rounded-xl border border-white/10 bg-black object-contain shrink-0"
                />
                <div>
                  <p className="text-base font-extrabold text-white">F Solution</p>
                  <p className="text-xs font-semibold tracking-wider text-[#00BFFF] uppercase">
                    The Mobile Technician
                  </p>
                </div>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-[#A1A1AA]">
                Smart sales billing, A4 invoicing, repairing job management, and customer record control built for mobile shops.
              </p>
            </div>

            <div className="md:col-span-7 flex flex-wrap gap-8 sm:justify-end">
              <div className="space-y-2.5 text-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-white">Navigation</p>
                <ul className="space-y-2 text-[#A1A1AA]">
                  <li>
                    <button
                      type="button"
                      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                      className="hover:text-white transition-colors"
                    >
                      Home
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection('features')}
                      className="hover:text-white transition-colors"
                    >
                      Features
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setSupportModalMode('contact')}
                      className="hover:text-white transition-colors"
                    >
                      Contact
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => scrollToSection('support')}
                      className="hover:text-white transition-colors"
                    >
                      Support
                    </button>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5 text-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-white">Legal &amp; App</p>
                <ul className="space-y-2 text-[#A1A1AA]">
                  <li>
                    <button
                      type="button"
                      onClick={() => setLegalDoc('privacy')}
                      className="hover:text-white transition-colors"
                    >
                      Privacy Policy
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => setLegalDoc('terms')}
                      className="hover:text-white transition-colors"
                    >
                      Terms &amp; Conditions
                    </button>
                  </li>
                  {!isInstalled && (
                    <li>
                      <button
                        type="button"
                        onClick={() => void install()}
                        className="inline-flex items-center gap-1.5 font-semibold text-[#00BFFF] hover:underline"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download App</span>
                      </button>
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </div>

          <div className="mt-10 border-t border-white/10 pt-6 flex flex-col gap-3 text-xs text-neutral-500 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} F Solution – The Mobile Technician. All rights reserved.</p>
            <p className="inline-flex items-center gap-1.5">
              <LifeBuoy className="h-3.5 w-3.5" />
              <span>
                {settings.shopMobile
                  ? `Support Contact: ${settings.shopMobile}`
                  : 'Configure shop contact in Workspace Settings'}
              </span>
            </p>
          </div>
        </div>
      </footer>

      {/* Interactive Modals */}
      <TestimonialModal
        open={testimonialModalOpen}
        editingItem={editingTestimonial}
        onClose={() => setTestimonialModalOpen(false)}
        onSave={handleSaveTestimonial}
      />

      <SupportModal
        mode={supportModalMode}
        settings={settings}
        onClose={() => setSupportModalMode(null)}
        onConfigureSettings={() => onGetStarted('settings')}
      />

      <LegalModal
        doc={legalDoc}
        shopName={settings.shopName}
        onClose={() => setLegalDoc(null)}
      />
    </div>
  );
}

function FeatureRow({
  number,
  title,
  description,
  highlights,
  accent,
  reverse,
  visual,
}: {
  number: string;
  title: string;
  description: string;
  highlights: string[];
  accent: 'orange' | 'blue';
  reverse: boolean;
  visual: React.ReactNode;
}) {
  const numColor = accent === 'blue' ? 'text-[#00BFFF]' : 'text-[#FF8C00]';
  const dotColor = accent === 'blue' ? 'text-[#00BFFF]' : 'text-[#FF8C00]';

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-12"
    >
      <div className={`lg:col-span-5 space-y-4 ${reverse ? 'lg:order-2' : ''}`}>
        <span className={`font-mono text-sm font-bold ${numColor}`}>{number}</span>
        <h3 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl text-balance">
          {title}
        </h3>
        <p className="text-sm sm:text-base leading-relaxed text-[#A1A1AA]">
          {description}
        </p>
        <ul className="space-y-2 pt-2">
          {highlights.map((point) => (
            <li key={point} className="flex items-start gap-2.5 text-sm text-neutral-300">
              <CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${dotColor}`} />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className={`lg:col-span-7 ${reverse ? 'lg:order-1' : ''}`}>{visual}</div>
    </motion.div>
  );
}
