// src/components/partner/PartnerMachineRow.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toggleMachineAvailability } from "@/app/partner/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";

interface Props {
  machine: {
    id: string;
    name: string;
    plant_unit_number?: string | null;
    is_active: boolean | null;
    wholesale_daily_rate: number | null;
    wholesale_weekly_rate: number | null;
    base_daily_rate: number;
    category?: { name: string } | null;
  };
}

export default function PartnerMachineRow({ machine }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const active = Boolean(machine.is_active);

  async function handleToggle() {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const result = await toggleMachineAvailability(machine.id);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.refresh();
    } catch {
      setError("Availability could not be updated.");
    } finally {
      setLoading(false);
    }
  }

  const wholesaleDaily = machine.wholesale_daily_rate
    ? `R ${Number(machine.wholesale_daily_rate).toLocaleString()}`
    : "—";

  const publicDaily = `R ${Number(machine.base_daily_rate).toLocaleString()}`;

  return (
    <div className="p-5 space-y-3 hover:bg-zinc-900/60 transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className="border-white/10 font-mono text-[10px] text-zinc-400"
          >
            {machine.category?.name || "Equipment"}
          </Badge>
          {machine.plant_unit_number && (
            <span className="font-mono text-xs text-amber-400 font-bold">
              #{machine.plant_unit_number}
            </span>
          )}
        </div>
        <h3 className="font-mono text-base font-bold text-white">{machine.name}</h3>
      </div>

      <div className="flex items-center gap-8">
        <div className="text-right font-mono">
          <span className="text-[10px] uppercase text-zinc-500 block">
            Your Payout Rate
          </span>
          <span className="text-sm font-bold text-emerald-400">
            {wholesaleDaily}
            <span className="text-[10px] font-normal text-zinc-500"> /day</span>
          </span>
        </div>

        <div className="text-right font-mono">
          <span className="text-[10px] uppercase text-zinc-500 block">
            Marketplace Rate
          </span>
          <span className="text-sm font-bold text-zinc-300">
            {publicDaily}
            <span className="text-[10px] font-normal text-zinc-500"> /day</span>
          </span>
        </div>

        <Button
          onClick={handleToggle}
          disabled={loading}
          variant="outline"
          className={`h-9 font-mono text-xs font-semibold uppercase tracking-wider px-4 ${
            active
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30"
              : "border-zinc-700 bg-zinc-900 text-zinc-500 hover:text-white"
          }`}
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : active ? (
            "Available (Click to Pause)"
          ) : (
            "Paused (Click to Activate)"
          )}
        </Button>
      </div>
      </div>
      {error && (
        <p role="alert" className="font-mono text-xs text-red-300 sm:text-right">
          {error}
        </p>
      )}
    </div>
  );
}