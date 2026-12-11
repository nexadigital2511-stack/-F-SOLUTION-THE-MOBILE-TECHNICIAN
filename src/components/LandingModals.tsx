import { Check, Copy, MessageCircle, Star, Upload, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ShopSettings } from '../types/billing';

export interface TestimonialItem {
  id: string;
  isPlaceholder: boolean;
  customerName: string;
  shopName: string;
  city: string;
  rating: number;
  feedback: string;
  photoDataUrl: string;
}

export const SAMPLE_TESTIMONIAL_PLACEHOLDERS: TestimonialItem[] = [
  {
    id: 'sample-1',
    isPlaceholder: true,
    customerName: 'Customer Name (Sample)',
    shopName: 'Your Mobile Shop Name',
    city: 'City',
    rating: 5,
    feedback:
      'Sample placeholder — replace this block with genuine feedback from a mobile shop owner using F Solution for sales invoices.',
    photoDataUrl: '',
  },
  {
    id: 'sample-2',
    isPlaceholder: true,
    customerName: 'Technician Name (Sample)',
    shopName: 'Your Repair Center Name',
    city: 'City',
    rating: 5,
    feedback:
      'Sample placeholder — add a real technician review here after tracking repair jobs, parts charges, and advance balances.',
    photoDataUrl: '',
  },
  {
    id: 'sample-3',
    isPlaceholder: true,
    customerName: 'Store Owner (Sample)',
    shopName: 'Your Retail Store Name',
    city: 'City',
    rating: 5,
    feedback:
      'Sample placeholder — replace with verified customer feedback on A4 PDF downloads, GST bills, and WhatsApp sharing.',
    photoDataUrl: '',
  },
];

interface TestimonialModalProps {
  open: boolean;
  editingItem: TestimonialItem | null;
  onClose: () => void;
  onSave: (item: TestimonialItem) => void;
}

export function TestimonialModal({
  open,
  editingItem,
  onClose,
  onSave,
}: TestimonialModalProps) {
  const [customerName, setCustomerName] = useState('');
  const [shopName, setShopName] = useState('');
  const [city, setCity] = useState('');
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingItem && !editingItem.isPlaceholder) {
      setCustomerName(editingItem.customerName);
      setShopName(editingItem.shopName);
      setCity(editingItem.city);
      setRating(editingItem.rating);
      setFeedback(editingItem.feedback);
      setPhotoDataUrl(editingItem.photoDataUrl);
    } else {
      setCustomerName('');
      setShopName('');
      setCity('');
      setRating(5);
      setFeedback('');
      setPhotoDataUrl('');
    }
  }, [open, editingItem]);

  if (!open) return null;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          setPhotoDataUrl(canvas.toDataURL('image/jpeg', 0.85));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !shopName.trim() || !city.trim() || !feedback.trim()) {
      setError('Please complete name, shop name, city, and written feedback.');
      return;
    }
    onSave({
      id: editingItem ? editingItem.id : `review_${Date.now()}`,
      isPlaceholder: false,
      customerName: customerName.trim(),
      shopName: shopName.trim(),
      city: city.trim(),
      rating,
      feedback: feedback.trim(),
      photoDataUrl,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="testimonial-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#101116] p-6 text-white shadow-2xl space-y-4 max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 id="testimonial-modal-title" className="text-lg font-bold text-white">
              {editingItem ? 'Replace Sample Testimonial' : 'Share Your Feedback'}
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              Add genuine customer feedback to display on your website.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close feedback modal"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-[#FF4D6D]/40 bg-[#FF4D6D]/10 px-3.5 py-2.5 text-xs font-medium text-[#FF4D6D]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="fb-name" className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Customer Name
            </label>
            <input
              id="fb-name"
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Rajesh Verma"
              className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2 text-sm text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="fb-shop" className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Shop Name
            </label>
            <input
              id="fb-shop"
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="e.g. City Mobile Care"
              className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2 text-sm text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="fb-city" className="block text-xs font-semibold text-neutral-300 mb-1.5">
              City
            </label>
            <input
              id="fb-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Surat"
              className="min-h-[44px] w-full rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2 text-sm text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none"
            />
          </div>
          <div>
            <span className="block text-xs font-semibold text-neutral-300 mb-1.5">Star Rating</span>
            <div className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#050505] px-3">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  aria-label={`Rate ${star} stars`}
                  className="p-1 transition hover:scale-110"
                >
                  <Star
                    className={`h-4 w-4 ${
                      star <= rating ? 'fill-[#FF8C00] text-[#FF8C00]' : 'text-neutral-600'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="fb-photo" className="block text-xs font-semibold text-neutral-300 mb-1.5">
            Customer Photo (Optional)
          </label>
          <div className="flex items-center gap-3">
            {photoDataUrl ? (
              <img
                src={photoDataUrl}
                alt="Customer avatar"
                className="h-11 w-11 rounded-full object-cover border border-white/15 shrink-0"
              />
            ) : (
              <div className="flex h-11 w-11 items-center justify-center rounded-full border border-dashed border-white/20 bg-[#050505] text-xs text-neutral-500 shrink-0">
                Img
              </div>
            )}
            <label
              htmlFor="fb-photo"
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2 text-xs font-semibold text-neutral-200 hover:border-[#00BFFF]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Photo</span>
            </label>
            <input
              id="fb-photo"
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </div>
        </div>

        <div>
          <label htmlFor="fb-text" className="block text-xs font-semibold text-neutral-300 mb-1.5">
            Written Feedback
          </label>
          <textarea
            id="fb-text"
            rows={3}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Describe how F Solution helps your mobile sales and repairing workflow..."
            className="w-full rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-neutral-300 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-[42px] rounded-xl brand-orange-gradient px-5 py-2 text-xs font-bold text-white hover:brightness-110"
          >
            Save Feedback
          </button>
        </div>
      </form>
    </div>
  );
}

interface SupportModalProps {
  mode: 'contact' | 'bug' | null;
  settings: ShopSettings;
  onClose: () => void;
  onConfigureSettings: () => void;
}

export function SupportModal({
  mode,
  settings,
  onClose,
  onConfigureSettings,
}: SupportModalProps) {
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [area, setArea] = useState('Sales Invoices & PDF');
  const [details, setDetails] = useState('');
  const [copied, setCopied] = useState(false);

  if (!mode) return null;

  const isBug = mode === 'bug';
  const cleanShopPhone = settings.shopMobile.replace(/\D/g, '');
  const formattedMsg = [
    isBug ? '[F Solution Problem Report]' : '[F Solution Support Inquiry]',
    `Name: ${name.trim() || 'Shop User'}`,
    `Contact: ${contact.trim() || 'Not provided'}`,
    isBug ? `Area: ${area}` : null,
    `Details: ${details.trim() || 'Requesting assistance with F Solution.'}`,
  ]
    .filter(Boolean)
    .join('\n');

  const whatsappHref = cleanShopPhone
    ? `https://wa.me/${cleanShopPhone.length === 10 ? `91${cleanShopPhone}` : cleanShopPhone}?text=${encodeURIComponent(
        formattedMsg
      )}`
    : null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formattedMsg);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/15 bg-[#101116] p-6 text-white shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-white">
              {isBug ? 'Report a Problem' : 'Contact Support'}
            </h3>
            <p className="text-xs text-[#A1A1AA]">
              {cleanShopPhone
                ? `Connected to configured shop contact: ${settings.shopMobile}`
                : 'No support mobile number is saved in Shop Settings yet.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close support dialog"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label htmlFor="sup-name" className="block text-xs font-semibold text-neutral-300 mb-1">
              Your Name
            </label>
            <input
              id="sup-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              className="min-h-[42px] w-full rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2 text-sm text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="sup-contact" className="block text-xs font-semibold text-neutral-300 mb-1">
              Phone or Email
            </label>
            <input
              id="sup-contact"
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Mobile number or email"
              className="min-h-[42px] w-full rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2 text-sm text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none"
            />
          </div>

          {isBug && (
            <div>
              <label htmlFor="sup-area" className="block text-xs font-semibold text-neutral-300 mb-1">
                Related Section
              </label>
              <select
                id="sup-area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2 text-sm text-white focus:border-[#00BFFF] focus:outline-none"
              >
                <option value="Sales Invoices & PDF">Sales Invoices &amp; PDF</option>
                <option value="Repairing Bills">Repairing Bills</option>
                <option value="Login & Staff Access">Login &amp; Staff Access</option>
                <option value="PWA Installation">PWA Installation</option>
                <option value="Shop Settings & Backup">Shop Settings &amp; Backup</option>
              </select>
            </div>
          )}

          <div>
            <label htmlFor="sup-details" className="block text-xs font-semibold text-neutral-300 mb-1">
              {isBug ? 'Describe the Issue' : 'How Can We Help?'}
            </label>
            <textarea
              id="sup-details"
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder={
                isBug
                  ? 'Share what happened and which screen you were using...'
                  : 'Write your question or support request...'
              }
              className="w-full rounded-xl border border-white/15 bg-[#050505] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
          {!cleanShopPhone && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onConfigureSettings();
              }}
              className="min-h-[42px] rounded-xl border border-white/15 px-3.5 py-2 text-xs font-semibold text-neutral-200 hover:border-white/35"
            >
              Configure Number in Settings
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-white/15 bg-[#050505] px-4 py-2 text-xs font-semibold text-white hover:border-[#00BFFF]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#00BFFF]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Message'}</span>
          </button>
          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#25D366] px-4 py-2 text-xs font-bold text-black hover:brightness-105"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Send on WhatsApp</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

interface LegalModalProps {
  doc: 'privacy' | 'terms' | null;
  shopName: string;
  onClose: () => void;
}

export function LegalModal({ doc, shopName, onClose }: LegalModalProps) {
  if (!doc) return null;
  const isPrivacy = doc === 'privacy';
  const displayShop = shopName || 'F Solution – The Mobile Technician';

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#101116] p-6 text-white shadow-2xl space-y-4 max-h-[85dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
          <h3 className="text-lg font-bold text-white">
            {isPrivacy ? 'Privacy Policy' : 'Terms & Conditions'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal document"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isPrivacy ? (
          <div className="space-y-3 text-xs sm:text-sm leading-relaxed text-[#A1A1AA]">
            <p>
              <strong className="text-white">{displayShop}</strong> stores shop profile details,
              customer billing records, repairing bills, and user accounts inside your application
              database solely for operating your store billing workflow.
            </p>
            <p>
              Authenticated sessions use HTTP-only cookies and encrypted password hashing. Invoice
              PDFs are generated locally in your browser without transmitting invoice records to
              external marketing services.
            </p>
            <p>
              Administrators can export a full JSON backup or manage staff user permissions anytime
              from the workspace settings and user management sections.
            </p>
          </div>
        ) : (
          <div className="space-y-3 text-xs sm:text-sm leading-relaxed text-[#A1A1AA]">
            <p>
              <strong className="text-white">{displayShop}</strong> provides sales invoice
              generation, repairing service billing, payment tracking, and PDF/WhatsApp receipt
              formatting for authorized shop administrators and staff.
            </p>
            <p>
              Shop owners are responsible for verifying GSTIN, PAN, tax rates, warranty terms, and
              customer IMEI entries printed on official invoices. Default warranty and jurisdiction
              terms can be customized in Shop Settings.
            </p>
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-white hover:border-white/35"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
