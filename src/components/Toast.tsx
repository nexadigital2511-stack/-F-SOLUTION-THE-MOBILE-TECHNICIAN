import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'error';
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  return (
    <div
      aria-live="polite"
      className="no-print pointer-events-none fixed bottom-20 right-4 left-4 z-50 flex flex-col items-end gap-2 sm:left-auto sm:w-full sm:max-w-sm lg:bottom-6 lg:right-6"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className={`pointer-events-auto flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-2xl backdrop-blur-md ${
              toast.tone === 'error'
                ? 'border-[#FF4D6D]/50 bg-[#171923]/95 text-white'
                : 'border-[#00BFFF]/40 bg-[#101116]/95 text-white'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {toast.tone === 'error' ? (
                <AlertCircle className="h-4 w-4 text-[#FF4D6D] shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-[#00BFFF] shrink-0" />
              )}
              <span className="truncate">{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-neutral-400 hover:bg-white/10 hover:text-white shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
