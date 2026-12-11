import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="no-print fixed top-3 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-[#FF8C00]/40 bg-[#111111]/95 px-3.5 py-2 text-xs font-medium text-white shadow-lg backdrop-blur-md"
    >
      <WifiOff className="h-3.5 w-3.5 text-[#FF8C00] shrink-0" />
      <span className="whitespace-nowrap">Offline mode — invoices saved on device</span>
    </div>
  );
}
