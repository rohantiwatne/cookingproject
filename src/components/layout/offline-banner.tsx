"use client";

import { useEffect, useState } from "react";
import { RefreshCw, WifiOff } from "lucide-react";

export function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    function updateStatus() {
      setIsOnline(navigator.onLine);
    }

    updateStatus();
    window.addEventListener("online", updateStatus);
    window.addEventListener("offline", updateStatus);
    return () => {
      window.removeEventListener("online", updateStatus);
      window.removeEventListener("offline", updateStatus);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="bg-foreground text-background fixed inset-x-3 top-3 z-50 mx-auto flex max-w-xl items-center gap-3 rounded-2xl px-4 py-3 shadow-lg"
    >
      <WifiOff size={18} aria-hidden="true" className="shrink-0" />
      <p className="min-w-0 flex-1 text-sm leading-relaxed">
        You&apos;re offline. Changes may not save until you reconnect.
      </p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3 text-sm font-bold"
        aria-label="Retry connection"
      >
        <RefreshCw size={16} aria-hidden="true" />
        Retry
      </button>
    </div>
  );
}
