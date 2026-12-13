// src/components/NetworkStatusBanner.tsx
"use client";

import { useEffect, useState } from "react";
import { WifiOff, Wifi } from "lucide-react";

export default function NetworkStatusBanner() {
  const [isOnline, setIsOnline] = useState(true);
  const [showRestored, setShowRestored] = useState(false);

  useEffect(() => {
    // Initial check on mount
    setIsOnline(navigator.onLine);

    function handleOnline() {
      setIsOnline(true);
      setShowRestored(true);
      // Automatically hide the green "restored" banner after 3 seconds
      const timer = setTimeout(() => {
        setShowRestored(false);
      }, 3000);
      return () => clearTimeout(timer);
    }

    function handleOffline() {
      setShowRestored(false);
      setIsOnline(false);
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Normal online state: render nothing
  if (isOnline && !showRestored) {
    return null;
  }

  // Offline Warning Banner
  if (!isOnline) {
    return (
      <aside
        role="alert"
        aria-live="assertive"
        className="fixed top-0 left-0 right-0 z-[100] border-b border-amber-500 bg-amber-400 text-zinc-950 px-4 py-2.5 text-center font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-2xl transition-transform"
      >
        <WifiOff className="h-4 w-4 shrink-0 animate-pulse" />
        <span>
          No connection, you are currently offline. Site requests will resume once internet reconnects.
        </span>
      </aside>
    );
  }

  // Briefly Show "Back Online" Confirmation
  return (
    <aside
      role="status"
      aria-live="polite"
      className="fixed top-0 left-0 right-0 z-[100] border-b border-emerald-600 bg-emerald-500 text-zinc-950 px-4 py-2.5 text-center font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-2xl transition-transform"
    >
      <Wifi className="h-4 w-4 shrink-0" />
      <span>Connection Restored, back Online</span>
    </aside>
  );
}