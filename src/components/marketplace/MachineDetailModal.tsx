// src/components/marketplace/MachineDetailModal.tsx
"use client";

import Image from "next/image";
import { 
  X, 
  HardHat, 
  Zap, 
  MapPin, 
  Sliders, 
  MessageSquare,
  Hash
} from "lucide-react";
import type { MachineryWithCategory } from "@/types/database";
import HireModal from "@/components/HireModal";

const money = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  maximumFractionDigits: 0,
});

const DISPATCH_WHATSAPP = "27698343972";

interface Props {
  machine: MachineryWithCategory | null;
  onClose: () => void;
  regionLabel: string;
  regionKey: string;
}

export default function MachineDetailModal({
  machine,
  onClose,
  regionLabel,
  regionKey,
}: Props) {
  if (!machine) return null;

  const specs = Object.entries((machine.specs || {}) as Record<string, unknown>).filter(
    ([, v]) => v !== null && v !== undefined && v !== "" && v !== false
  );
  
  const daily = Number(machine.base_daily_rate);
  const weekly = Number(machine.base_weekly_rate);

  // Dynamic WhatsApp query based on exact machine properties
  const whatsappQuery = encodeURIComponent(
    `Hi PlantGrid Dispatch, I am inquiring about the ${machine.name} (Ref: ${machine.id.substring(0, 8)}) for site dispatch in ${regionLabel}. Please confirm availability and terms.`
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <div 
        onClick={onClose}
        className="fixed inset-0 bg-black/85 backdrop-blur-md transition-opacity"
      />

      {/* Modal Dialog Card */}
      <div className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl border border-white/10 bg-zinc-950 text-zinc-100 shadow-2xl z-10 font-sans">
        {/* Header */}
        <div className="sticky top-0 z-20 flex items-center justify-between border-b border-white/10 bg-zinc-950/95 px-6 py-4 backdrop-blur-md">
          <div className="flex items-center gap-2">
            {machine.category?.name && (
              <span className="rounded bg-amber-400 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-zinc-950">
                {machine.category.name}
              </span>
            )}

            {machine.plant_unit_number && (
              <span className="inline-flex items-center gap-1 rounded border border-white/10 bg-zinc-900 px-2 py-0.5 font-mono text-[10px] text-zinc-400">
                <Hash className="h-2.5 w-2.5" />
                {machine.plant_unit_number}
              </span>
            )}

            {typeof machine.mobilization_hours === "number" && (
              <span className="font-mono text-xs text-zinc-400">
                {machine.mobilization_hours}h Mobilization
              </span>
            )}
          </div>

          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:border-white/30 hover:text-white transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Top Section: Photo & Pricing */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            {/* Machine Photo */}
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/10 bg-zinc-900">
              {machine.image_url ? (
                <Image
                  src={machine.image_url}
                  alt={machine.name}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-zinc-600">
                  <HardHat className="h-10 w-10 text-zinc-700" />
                  <span className="font-mono text-xs uppercase tracking-widest text-zinc-500">
                    No Photo Uploaded
                  </span>
                </div>
              )}

              {typeof machine.mobilization_hours === "number" && machine.mobilization_hours <= 24 && (
                <div className="absolute top-3 left-3 flex items-center gap-1 rounded bg-zinc-950/90 px-2 py-1 font-mono text-[10px] font-bold text-amber-400 backdrop-blur border border-amber-400/20">
                  <Zap className="h-3 w-3 fill-amber-400" />
                  <span>24H DISPATCH</span>
                </div>
              )}
            </div>

            {/* Title & Rates */}
            <div className="space-y-4">
              <div>
                <h2 className="font-mono text-xl sm:text-2xl font-bold uppercase text-white">
                  {machine.name}
                </h2>
                <p className="mt-1 flex items-center gap-1.5 font-mono text-xs text-amber-400">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>{regionLabel}</span>
                </p>
              </div>

              {/* Exact Database Rates */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-zinc-900/60 p-4">
                <div>
                  <span className="font-mono text-[10px] uppercase text-zinc-500 block">
                    Daily Rate
                  </span>
                  <p className="font-mono text-lg font-bold text-white mt-0.5">
                    {money.format(daily)}
                    <span className="text-xs font-normal text-zinc-500"> /day</span>
                  </p>
                </div>

                <div className="border-l border-white/10 pl-4">
                  <span className="font-mono text-[10px] uppercase text-amber-400/90 block">
                    Weekly Rate
                  </span>
                  <p className="font-mono text-lg font-bold text-amber-400 mt-0.5">
                    {money.format(weekly)}
                    <span className="text-xs font-normal text-amber-400/60"> /wk</span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Supplier Description: Only rendered if present in database */}
          {machine.description && (
            <div className="space-y-2 border-t border-white/10 pt-5">
              <h3 className="font-mono text-xs uppercase tracking-widest text-amber-400 font-bold">
                Details About The Machine
              </h3>
              <p className="text-sm text-zinc-300 leading-relaxed font-sans whitespace-pre-line">
                {machine.description}
              </p>
            </div>
          )}

          {/* Machine Specs: Only render what actually exists in specs JSONB */}
          {specs.length > 0 && (
            <div className="space-y-3 border-t border-white/10 pt-5">
              <h3 className="font-mono text-xs uppercase tracking-widest text-amber-400 font-bold flex items-center gap-2">
                <Sliders className="h-3.5 w-3.5" />
                <span>Specifications</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono text-xs">
                {specs.map(([key, value]) => (
                  <div
                    key={key}
                    className="flex flex-col justify-between rounded-lg border border-white/[0.06] bg-zinc-900/50 p-3"
                  >
                    <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                      {key.replace(/_/g, " ")}
                    </span>
                    <span className="font-semibold text-zinc-100 text-xs mt-1">
                      {value === true ? "Yes" : String(value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Footer */}
          <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <a
              href={`https://wa.me/${DISPATCH_WHATSAPP}?text=${whatsappQuery}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto h-11 rounded-lg border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500 hover:text-black text-emerald-400 font-mono text-xs font-bold uppercase tracking-wider px-5 flex items-center justify-center gap-2 transition-all"
            >
              <MessageSquare className="h-4 w-4" />
              WhatsApp Inquiry
            </a>

            <div className="w-full sm:w-auto sm:min-w-[220px]">
              <HireModal machine={{ id: machine.id, name: machine.name }} regionKey={regionKey} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}