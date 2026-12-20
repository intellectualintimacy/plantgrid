"use client";

import { useEffect } from "react";
import Image from "next/image";
import {
  X,
  HardHat,
  Zap,
  MapPin,
  Truck,
  MessageSquare,
  Fuel,
  Sliders,
  CheckCircle2,
} from "lucide-react";

import type { MachineryWithCategory, HireType } from "@/types/database";
import HireModal from "@/components/HireModal";

const money = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  maximumFractionDigits: 0,
});

interface Props {
  machine: MachineryWithCategory | null;
  onClose: () => void;
  regionLabel: string;
  regionKey: string;
}

const SPEC_LABELS: Record<string, string> = {
  make: "Manufacturer",
  model: "Model",
  year: "Year of manufacture",
  condition: "Condition",
  operating_hours: "Operating hours",
  weight: "Operating weight",
  engine_power: "Engine power",
  dig_depth: "Maximum digging depth",
  bucket_capacity: "Bucket capacity",
  lift_capacity: "Lift capacity",
  max_lift_height: "Maximum lift height",
  width: "Machine width",
  length: "Machine length",
  height: "Machine height",
  fuel: "Fuel type",
  fuel_arrangement: "Fuel arrangement",
  emission_stage: "Emissions standard",
  attachments: "Attachments",
  additional_features: "Additional features",
  depot_location: "Depot location",
};

function formatLabel(key: string) {
  return SPEC_LABELS[key] ??
    key.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatValue(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;

  if (typeof value === "boolean") return value ? "Yes" : "No";

  if (Array.isArray(value)) {
    const values = value
      .map((item) => formatValue(item))
      .filter((item): item is string => Boolean(item));

    return values.length ? values.join(", ") : null;
  }

  if (typeof value === "object") {
    return null;
  }

  return String(value);
}

function getPublicSpecs(machine: MachineryWithCategory) {
  const specs = (machine.specs ?? {}) as Record<string, unknown>;

  return Object.entries(specs)
    .filter(([key]) => key !== "listing_details")
    .map(([key, value]) => ({
      key,
      label: formatLabel(key),
      value: formatValue(value),
    }))
    .filter(
      (item): item is { key: string; label: string; value: string } =>
        Boolean(item.value)
    );
}

function getHireTypes(machine: MachineryWithCategory): HireType[] {
  const value = (machine.specs as Record<string, unknown> | null)?.hire_types;

  if (!Array.isArray(value)) return [];

  return value.filter(
    (item): item is HireType => item === "dry" || item === "wet"
  );
}

export default function MachineDetailModal({
  machine,
  onClose,
  regionLabel,
  regionKey,
}: Props) {
  useEffect(() => {
    if (!machine) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [machine, onClose]);

  if (!machine) return null;

  const specs = getPublicSpecs(machine);
  const hireTypes = getHireTypes(machine);

  const daily = Number(machine.base_daily_rate);
  const weekly = Number(machine.base_weekly_rate);

  const validDaily = Number.isFinite(daily) && daily >= 0;
  const validWeekly = Number.isFinite(weekly) && weekly >= 0;

  const mobilizationHours =
    typeof machine.mobilization_hours === "number" &&
    Number.isFinite(machine.mobilization_hours)
      ? machine.mobilization_hours
      : null;

  const whatsappQuery = encodeURIComponent(
    `Hi PlantGrid Dispatch, I am enquiring about the ${machine.name} listed on plantgrid.co.za for a project in ${regionLabel}. Please confirm availability, mobilisation and the applicable hire terms.`
  );

  const operatorAvailable = (
    machine.specs as Record<string, unknown> | null
  )?.operator_available;

  const fuelArrangement = (
    machine.specs as Record<string, unknown> | null
  )?.fuel_arrangement;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-3 sm:p-6"
      role="presentation"
    >
      <button
        type="button"
        aria-label="Close machine details"
        onClick={onClose}
        className="fixed inset-0 cursor-default bg-black/85 backdrop-blur-md"
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="machine-detail-title"
        className="relative z-10 max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/10 bg-zinc-950 font-sans text-zinc-100 shadow-2xl"
      >
        {/* Header */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/10 bg-zinc-950/95 px-5 py-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <span className="max-w-[45%] truncate rounded bg-amber-400 px-2 py-1 font-mono text-[10px] font-bold uppercase text-zinc-950">
              {machine.category?.name || "Plant equipment"}
            </span>

            {mobilizationHours !== null && (
              <span className="truncate font-mono text-xs text-zinc-400">
                {mobilizationHours <= 24
                  ? "Up to 24-hour mobilisation"
                  : `${mobilizationHours}-hour mobilisation estimate`}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 text-zinc-400 transition-colors hover:border-white/30 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-8 p-5 sm:p-8">
          {/* Main image and rates */}
          <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-2">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/10 bg-zinc-900">
              {machine.image_url ? (
                <Image
                  src={machine.image_url}
                  alt={machine.name}
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover"
                  priority
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-zinc-600">
                  <HardHat className="h-10 w-10 text-zinc-700" />
                  <span className="font-mono text-xs uppercase tracking-widest">
                    Equipment photo unavailable
                  </span>
                </div>
              )}

              {mobilizationHours !== null && mobilizationHours <= 24 && (
                <div className="absolute left-3 top-3 flex items-center gap-1 rounded border border-amber-400/20 bg-zinc-950/90 px-2.5 py-1 font-mono text-[10px] font-bold text-amber-400">
                  <Zap className="h-3 w-3 fill-amber-400" />
                  24H MOBILISATION
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <span className="font-mono text-xs uppercase tracking-widest text-zinc-400">
                  Equipment listing
                </span>

                <h2
                  id="machine-detail-title"
                  className="mt-1 font-mono text-2xl font-bold uppercase text-white sm:text-3xl"
                >
                  {machine.name}
                </h2>

                <p className="mt-2 flex items-center gap-1.5 font-mono text-xs text-amber-400">
                  <MapPin className="h-3.5 w-3.5" />
                  Listed for {regionLabel} sourcing
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl border border-white/10 bg-zinc-900/60 p-4">
                <div>
                  <span className="block font-mono text-[10px] uppercase text-zinc-500">
                    Daily hire rate
                  </span>
                  <p className="mt-0.5 font-mono text-xl font-bold text-white">
                    {validDaily ? money.format(daily) : "On request"}
                    {validDaily && (
                      <span className="text-xs font-normal text-zinc-500"> /day</span>
                    )}
                  </p>
                </div>

                <div className="border-l border-white/10 pl-4">
                  <span className="block font-mono text-[10px] uppercase text-amber-400/90">
                    Weekly hire rate
                  </span>
                  <p className="mt-0.5 font-mono text-xl font-bold text-amber-400">
                    {validWeekly ? money.format(weekly) : "On request"}
                    {validWeekly && (
                      <span className="text-xs font-normal text-amber-400/60"> /week</span>
                    )}
                  </p>
                </div>
              </div>

              <p className="font-mono text-[10px] leading-relaxed text-zinc-500">
                Rates are indicative listing rates. Final pricing, availability,
                transport and hire conditions are confirmed in your quotation.
              </p>

              {/* Only show hire capabilities explicitly recorded by supplier */}
              {hireTypes.length > 0 && (
                <div className="space-y-2">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                    Recorded hire options
                  </span>

                  <div className="flex flex-wrap gap-2">
                    {hireTypes.includes("dry") && (
                      <span className="rounded border border-white/10 bg-zinc-900 px-3 py-2 font-mono text-[10px] uppercase text-zinc-300">
                        Dry hire
                      </span>
                    )}
                    {hireTypes.includes("wet") && (
                      <span className="rounded border border-white/10 bg-zinc-900 px-3 py-2 font-mono text-[10px] uppercase text-zinc-300">
                        Wet hire
                      </span>
                    )}
                  </div>
                </div>
              )}

              {operatorAvailable === true && (
                <div className="flex items-center gap-2 rounded-lg border border-white/5 bg-zinc-900/40 p-3 font-mono text-xs text-zinc-300">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Supplier indicates operator availability
                </div>
              )}

              {typeof fuelArrangement === "string" && fuelArrangement && (
                <div className="flex items-center gap-2 rounded-lg border border-white/5 bg-zinc-900/40 p-3 font-mono text-xs text-zinc-300">
                  <Fuel className="h-4 w-4 text-amber-400" />
                  Fuel: {fuelArrangement}
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          {machine.description && (
            <section className="space-y-2 border-t border-white/10 pt-6">
              <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-amber-400">
                Equipment description
              </h3>
              <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-300">
                {machine.description}
              </p>
            </section>
          )}

          {/* Specifications */}
          <section className="space-y-3 border-t border-white/10 pt-6">
            <h3 className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-amber-400">
              <Sliders className="h-4 w-4" />
              Equipment specifications
            </h3>

            {specs.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 font-mono text-xs sm:grid-cols-2">
                {specs.map((spec) => (
                  <div
                    key={spec.key}
                    className="flex flex-col justify-between rounded-lg border border-white/[0.06] bg-zinc-900/50 p-3"
                  >
                    <span className="text-[10px] uppercase tracking-wider text-zinc-500">
                      {spec.label}
                    </span>
                    <span className="mt-1 break-words text-sm font-semibold text-zinc-100">
                      {spec.value}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-lg border border-dashed border-white/10 p-5 font-mono text-xs text-zinc-500">
                Detailed specifications have not been supplied for this listing.
                Contact PlantGrid to confirm the machine's configuration.
              </p>
            )}
          </section>

          {/* Logistics note */}
          <div className="space-y-1 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 font-mono text-xs text-zinc-400">
            <p className="flex items-center gap-2 font-bold uppercase text-amber-300">
              <Truck className="h-4 w-4" />
              Delivery and mobilisation
            </p>
            <p>
              Transport and mobilisation costs are confirmed separately based
              on the project site, machine dimensions and supplier arrangements.
            </p>
          </div>

          {/* Actions */}
          <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 sm:flex-row">
            <a
              href={`https://wa.me/27698343972?text=${whatsappQuery}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-6 font-mono text-xs font-bold uppercase tracking-wider text-emerald-400 transition-all hover:bg-emerald-500 hover:text-black sm:w-auto"
            >
              <MessageSquare className="h-4 w-4" />
              Ask dispatch
            </a>

            <div className="w-full sm:min-w-[240px] sm:w-auto">
              <HireModal
                machine={{ id: machine.id, name: machine.name }}
                regionKey={regionKey}
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}