// src/components/dashboard/ClientActionControls.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { acceptQuote, offHireEquipment } from "@/app/dashboard/actions";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Clock, Loader2, AlertCircle, Phone } from "lucide-react";
import type { HireStatus } from "@/types/database";

interface Props {
  requestId: string;
  status: HireStatus;
  quotedPrice: number | null;
  machineName: string;
}

export default function ClientActionControls({
  requestId,
  status,
  quotedPrice,
  machineName,
}: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAcceptQuote() {
    if (loading) return;
    if (!confirm(`Confirm booking for ${machineName} at R ${quotedPrice?.toLocaleString()}?`)) return;
    setLoading(true);
    setError(null);
    try {
      const result = await acceptQuote(requestId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    } catch {
      setError("We couldn't confirm this booking. Try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleOffHire() {
    if (loading) return;
    if (!confirm(`Are you ready to off-hire ${machineName}? This will timestamp the end of hire for billing.`)) return;
    setLoading(true);
    setError(null);
    try {
      const result = await offHireEquipment(requestId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    } catch {
      setError("We couldn't off-hire this machine. Try again.");
    } finally {
      setLoading(false);
    }
  }

  const failure = error ? (
    <p role="alert" className="font-mono text-xs text-red-300">
      {error}
    </p>
  ) : null;

  if (status === "quoted" && quotedPrice) {
    return (
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <Button
          onClick={handleAcceptQuote}
          disabled={loading}
          className="h-10 bg-emerald-500 hover:bg-emerald-400 text-black font-mono text-xs font-bold uppercase tracking-wider px-5 shadow-lg flex items-center gap-2"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
          Accept Quote &amp; Confirm Dispatch
        </Button>

        <a
          href="tel:+27698343972"
          className="h-10 border border-white/10 hover:border-white/30 text-zinc-300 font-mono text-xs font-medium px-4 flex items-center justify-center gap-2 rounded-md transition-colors"
        >
          <Phone className="h-3.5 w-3.5" />
          Discuss Quote
        </a>
        {failure}
      </div>
    );
  }

  if (status === "active") {
    return (
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <Button
          onClick={handleOffHire}
          disabled={loading}
          className="h-10 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-mono text-xs font-bold uppercase tracking-wider px-5 shadow-lg flex items-center gap-2"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Clock className="h-4 w-4" />}
          Digital Off-Hire (Stop Billing)
        </Button>

        <a
          href="tel:+27698343972"
          className="h-10 border border-red-500/30 bg-red-500/10 hover:bg-red-500 hover:text-black text-red-400 font-mono text-xs font-medium px-4 flex items-center justify-center gap-2 rounded-md transition-colors"
        >
          <AlertCircle className="h-3.5 w-3.5" />
          Report Breakdown / Issue
        </a>
        {failure}
      </div>
    );
  }

  if (status === "pending" || status === "sourcing") {
    return (
      <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
        <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
        <span>PlantGrid logistics desk is securing machine &amp; logistics rate...</span>
      </div>
    );
  }

  if (status === "off_hired") {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-400">
        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
        Hire Concluded · Awaiting transport pickup
      </span>
    );
  }

  return null;
}