import {
  CheckCircle2,
  Download,
  Monitor,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { type DevicePlatform, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'card' | 'compact';
}

export function PWAInstallButton({ variant = 'card' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  if (isInstalled) {
    return null;
  }

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#00BFFF]/35 bg-[#00BFFF]/10 px-2.5 py-2 text-[11px] font-semibold text-[#00BFFF] transition hover:bg-[#00BFFF]/20 active:scale-[0.98] whitespace-nowrap shrink-0 sm:min-h-[42px] sm:gap-2 sm:px-3.5 sm:text-xs"
      >
        <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
        <span>Download App</span>
      </button>
    );
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-[#101116] p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-bold text-white">Install F Solution App</h3>
          <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">
            Install on Android, Windows, or iPhone for offline access and full-screen billing without browser bars.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void install()}
          className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl brand-orange-gradient px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#FF8C00]/20 transition hover:brightness-110 active:scale-[0.98] whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4 shrink-0" />
          <span>{isInstallable ? 'Install App' : isIOS ? 'Add to Home Screen' : 'Download App'}</span>
        </button>
      </div>
    </div>
  );
}

type GuideTab = 'android' | 'windows' | 'ios';

function platformToTab(platform: DevicePlatform): GuideTab {
  if (platform === 'ios') return 'ios';
  if (platform === 'android') return 'android';
  return 'windows';
}

export function PWAInstallModal() {
  const { isInstallable, isInstalled, platform, isGuideOpen, closeGuide, install } =
    usePWAInstall();
  const [activeTab, setActiveTab] = useState<GuideTab>(() => platformToTab(platform));

  useEffect(() => {
    if (isGuideOpen) {
      setActiveTab(platformToTab(platform));
    }
  }, [isGuideOpen, platform]);

  if (!isGuideOpen || isInstalled) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-modal-title"
      className="no-print fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-4 backdrop-blur-sm sm:items-center"
      onClick={closeGuide}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-[#101116] p-6 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-none absolute -top-20 -left-20 h-44 w-44 rounded-full bg-[#FF8C00]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -right-20 h-44 w-44 rounded-full bg-[#00BFFF]/20 blur-3xl" />

        <div className="relative">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src="/logo-small.png"
                alt="F Solution"
                className="h-11 w-11 rounded-xl border border-white/10 bg-black object-contain shrink-0"
              />
              <div>
                <h3 id="pwa-install-modal-title" className="text-lg font-extrabold text-white">
                  Install F Solution App
                </h3>
                <p className="text-xs text-[#A1A1AA]">
                  Works offline with all your saved invoices &amp; repairs
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closeGuide}
              aria-label="Close installation guide"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-[#A1A1AA] transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {isInstallable && (
            <div className="mt-5 rounded-2xl border border-[#FF8C00]/35 bg-[#FF8C00]/10 p-4">
              <p className="text-xs font-medium text-white">
                Your browser is ready for instant installation.
              </p>
              <button
                type="button"
                onClick={() => void install()}
                className="mt-3 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl brand-orange-gradient px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#FF8C00]/25 transition hover:brightness-110"
              >
                <Download className="h-4 w-4" />
                <span>Install Now</span>
              </button>
            </div>
          )}

          {/* Platform selector tabs */}
          <div className="mt-5 grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-[#050505] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('android')}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
                activeTab === 'android'
                  ? 'bg-[#171923] text-[#FF8C00] border border-[#FF8C00]/30'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>Android</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('windows')}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
                activeTab === 'windows'
                  ? 'bg-[#171923] text-[#00BFFF] border border-[#00BFFF]/30'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>Windows</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ios')}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
                activeTab === 'ios'
                  ? 'bg-[#171923] text-white border border-white/20'
                  : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              <Share className="h-3.5 w-3.5" />
              <span>iPhone</span>
            </button>
          </div>

          {/* Step-by-step instructions */}
          <div className="mt-4 rounded-2xl border border-white/10 bg-[#050505] p-4">
            {activeTab === 'android' && (
              <ol className="space-y-3 text-sm text-neutral-300">
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FF8C00]/15 text-xs font-bold text-[#FF8C00]">
                    1
                  </span>
                  <span>
                    Open this page in <strong className="text-white">Google Chrome</strong> on your Android phone.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FF8C00]/15 text-xs font-bold text-[#FF8C00]">
                    2
                  </span>
                  <span>
                    Tap the{' '}
                    <strong className="inline-flex items-center gap-0.5 text-white">
                      <MoreVertical className="inline h-3.5 w-3.5 text-[#FF8C00]" /> menu
                    </strong>{' '}
                    in the top-right corner of Chrome.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FF8C00]/15 text-xs font-bold text-[#FF8C00]">
                    3
                  </span>
                  <span>
                    Tap <strong className="text-white">Install app</strong> or{' '}
                    <strong className="text-white">Add to Home screen</strong> and confirm.
                  </span>
                </li>
              </ol>
            )}

            {activeTab === 'windows' && (
              <ol className="space-y-3 text-sm text-neutral-300">
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#00BFFF]/15 text-xs font-bold text-[#00BFFF]">
                    1
                  </span>
                  <span>
                    Open F Solution in <strong className="text-white">Google Chrome</strong> or{' '}
                    <strong className="text-white">Microsoft Edge</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#00BFFF]/15 text-xs font-bold text-[#00BFFF]">
                    2
                  </span>
                  <span>
                    Click the <strong className="text-white">Install</strong> icon on the right side of the browser address bar (or open Browser Menu → Apps).
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#00BFFF]/15 text-xs font-bold text-[#00BFFF]">
                    3
                  </span>
                  <span>
                    Click <strong className="text-white">Install</strong> to add F Solution to your Windows Desktop and Start Menu.
                  </span>
                </li>
              </ol>
            )}

            {activeTab === 'ios' && (
              <ol className="space-y-3 text-sm text-neutral-300">
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#00BFFF]/15 text-xs font-bold text-[#00BFFF]">
                    1
                  </span>
                  <span>
                    Open this website in <strong className="text-white">Safari</strong> on your iPhone or iPad.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#00BFFF]/15 text-xs font-bold text-[#00BFFF]">
                    2
                  </span>
                  <span>
                    Tap the{' '}
                    <strong className="inline-flex items-center gap-1 text-white">
                      <Share className="inline h-3.5 w-3.5 text-[#00BFFF]" /> Share
                    </strong>{' '}
                    button in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#00BFFF]/15 text-xs font-bold text-[#00BFFF]">
                    3
                  </span>
                  <span>
                    Scroll down and tap{' '}
                    <strong className="inline-flex items-center gap-1 text-white">
                      <PlusSquare className="inline h-3.5 w-3.5 text-[#FF8C00]" /> Add to Home Screen
                    </strong>
                    , then tap <strong className="text-white">Add</strong>.
                  </span>
                </li>
              </ol>
            )}
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs text-[#A1A1AA]">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>Your existing invoices, repairs, and shop settings stay safely on this device.</span>
          </div>

          <button
            type="button"
            onClick={closeGuide}
            className="mt-5 min-h-[46px] w-full rounded-xl border border-white/15 bg-white/5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
