import { Download, Share, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'card' | 'compact';
}

export function PWAInstallButton({ variant = 'card' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (!isInstallable && !isIOS) {
    return null;
  }

  if (variant === 'compact') {
    return (
      <>
        <button
          type="button"
          onClick={() => {
            if (isInstallable) {
              void install();
            } else if (isIOS) {
              setShowIOSGuide(true);
            }
          }}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#00BFFF]/35 bg-[#00BFFF]/10 px-3.5 py-2 text-xs font-semibold text-[#00BFFF] transition hover:bg-[#00BFFF]/20 active:scale-[0.98] whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          <span>Install app</span>
        </button>

        {showIOSGuide && (
          <IOSInstallModal onClose={() => setShowIOSGuide(false)} />
        )}
      </>
    );
  }

  return (
    <>
      <div className="rounded-2xl border border-white/10 bg-[#111111] p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-white">Install app on your phone</h3>
            <p className="mt-1 text-sm text-neutral-400">
              Add F Solution to your home screen for instant offline access.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (isInstallable) {
                void install();
              } else if (isIOS) {
                setShowIOSGuide(true);
              }
            }}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl brand-gradient-bg px-5 py-3 text-sm font-semibold text-white transition active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" />
            <span>{isIOS ? 'How to install' : 'Install app'}</span>
          </button>
        </div>
      </div>

      {showIOSGuide && (
        <IOSInstallModal onClose={() => setShowIOSGuide(false)} />
      )}
    </>
  );
}

function IOSInstallModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-4 backdrop-blur-sm sm:items-center">
      <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#111111] p-6 text-white shadow-2xl">
        <div className="flex items-center justify-between gap-4">
          <h3 className="text-lg font-bold">Install on iPhone or iPad</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close instructions"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-neutral-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <ol className="mt-4 space-y-3 text-sm text-neutral-300">
          <li className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-[#00BFFF]">
              1
            </span>
            <span>
              Tap the <strong className="inline-flex items-center gap-1 text-white"><Share className="inline h-4 w-4 text-[#00BFFF]" /> Share</strong> button in Safari.
            </span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-[#00BFFF]">
              2
            </span>
            <span>
              Scroll down and tap <strong className="text-white">Add to Home Screen</strong>.
            </span>
          </li>
        </ol>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 min-h-[48px] w-full rounded-xl bg-white/10 py-3 text-sm font-semibold text-white transition hover:bg-white/15"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
