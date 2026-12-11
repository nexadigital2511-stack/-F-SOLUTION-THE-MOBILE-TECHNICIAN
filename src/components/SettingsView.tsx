import { Download, PenLine, RotateCcw, Upload } from 'lucide-react';
import { useRef } from 'react';
import type { ShopSettings } from '../types/billing';
import { DEFAULT_TERMS_TEXT, exportBackupPayload } from '../utils/storage';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: ShopSettings;
  onUpdateSettings: (next: ShopSettings) => void;
  onExportBackup?: () => Promise<unknown>;
  onRestoreBackup: (rawPayload: unknown) => Promise<void> | void;
  onNotify: (message: string, tone?: 'success' | 'error') => void;
}

export function SettingsView({
  settings,
  onUpdateSettings,
  onExportBackup,
  onRestoreBackup,
  onNotify,
}: SettingsViewProps) {
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const signatureInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const updateField = <K extends keyof ShopSettings>(key: K, value: ShopSettings[K]) => {
    onUpdateSettings({
      ...settings,
      [key]: value,
    });
  };

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'customLogoDataUrl' | 'signatureDataUrl',
    maxDim: number,
    successMsg: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      onNotify('Please choose a valid PNG or JPG image.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/png');
          updateField(field, compressed);
          onNotify(successMsg);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleExportBackup = async () => {
    try {
      const payload = onExportBackup ? await onExportBackup() : exportBackupPayload();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const dateStr = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `f-solution-backup-${dateStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onNotify('Backup JSON downloaded');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to export backup', 'error');
    }
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        await onRestoreBackup(parsed);
        onNotify('Backup restored successfully');
      } catch (err) {
        onNotify(
          err instanceof Error ? err.message : 'Failed to restore backup file',
          'error'
        );
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const activeLogoSrc = settings.customLogoDataUrl || '/logo-small.png';

  return (
    <div className="space-y-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-8 lg:space-y-0">
      {/* Left Column: Shop Profile, Logo, Terms, Signature */}
      <div className="lg:col-span-7 space-y-5">
        <div className="space-y-5 rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-bold text-white">Shop Information</h2>
            <p className="mt-1 text-xs text-[#A1A1AA]">
              Saved automatically. Changes apply only to new invoices and repairing bills.
            </p>
          </div>

          {/* Shop Logo Upload */}
          <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#050505] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <img
                src={activeLogoSrc}
                alt="Shop logo preview"
                className="h-14 w-14 rounded-full border border-white/10 bg-black object-contain shrink-0"
              />
              <div>
                <p className="text-sm font-semibold text-white">Shop Logo</p>
                <p className="text-xs text-[#A1A1AA]">Shown at top-left of A4 invoices &amp; PDFs</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                onChange={(e) =>
                  handleImageUpload(e, 'customLogoDataUrl', 256, 'Shop logo updated')
                }
                className="hidden"
              />
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-[#101116] px-4 py-2 text-xs font-semibold text-white hover:border-[#00BFFF]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Change Logo</span>
              </button>
              {settings.customLogoDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    updateField('customLogoDataUrl', '');
                    onNotify('Default F Solution logo restored');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-[#A1A1AA] hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-shopName" className="block text-sm font-medium text-neutral-200 mb-2">
                Shop Name
              </label>
              <input
                id="set-shopName"
                type="text"
                placeholder="F Solution"
                value={settings.shopName}
                onChange={(e) => updateField('shopName', e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-white/15 bg-[#050505] px-4 py-3 text-sm sm:text-base text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none focus:ring-2 focus:ring-[#00BFFF]/30"
              />
            </div>

            <div>
              <label htmlFor="set-ownerName" className="block text-sm font-medium text-neutral-200 mb-2">
                Shop Owner Name
              </label>
              <input
                id="set-ownerName"
                type="text"
                placeholder="e.g. Faizan Shaikh"
                value={settings.ownerName}
                onChange={(e) => updateField('ownerName', e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-white/15 bg-[#050505] px-4 py-3 text-sm sm:text-base text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none focus:ring-2 focus:ring-[#00BFFF]/30"
              />
            </div>

            <div>
              <label htmlFor="set-shopTagline" className="block text-sm font-medium text-neutral-200 mb-2">
                Shop Tagline
              </label>
              <input
                id="set-shopTagline"
                type="text"
                placeholder="The Mobile Technician"
                value={settings.shopTagline}
                onChange={(e) => updateField('shopTagline', e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-white/15 bg-[#050505] px-4 py-3 text-sm sm:text-base text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none focus:ring-2 focus:ring-[#00BFFF]/30"
              />
            </div>

            <div>
              <label htmlFor="set-shopMobile" className="block text-sm font-medium text-neutral-200 mb-2">
                Shop Mobile Number
              </label>
              <input
                id="set-shopMobile"
                type="tel"
                inputMode="tel"
                placeholder="e.g. 9876543210"
                value={settings.shopMobile}
                onChange={(e) => updateField('shopMobile', e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-white/15 bg-[#050505] px-4 py-3 text-sm sm:text-base tabular-nums text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none focus:ring-2 focus:ring-[#00BFFF]/30"
              />
            </div>
          </div>

          <div>
            <label htmlFor="set-shopAddress" className="block text-sm font-medium text-neutral-200 mb-2">
              Full Shop Address
            </label>
            <textarea
              id="set-shopAddress"
              rows={3}
              placeholder="Shop No., Building, Street, City, State, PIN"
              value={settings.shopAddress}
              onChange={(e) => updateField('shopAddress', e.target.value)}
              className="min-h-[88px] w-full rounded-xl border border-white/15 bg-[#050505] px-4 py-3 text-sm sm:text-base text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none focus:ring-2 focus:ring-[#00BFFF]/30"
            />
          </div>
        </div>

        {/* Terms & Conditions + Authorised Signature */}
        <div className="space-y-5 rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white">Default Terms &amp; Conditions</h2>
              <p className="mt-1 text-xs text-[#A1A1AA]">
                One line per point. Shown on bottom-left of all new invoices.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                updateField('defaultTerms', DEFAULT_TERMS_TEXT);
                onNotify('Default terms restored');
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-semibold text-[#A1A1AA] hover:text-white shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>

          <textarea
            id="set-terms"
            rows={5}
            value={settings.defaultTerms}
            onChange={(e) => updateField('defaultTerms', e.target.value)}
            className="min-h-[120px] w-full rounded-xl border border-white/15 bg-[#050505] px-4 py-3 text-sm text-white placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none focus:ring-2 focus:ring-[#00BFFF]/30"
          />

          {/* Signature Image Upload */}
          <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-[#050505] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              {settings.signatureDataUrl ? (
                <div className="flex h-14 w-28 items-center justify-center rounded-lg border border-white/15 bg-white p-1.5 shrink-0">
                  <img
                    src={settings.signatureDataUrl}
                    alt="Authorised signature"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              ) : (
                <div className="flex h-14 w-28 items-center justify-center rounded-lg border border-dashed border-white/20 bg-[#101116] text-neutral-500 shrink-0">
                  <PenLine className="h-5 w-5" />
                </div>
              )}
              <div>
                <p className="text-sm font-semibold text-white">Authorised Signature</p>
                <p className="text-xs text-[#A1A1AA]">
                  PNG/JPG signature shown above &ldquo;AUTHORISED SIGNATORY&rdquo;
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={signatureInputRef}
                type="file"
                accept="image/*"
                onChange={(e) =>
                  handleImageUpload(e, 'signatureDataUrl', 360, 'Signature image updated')
                }
                className="hidden"
              />
              <button
                type="button"
                onClick={() => signatureInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-[#101116] px-4 py-2 text-xs font-semibold text-white hover:border-[#00BFFF]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{settings.signatureDataUrl ? 'Change' : 'Upload'}</span>
              </button>
              {settings.signatureDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    updateField('signatureDataUrl', '');
                    onNotify('Signature removed');
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-[#A1A1AA] hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Tax/GST/PAN + Backup & Restore + PWA Install */}
      <div className="lg:col-span-5 space-y-5">
        <div className="space-y-5 rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6">
          <h2 className="text-lg font-bold text-white">GST &amp; Tax Details</h2>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="set-gstin" className="block text-sm font-medium text-neutral-200">
                GSTIN
              </label>
              <span className="text-xs text-[#A1A1AA]">Optional</span>
            </div>
            <input
              id="set-gstin"
              type="text"
              placeholder="e.g. 24AAOPQ6421H1ZK"
              value={settings.gstin}
              onChange={(e) => updateField('gstin', e.target.value.toUpperCase())}
              className="min-h-[48px] w-full rounded-xl border border-white/15 bg-[#050505] px-4 py-3 text-sm sm:text-base font-mono uppercase text-white placeholder:font-sans placeholder:normal-case placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none focus:ring-2 focus:ring-[#00BFFF]/30"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="set-pan" className="block text-sm font-medium text-neutral-200">
                PAN Number
              </label>
              <span className="text-xs text-[#A1A1AA]">Optional</span>
            </div>
            <input
              id="set-pan"
              type="text"
              maxLength={10}
              placeholder="e.g. AAOPQ6421H"
              value={settings.panNumber}
              onChange={(e) => updateField('panNumber', e.target.value.toUpperCase())}
              className="min-h-[48px] w-full rounded-xl border border-white/15 bg-[#050505] px-4 py-3 text-sm sm:text-base font-mono uppercase text-white placeholder:font-sans placeholder:normal-case placeholder:text-neutral-600 focus:border-[#00BFFF] focus:outline-none focus:ring-2 focus:ring-[#00BFFF]/30"
            />
          </div>

          <div className="flex min-h-[48px] items-center justify-between gap-4 pt-2 border-t border-white/10">
            <div>
              <span className="block text-sm font-semibold text-white">Enable GST on Bills</span>
              <span className="block text-xs text-[#A1A1AA]">
                GST-inclusive split into CGST &amp; SGST
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.gstEnabled}
              aria-label="Enable GST on Bills"
              onClick={() => updateField('gstEnabled', !settings.gstEnabled)}
              className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                settings.gstEnabled
                  ? 'border-[#FF8C00] bg-[#FF8C00]'
                  : 'border-white/20 bg-[#050505]'
              }`}
            >
              <span
                className={`inline-block h-6 w-6 transform rounded-full bg-white shadow transition-transform ${
                  settings.gstEnabled ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <div>
            <label htmlFor="set-gstRate" className="block text-sm font-medium text-neutral-200 mb-2">
              GST Rate (%)
            </label>
            <input
              id="set-gstRate"
              type="number"
              inputMode="decimal"
              min="0"
              max="100"
              step="0.5"
              value={settings.gstRate}
              onChange={(e) => {
                const val = Number.parseFloat(e.target.value);
                updateField('gstRate', Number.isFinite(val) && val >= 0 ? val : 0);
              }}
              className="min-h-[48px] w-full rounded-xl border border-white/15 bg-[#050505] px-4 py-3 text-sm sm:text-base tabular-nums text-white focus:border-[#00BFFF] focus:outline-none focus:ring-2 focus:ring-[#00BFFF]/30"
            />
          </div>
        </div>

        {/* Backup & Restore */}
        <div className="space-y-4 rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-bold text-white">Data Backup &amp; Restore</h2>
            <p className="mt-1 text-xs text-[#A1A1AA]">
              All records stay locally on your device. Export a JSON backup anytime.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => void handleExportBackup()}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#050505] px-4 py-2.5 text-sm font-semibold text-white transition hover:border-[#00BFFF]"
            >
              <Download className="h-4 w-4 text-[#00BFFF]" />
              <span>Export JSON</span>
            </button>

            <input
              ref={backupInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportBackup}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#050505] px-4 py-2.5 text-sm font-semibold text-white transition hover:border-[#FF8C00]"
            >
              <Upload className="h-4 w-4 text-[#FF8C00]" />
              <span>Restore JSON</span>
            </button>
          </div>
        </div>

        <PWAInstallButton variant="card" />
      </div>
    </div>
  );
}
