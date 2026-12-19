// src/components/marketplace/MarketplaceContainer.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  HardHat,
  Link2,
  MapPin,
  Phone,
  Search,
  X,
  Zap,
  Layers,
  Radio,
  ArrowRight,
  MessageSquare
} from "lucide-react";

import HireModal from "@/components/HireModal";
import MachineDetailModal from "@/components/marketplace/MachineDetailModal";
import ProjectPackageModal from "@/components/marketplace/ProjectPackageModal";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DEFAULT_REGION, REGIONS, getRegion, type RegionKey } from "@/lib/regions";
import type {
  Category,
  HireType,
  MachineryWithCategory,
  MachinerySpecs,
} from "@/types/database";
import Link from "next/link";

/* ------------------------------------------------------------------ */
/* Constants & Currency                                               */
/* ------------------------------------------------------------------ */

const money = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  maximumFractionDigits: 0,
});

const DISPATCH_PHONE = "+27 69 834 3972";
const DISPATCH_HREF = "tel:+27698343972";

type FilterKey = "24h" | "dry" | "wet" | "stage-v";

const FILTER_DEFS: { key: FilterKey; label: string; hint: string }[] = [
  { key: "24h", label: "24h Site Mobilization", hint: "Machines mobilised to site within 24 hours" },
  { key: "dry", label: "Dry Hire (Self-Operate)", hint: "Request form opens with Dry Hire selected" },
  { key: "wet", label: "Wet Hire (With Certified Operator)", hint: "Request form opens with Wet Hire selected" },
  { key: "stage-v", label: "Stage-V Low Emission", hint: "Machines with a Stage V emissions rating" },
];
const FILTER_KEYS = FILTER_DEFS.map((f) => f.key);

const SPEC_PRIORITY = [
  "dig_depth",
  "max_dig_depth",
  "lift_capacity",
  "payload",
  "lift_height",
  "weight",
  "operating_weight",
  "width",
  "fuel",
];

/* ------------------------------------------------------------------ */
/* Pure Helpers                                                       */
/* ------------------------------------------------------------------ */

const norm = (s: string) =>
  s.toLowerCase().replace(/[-_/]+/g, " ").replace(/\s+/g, " ").trim();

function searchText(m: MachineryWithCategory) {
  const specText = Object.entries(m.specs ?? {})
    .map(([k, v]) => `${k} ${v ?? ""}`)
    .join(" ");
  return norm(`${m.name} ${m.category?.name ?? ""} ${specText}`);
}

function parseFilters(raw: string | null): Set<FilterKey> {
  const set = new Set<FilterKey>();
  for (const part of (raw ?? "").split(",")) {
    const key = part.trim() as FilterKey;
    if (FILTER_KEYS.includes(key)) set.add(key);
  }
  if (set.has("dry") && set.has("wet")) set.delete("wet");
  return set;
}

function inRegion(m: MachineryWithCategory, region: RegionKey) {
  const r = m.regions ?? [];
  return r.length === 0 || r.includes(region);
}

function isFastMobilization(m: MachineryWithCategory) {
  return typeof m.mobilization_hours === "number" && m.mobilization_hours <= 24;
}

function toSpecChips(specs: MachinerySpecs | null, max = 3) {
  const rank = (k: string) => {
    const i = SPEC_PRIORITY.indexOf(k);
    return i === -1 ? 99 : i;
  };
  return Object.entries(specs ?? {})
    .filter(([, v]) => v !== null && v !== false && v !== "")
    .sort(([a], [b]) => rank(a) - rank(b))
    .slice(0, max)
    .map(([key, v]) => ({
      key,
      label: key.replace(/[_-]+/g, " "),
      value: v === true ? "Yes" : String(v),
    }));
}

function writeParams(mutate: (p: URLSearchParams) => void) {
  const params = new URLSearchParams(window.location.search);
  mutate(params);
  const qs = params.toString();
  window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}#fleet`);
}

/* ------------------------------------------------------------------ */
/* Main Container Component                                           */
/* ------------------------------------------------------------------ */

interface Props {
  machinery: MachineryWithCategory[];
  categories: Category[];
}

export default function MarketplaceContainer({ machinery, categories }: Props) {
  const searchParams = useSearchParams();
  const urlCategory = searchParams.get("category");
  const urlQuery = searchParams.get("query") ?? "";
  const region = getRegion(searchParams.get("region"));
  const filters = parseFilters(searchParams.get("filter"));
  const only24h = filters.has("24h");
  const hireChoice: HireType | undefined = filters.has("wet")
    ? "wet"
    : filters.has("dry")
      ? "dry"
      : undefined;

  const [regionOpen, setRegionOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [inspectingMachine, setInspectingMachine] = useState<MachineryWithCategory | null>(null);
  const carouselRef = useRef<HTMLDivElement>(null);

  /* ---- Debounced Search ---- */
  const [queryInput, setQueryInput] = useState(urlQuery);
  const lastWritten = useRef(urlQuery);

  useEffect(() => {
    if (urlQuery !== lastWritten.current) {
      lastWritten.current = urlQuery;
      setQueryInput(urlQuery);
    }
  }, [urlQuery]);

  useEffect(() => {
    const value = queryInput.trim();
    if (value === lastWritten.current) return;
    const t = setTimeout(() => {
      lastWritten.current = value;
      writeParams((p) => (value ? p.set("query", value) : p.delete("query")));
    }, 280);
    return () => clearTimeout(t);
  }, [queryInput]);

  function clearSearch() {
    lastWritten.current = "";
    setQueryInput("");
    writeParams((p) => p.delete("query"));
  }

  function scrollCarousel(direction: "left" | "right") {
    if (carouselRef.current) {
      const scrollAmount = direction === "left" ? -360 : 360;
      carouselRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  }

  /* ---- Filtering Logic ---- */
  const indexed = useMemo(
    () => machinery.map((m) => ({ m, text: searchText(m) })),
    [machinery]
  );

  const baseFiltered = useMemo(() => {
    const tokens = norm(urlQuery).split(" ").filter(Boolean);
    return indexed
      .filter(({ m, text }) => {
        if (!inRegion(m, region.key)) return false;
        if (only24h && !isFastMobilization(m)) return false;
        return tokens.every((t) => text.includes(t));
      })
      .map((x) => x.m);
  }, [indexed, region.key, only24h, urlQuery]);

  const counts = useMemo(() => {
    const c = new Map<string, number>();
    for (const m of baseFiltered) {
      if (m.category_id) c.set(m.category_id, (c.get(m.category_id) ?? 0) + 1);
    }
    return c;
  }, [baseFiltered]);

  const activeCategory = categories.find((c) => c.slug === urlCategory) ?? null;
  const visible = activeCategory
    ? baseFiltered.filter((m) => m.category_id === activeCategory.id)
    : baseFiltered;

  const regionCount = useMemo(
    () => machinery.filter((m) => inRegion(m, region.key)).length,
    [machinery, region.key]
  );
  const hasActiveFilters = Boolean(urlQuery || activeCategory || filters.size);

  const setCategory = (slug: string | null) =>
    writeParams((p) => (slug ? p.set("category", slug) : p.delete("category")));

  function selectRegion(key: RegionKey) {
    writeParams((p) => (key === DEFAULT_REGION ? p.delete("region") : p.set("region", key)));
    setRegionOpen(false);
  }

  function clearAll() {
    lastWritten.current = "";
    setQueryInput("");
    writeParams((p) => {
      p.delete("category");
      p.delete("query");
      p.delete("filter");
    });
  }

  async function shareView() {
    const url = window.location.href;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch && navigator.share) {
      try {
        await navigator.share({ title: "PlantGrid fleet", url });
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  }

  const railBtn = (active: boolean, empty: boolean) =>
    `group flex shrink-0 items-center gap-3 rounded-lg border px-5 py-3 font-mono text-xs uppercase tracking-wider transition-all cursor-pointer ${
      active
        ? "border-amber-400 bg-amber-400 font-bold text-zinc-950 shadow-lg shadow-amber-400/10"
        : empty
          ? "border-white/5 bg-zinc-900/30 text-zinc-600 hover:border-white/20"
          : "border-white/10 bg-zinc-900/50 text-zinc-300 hover:border-white/30 hover:bg-zinc-900"
    }`;

  const countCls = (active: boolean) =>
    `rounded px-1.5 py-0.5 text-[10px] ${
      active ? "bg-black font-bold text-amber-400" : "bg-zinc-800 text-zinc-400"
    }`;

  return (
    <div className="space-y-6">
      {/* 1. Region Command & Search Bar */}
      <div className="flex flex-col items-stretch justify-between gap-4 rounded-xl border border-white/10 bg-zinc-900/80 p-4 shadow-2xl backdrop-blur-md sm:p-5 md:flex-row md:items-center">
        <button
          type="button"
          onClick={() => setRegionOpen(true)}
          aria-haspopup="dialog"
          className="group flex items-center gap-3 border-b border-white/10 pb-3 text-left md:border-b-0 md:border-r md:pb-0 md:pr-6 cursor-pointer"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-400/20 bg-amber-400/10 text-amber-400">
            <MapPin className="h-5 w-5" aria-hidden />
          </span>
          <span>
            <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
              Delivery Region:
              {region.isActive ? (
                <span className="inline-flex items-center gap-1 text-zinc-500 font-bold">
                  Live
                </span>
              ) : (
                <span className="text-zinc-500 font-normal">Expanding Soon</span>
              )}
            </span>
            <span className="flex flex-wrap items-center gap-x-1.5">
              <span className="font-mono text-sm font-bold leading-snug text-white">
                {region.label}
              </span>
              <span className="flex items-center font-mono text-xs text-amber-400 group-hover:text-amber-300">
                Change <ChevronDown className="ml-0.5 h-3 w-3" aria-hidden />
              </span>
            </span>
          </span>
        </button>

        <div className="relative max-w-xl flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
            aria-hidden
          />
          <input
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            aria-label="Search equipment"
            placeholder="Search equipment (e.g. 13-Ton, Telehandler, dig depth)…"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && clearSearch()}
            className="w-full rounded-lg border border-white/10 bg-zinc-950 py-3 pl-10 pr-10 font-mono text-base text-zinc-200 placeholder:text-zinc-600 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400 sm:py-2.5 sm:text-sm"
          />
          {queryInput && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-zinc-500 transition-colors hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          )}
        </div>

        <div className="hidden items-center gap-2 font-mono text-xs text-zinc-400 lg:flex">
          <span>
            {regionCount} {regionCount === 1 ? "unit" : "units"} in {region.short}
          </span>
        </div>
      </div>

      {/* 2. HIGH-IMPACT MULTI-MACHINE PROJECT PACKAGE BANNER */}
      {region.isActive && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 rounded-xl border border-amber-400/30 bg-amber-400/5 p-4 sm:p-5 backdrop-blur-md">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="rounded bg-amber-400 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-zinc-950">
                Bulk Sourcing
              </span>
            </div>
            <h3 className="font-mono text-base font-bold text-white uppercase">
              Need multiple machines?
            </h3>
            <p className="font-mono text-xs text-zinc-400">
              Configure full equipment packages (e.g. 3x Excavators, 4x Dumpers, 1x Telehandler) with custom project scopes.
            </p>
          </div>

          <div className="shrink-0">
            <ProjectPackageModal
              availableMachinery={machinery}
              currentRegionKey={region.key}
              currentRegionLabel={region.label}
            />
          </div>
        </div>
      )}

      {/* 3. CONTROLLED LAUNCH GATE: If region is not active, display expansion notice */}
      {!region.isActive ? (
        <div className="rounded-2xl border border-white/10 bg-zinc-900/40 p-8 sm:p-12 text-center space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-amber-400/20 bg-amber-400/10 text-amber-400">
            <Radio className="h-8 w-8 animate-pulse" />
          </div>

          <div className="max-w-xl mx-auto space-y-2">
            <span className="font-mono text-xs uppercase tracking-widest text-amber-400 font-bold">
              Controlled Regional Rollout
            </span>
            <h2 className="font-mono text-2xl sm:text-3xl font-bold uppercase text-white">
              Operations in {region.label} Activating Soon
            </h2>
            <p className="text-sm text-zinc-400 font-sans leading-relaxed pt-1">
              PlantGrid is currently executing a controlled launch focused exclusively on the{" "}
              <strong className="text-white font-mono">Durban, Pinetown, and Pietermaritzburg</strong> infrastructure corridors.
              Partner plant yards in {region.short} are currently being audited and onboarded.
            </p>
          </div>

          {/* Action CTAs for Inactive Region */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
            <button
              onClick={() => selectRegion("kwazulu-natal")}
              className="w-full sm:w-auto h-12 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 font-mono text-xs font-bold uppercase tracking-wider px-6 flex items-center justify-center gap-2 transition-all shadow-lg cursor-pointer"
            >
              <span>Switch to Active KZN Network (Durban/PMB)</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <a
              href={`https://wa.me/27698343972?text=${encodeURIComponent(
                `Hi PlantGrid Operations, I have a civil requirement in ${region.label}. Do you have cross-border or inter-provincial lowbed capacity available?`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto h-12 rounded-lg border border-white/15 bg-zinc-900 hover:border-white/30 text-white font-mono text-xs font-medium px-6 flex items-center justify-center gap-2 transition-all"
            >
              <MessageSquare className="h-4 w-4 text-emerald-400" />
              <span>Inquire on Inter-Provincial Mobilization</span>
            </a>
          </div>

          <p className="font-mono text-xs text-zinc-500 pt-2">
            Plant yards in {region.short} interested in listing equipment can register at{" "}
            <a href="/login" className="text-amber-400 underline">
              plantgrid.co.za/login
            </a>.
          </p>
        </div>
      ) : (
        /* Active Region View: Categories + Machinery Carousel */
        <>
          {/* Category Rails */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-mono text-sm uppercase tracking-wider text-zinc-400">
                Browse machinery categories
              </h2>
              <div className="flex items-center gap-4">
                <span aria-live="polite" className="font-mono text-xs text-amber-400/80">
                  Showing {visible.length} {visible.length === 1 ? "unit" : "units"}
                </span>
                <button
                  type="button"
                  onClick={shareView}
                  className="flex items-center gap-1.5 font-mono text-xs text-zinc-400 transition-colors hover:text-white cursor-pointer"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-amber-400" aria-hidden />
                  ) : (
                    <Link2 className="h-3.5 w-3.5" aria-hidden />
                  )}
                  {copied ? "Link copied" : "Share this view"}
                </button>
              </div>
            </div>

            <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none]">
              <button
                type="button"
                onClick={() => setCategory(null)}
                aria-pressed={!activeCategory}
                className={railBtn(!activeCategory, false)}
              >
                <span>All Machinery</span>
                <span className={countCls(!activeCategory)}>{baseFiltered.length}</span>
              </button>

              {categories.map((c) => {
                const n = counts.get(c.id) ?? 0;
                const active = activeCategory?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategory(c.slug)}
                    aria-pressed={active}
                    className={railBtn(active, n === 0)}
                  >
                    <span>{c.name}</span>
                    <span className={countCls(active)}>{n}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Results Carousel */}
          {visible.length === 0 ? (
            <EmptyState
              query={urlQuery}
              regionShort={region.short}
              hasActiveFilters={hasActiveFilters}
              onClear={clearAll}
              onChangeRegion={() => setRegionOpen(true)}
            />
          ) : (
            <div className="relative space-y-4 pt-2">
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => scrollCarousel("left")}
                  aria-label="Previous machinery"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-zinc-900 text-zinc-300 transition-colors hover:border-amber-400 hover:text-white cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCarousel("right")}
                  aria-label="Next machinery"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-zinc-900 text-zinc-300 transition-colors hover:border-amber-400 hover:text-white cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden />
                </button>
              </div>

              <div
                ref={carouselRef}
                className="flex gap-6 overflow-x-auto pb-4 pt-1 snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              >
                {visible.map((m) => (
                  <div
                    key={m.id}
                    className="w-[280px] sm:w-[320px] md:w-[340px] shrink-0 snap-start flex flex-col"
                  >
                    <MarketplaceCard
                      machine={m}
                      regionKey={region.key}
                      defaultHireType={hireChoice}
                      onInspect={() => setInspectingMachine(m)}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* 5. Marketplace Section Compact Footer */}
      <footer className="mt-20 border-t border-white/[0.08] pt-10 pb-6 font-mono text-xs text-zinc-500">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b border-white/5">
          {/* Brand & Hub */}
          <div className="space-y-1.5">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative flex items-center rounded-lg bg-white/95 px-3 py-1.5 shadow-md border border-white/20 transition-all duration-300 group-hover:bg-white group-hover:shadow-amber-400/10">
              <Image
                src="/PlantGrid_Logo.png"
                alt="PlantGrid South Africa"
                width={160}
                height={40}
                priority
                className="h-8 sm:h-9 w-auto object-contain"
              />
            </div>
          </Link>
            <span className="text-[10px] text-zinc-400">
              Controlled Launch: {region.label}
            </span>
          </div>

          {/* Quick Contact & Dispatch */}
          <div className="flex flex-wrap items-center gap-6 text-zinc-400">
            <div>
              <span className="text-[10px] uppercase text-zinc-600 block">Direct Sourcing Desk</span>
              <a href="tel:+27698343972" className="text-white hover:text-amber-400 transition-colors font-bold">
                +27 69 834 3972
              </a>
            </div>

            <div>
              <span className="text-[10px] uppercase text-zinc-600 block">WhatsApp Dispatch</span>
              <a 
                href="https://wa.me/27698343972" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-emerald-400 hover:underline"
              >
                Chat with Desk ↗
              </a>
            </div>
          </div>
        </div>

        {/* Legal Links & Copyright */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-6 text-[11px] text-zinc-500">
          <p>© {new Date().getFullYear()} PLANTGRID (PTY) LTD. ALL RIGHTS RESERVED.</p>

          <div className="flex flex-wrap items-center gap-4 text-zinc-400">
            <Link href="/terms" className="hover:text-white hover:underline transition-colors">
              Terms of Hire
            </Link>
            <span>·</span>
            <Link href="/privacy" className="hover:text-white hover:underline transition-colors">
              Privacy Policy
            </Link>
          </div>
        </div>
      </footer>

      {/* Full Machine Inspection Modal */}
      <MachineDetailModal
        machine={inspectingMachine}
        onClose={() => setInspectingMachine(null)}
        regionLabel={region.label}
        regionKey={region.key}
      />

      {/* Region Switcher Dialog */}
      <Dialog open={regionOpen} onOpenChange={setRegionOpen}>
        <DialogContent className="w-[calc(100%-1.5rem)] rounded-xl border-white/10 bg-zinc-950 p-5 text-zinc-100 sm:max-w-md sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="font-mono text-lg uppercase tracking-wider text-white">
              Delivery region
            </DialogTitle>
            <DialogDescription className="text-zinc-400">
              Select your project location. Our controlled launch currently operates across KwaZulu-Natal.
            </DialogDescription>
          </DialogHeader>

          <div role="radiogroup" aria-label="Delivery region" className="mt-3 space-y-2.5">
            {REGIONS.map((r) => {
              const active = r.key === region.key;
              const n = machinery.filter((m) => inRegion(m, r.key)).length;

              return (
                <button
                  key={r.key}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => selectRegion(r.key)}
                  className={`flex w-full items-center gap-3 rounded-lg border p-4 text-left transition-colors cursor-pointer ${
                    active
                      ? "border-amber-400 bg-amber-400/10"
                      : "border-white/10 bg-zinc-900 hover:border-white/30"
                  }`}
                >
                  <MapPin
                    className={`h-5 w-5 shrink-0 ${active ? "text-amber-400" : "text-zinc-500"}`}
                    aria-hidden
                  />
                  <span className="flex-1">
                    <span className="flex items-center justify-between">
                      <span className="font-mono text-sm font-bold text-white">{r.label}</span>
                      {r.isActive ? (
                        <span className="font-mono text-[9px] uppercase tracking-wider text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                          ● {r.statusLabel}
                        </span>
                      ) : (
                        <span className="font-mono text-[9px] uppercase tracking-wider text-zinc-500 bg-zinc-800 px-2 py-0.5 rounded">
                          {r.statusLabel}
                        </span>
                      )}
                    </span>
                    <span className="block font-mono text-xs text-zinc-500 mt-0.5">
                      {r.hub} · {n} units listed
                    </span>
                  </span>
                  {active && <Check className="h-4 w-4 text-amber-400 shrink-0" aria-hidden />}
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Card Component                                                      */
/* ------------------------------------------------------------------ */

function MarketplaceCard({
  machine,
  regionKey,
  defaultHireType,
  onInspect,
}: {
  machine: MachineryWithCategory;
  regionKey: RegionKey;
  defaultHireType?: HireType;
  onInspect: () => void;
}) {
  const chips = toSpecChips(machine.specs);
  const daily = Number(machine.base_daily_rate);
  const weekly = Number(machine.base_weekly_rate);

  return (
    <article 
      onClick={onInspect}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-white/10 bg-zinc-900/60 transition-all duration-300 hover:border-amber-400/50 hover:bg-zinc-900 hover:shadow-2xl hover:shadow-black cursor-pointer"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-white/[0.08] bg-zinc-950">
        {machine.image_url ? (
          <Image
            src={machine.image_url}
            alt={machine.name}
            fill
            sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, 50vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2">
            <HardHat className="h-8 w-8 text-zinc-700" />
            <span className="font-mono text-[9px] uppercase tracking-widest text-zinc-500">
              Photo coming soon
            </span>
          </div>
        )}

        {isFastMobilization(machine) && (
          <div className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded border border-amber-400/20 bg-zinc-950/90 px-2 py-1 font-mono text-[10px] font-bold text-amber-400 backdrop-blur">
            <Zap className="h-3 w-3 fill-amber-400" />
            <span>24H MOBILIZATION</span>
          </div>
        )}

        {machine.category?.name && (
          <div className="absolute right-2.5 top-2.5 rounded bg-zinc-950/80 px-2 py-0.5 font-mono text-[10px] uppercase text-zinc-300 backdrop-blur border border-white/10">
            {machine.category.name}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 font-mono text-base font-bold text-white transition-colors group-hover:text-amber-300">
          {machine.name}
        </h3>

        <p className="mt-1 text-[11px] font-mono text-zinc-400 group-hover:text-amber-400 transition-colors">
          Click for full civil specs &amp; dimensions →
        </p>

        {chips.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {chips.map((c) => (
              <span
                key={c.key}
                className="rounded border border-white/5 bg-zinc-950 px-2 py-1 font-mono text-[10px] text-zinc-400"
              >
                <strong className="text-zinc-200">{c.value}</strong> {c.label}
              </span>
            ))}
          </div>
        )}

        <div className="mt-5 rounded-lg border border-white/5 bg-zinc-950/60 p-3">
          <div className="flex items-baseline justify-between">
            <div>
              <span className="block font-mono text-[9px] uppercase text-zinc-500">
                Daily Rental
              </span>
              <span className="font-mono text-base font-bold text-white">
                {money.format(daily)}
                <span className="text-[10px] font-normal text-zinc-500">/day</span>
              </span>
            </div>
            <div className="border-l border-white/10 pl-3 text-right">
              <span className="block font-mono text-[9px] uppercase text-amber-400/80">
                Weekly Contract
              </span>
              <span className="font-mono text-sm font-semibold text-amber-400">
                {money.format(weekly)}
                <span className="text-[10px] font-normal text-amber-400/60">/wk</span>
              </span>
            </div>
          </div>
        </div>

        <div className="mt-auto pt-5" onClick={(e) => e.stopPropagation()}>
          <HireModal
            machine={{ id: machine.id, name: machine.name }}
            defaultHireType={defaultHireType}
            regionKey={regionKey}
          />
        </div>
      </div>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Empty State                                                        */
/* ------------------------------------------------------------------ */

function EmptyState({
  query,
  regionShort,
  hasActiveFilters,
  onClear,
  onChangeRegion,
}: {
  query: string;
  regionShort: string;
  hasActiveFilters: boolean;
  onClear: () => void;
  onChangeRegion: () => void;
}) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-white/10 bg-zinc-900/30 px-6 py-16 text-center">
      <Search className="h-8 w-8 text-zinc-600" aria-hidden />
      <h3 className="mt-4 max-w-md font-mono text-base font-bold text-white">
        {query
          ? `No plant matching “${query}” available in ${regionShort}`
          : `No plant matches these filters in ${regionShort}`}
      </h3>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClear}
            className="h-11 bg-amber-400 px-6 font-mono text-xs font-bold uppercase tracking-widest text-zinc-950 transition-colors hover:bg-amber-300 cursor-pointer"
          >
            Clear all filters
          </button>
        )}
        <button
          type="button"
          onClick={onChangeRegion}
          className={
            hasActiveFilters
              ? "h-11 border border-white/15 px-6 font-mono text-xs uppercase tracking-widest text-zinc-300 transition-colors hover:border-white/40 hover:text-white cursor-pointer"
              : "h-11 bg-amber-400 px-6 font-mono text-xs font-bold uppercase tracking-widest text-zinc-950 transition-colors hover:bg-amber-300 cursor-pointer"
          }
        >
          Change region
        </button>
      </div>

      <a
        href={DISPATCH_HREF}
        className="mt-6 inline-flex items-center gap-2 font-mono text-xs text-zinc-400 transition-colors hover:text-amber-400"
      >
        <Phone className="h-3.5 w-3.5" aria-hidden />
        Can’t find what you need? Call Direct Dispatch at {DISPATCH_PHONE}
      </a>
    </div>
  );
}