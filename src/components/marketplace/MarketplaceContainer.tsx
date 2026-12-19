// src/components/marketplace/MarketplaceContainer.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import MachineDetailModal from "@/components/marketplace/MachineDetailModal";
import ProjectPackageModal from "@/components/marketplace/ProjectPackageModal";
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
  SlidersHorizontal,
  X,
  Zap,
} from "lucide-react";

import HireModal from "@/components/HireModal";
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

/* ------------------------------------------------------------------ */
/* Constants                                                           */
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
/* Pure helpers                                                        */
/* ------------------------------------------------------------------ */

/** Lowercase, hyphens/underscores/slashes to spaces: "13-Ton" matches "13 ton". */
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
  if (set.has("dry") && set.has("wet")) set.delete("wet"); // mutually exclusive
  return set;
}

function inRegion(m: MachineryWithCategory, region: RegionKey) {
  const r = m.regions ?? [];
  return r.length === 0 || r.includes(region);
}

function isFastMobilization(m: MachineryWithCategory) {
  return typeof m.mobilization_hours === "number" && m.mobilization_hours <= 24;
}

const STAGE_V = /\bstage[\s-]*(v|5)\b/i;
function isStageV(m: MachineryWithCategory) {
  return Object.entries(m.specs ?? {}).some(([k, v]) => {
    if (typeof v === "string" && STAGE_V.test(v)) return true;
    if (/emission/i.test(k) && /^\s*(v|5)\s*$/i.test(String(v))) return true;
    return v === true && /^stage[_\s-]*(v|5)$/i.test(k);
  });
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

/** Writes filters to the URL without a navigation or server round trip. */
function writeParams(mutate: (p: URLSearchParams) => void) {
  const params = new URLSearchParams(window.location.search);
  mutate(params);
  const qs = params.toString();
  // Always keep #fleet so a copied link opens at the marketplace
  window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}#fleet`);
}

/* ------------------------------------------------------------------ */
/* Container                                                           */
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
  const onlyStageV = filters.has("stage-v");
  const hireChoice: HireType | undefined = filters.has("wet")
    ? "wet"
    : filters.has("dry")
      ? "dry"
      : undefined;

  const [regionOpen, setRegionOpen] = useState(false);
  const [inspectingMachine, setInspectingMachine] = useState<MachineryWithCategory | null>(null);
  const [copied, setCopied] = useState(false);
  const carouselRef = useRef<HTMLDivElement>(null);

  /* ---- Debounced search: input <-> URL ---- */
  const [queryInput, setQueryInput] = useState(urlQuery);
  const lastWritten = useRef(urlQuery);

  // URL -> input (back/forward, "clear all", shared links)
  useEffect(() => {
    if (urlQuery !== lastWritten.current) {
      lastWritten.current = urlQuery;
      setQueryInput(urlQuery);
    }
  }, [urlQuery]);

  // input -> URL (280ms debounce)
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

  /* ---- Filtering ---- */
  const indexed = useMemo(
    () => machinery.map((m) => ({ m, text: searchText(m) })),
    [machinery]
  );

  // Everything except the category: also drives the category counts
  const baseFiltered = useMemo(() => {
    const tokens = norm(urlQuery).split(" ").filter(Boolean);
    return indexed
      .filter(({ m, text }) => {
        if (!inRegion(m, region.key)) return false;
        if (only24h && !isFastMobilization(m)) return false;
        if (onlyStageV && !isStageV(m)) return false;
        return tokens.every((t) => text.includes(t));
      })
      .map((x) => x.m);
  }, [indexed, region.key, only24h, onlyStageV, urlQuery]);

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

  /* ---- Actions ---- */
  const setCategory = (slug: string | null) =>
    writeParams((p) => (slug ? p.set("category", slug) : p.delete("category")));

  function toggleFilter(key: FilterKey) {
    writeParams((p) => {
      const next = parseFilters(p.get("filter"));
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
        if (key === "dry") next.delete("wet");
        if (key === "wet") next.delete("dry");
      }
      if (next.size) p.set("filter", Array.from(next).join(","));
      else p.delete("filter");
    });
  }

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
      /* clipboard blocked: nothing useful to do */
    }
  }

  const railBtn = (active: boolean, empty: boolean) =>
    `group flex shrink-0 items-center gap-3 rounded-lg border px-5 py-3 font-mono text-xs uppercase tracking-wider transition-all ${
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
    <div className="space-y-8">
      {/* 1. Region + search command bar */}
      <div className="flex flex-col items-stretch justify-between gap-4 rounded-xl border border-white/10 bg-zinc-900/80 p-4 shadow-2xl backdrop-blur-md sm:p-5 md:flex-row md:items-center">
        <button
          type="button"
          onClick={() => setRegionOpen(true)}
          aria-haspopup="dialog"
          className="group flex items-center gap-3 border-b border-white/10 pb-3 text-left md:border-b-0 md:border-r md:pb-0 md:pr-6"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-400/20 bg-amber-400/10 text-amber-400">
            <MapPin className="h-5 w-5" aria-hidden />
          </span>
          <span>
            <span className="block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
              Delivery region:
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
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-zinc-500 transition-colors hover:text-white"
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

        <div className="flex items-center gap-3">
          <ProjectPackageModal
            availableMachinery={machinery}
            currentRegionKey={region.key}
            currentRegionLabel={region.label}
          />
        </div>
      </div>

      {/* 2. Category rails */}
      <div className="space-y-3">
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
              className="flex items-center gap-1.5 font-mono text-xs text-zinc-400 transition-colors hover:text-white"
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

      {/* 3. Quick filter chips */}
      {/* <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <span className="mr-2 flex items-center gap-1 text-[11px] uppercase text-zinc-500">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden /> Filters:
          </span>
          {FILTER_DEFS.map((f) => {
            const on = filters.has(f.key);
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={on}
                title={f.hint}
                onClick={() => toggleFilter(f.key)}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-2 transition-colors ${
                  on
                    ? "border-amber-400 bg-amber-400/15 text-amber-300"
                    : "border-white/10 bg-zinc-900 text-zinc-400 hover:border-white/30 hover:text-white"
                }`}
              >
                {on ? (
                  <Check className="h-3 w-3 text-amber-400" aria-hidden />
                ) : f.key === "24h" ? (
                  <Zap className="h-3 w-3" aria-hidden />
                ) : null}
                {f.label}
              </button>
            );
          })}
        </div>
        {hireChoice && (
          <p className="font-mono text-[11px] text-amber-400/80">
            Request forms will open with {hireChoice === "wet" ? "Wet" : "Dry"} Hire
            selected.
          </p>
        )}
      </div> */}

      {/* 4. Results (Single-row scrollable carousel) */}
      {visible.length === 0 ? (
        <EmptyState
          query={urlQuery}
          regionShort={region.short}
          hasActiveFilters={hasActiveFilters}
          onClear={clearAll}
          onChangeRegion={() => setRegionOpen(true)}
        />
      ) : (
        <div className="relative space-y-4">
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => scrollCarousel("left")}
              aria-label="Previous machinery"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-zinc-900 text-zinc-300 transition-colors hover:border-amber-400 hover:text-white"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => scrollCarousel("right")}
              aria-label="Next machinery"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-zinc-900 text-zinc-300 transition-colors hover:border-amber-400 hover:text-white"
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
          {/* Machine Full Inspection Modal */}
          <MachineDetailModal
            machine={inspectingMachine}
            onClose={() => setInspectingMachine(null)}
            regionLabel={region.label}
            regionKey={region.key}
          />
        </div>
      )}

      {/* Region switcher */}
      <Dialog open={regionOpen} onOpenChange={setRegionOpen}>
        <DialogContent className="w-[calc(100%-1.5rem)] rounded-xl border-white/10 bg-zinc-950 p-5 text-zinc-100 sm:max-w-md sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="font-mono text-lg uppercase tracking-wider text-white">
              Delivery region
            </DialogTitle>
            <DialogDescription className="text-zinc-400">
              Choose where the plant is going. The catalogue and your request form
              follow this choice.
            </DialogDescription>
          </DialogHeader>
          <div role="radiogroup" aria-label="Delivery region" className="mt-2 space-y-2">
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
                  className={`flex w-full items-center gap-3 rounded-lg border p-4 text-left transition-colors ${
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
                    <span className="block font-mono text-sm font-bold text-white">{r.label}</span>
                    <span className="block font-mono text-xs text-zinc-500">
                      {n} {n === 1 ? "unit" : "units"}
                    </span>
                  </span>
                  {active && <Check className="h-4 w-4 text-amber-400" aria-hidden />}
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
/* Card                                                                */
/* ------------------------------------------------------------------ */

function MarketplaceCard({
  machine,
  regionKey,
  defaultHireType,
  onInspect, // <-- ADD THIS PROP
}: {
  machine: MachineryWithCategory;
  regionKey: RegionKey;
  defaultHireType?: HireType;
  onInspect: () => void; // <-- ADD THIS
}) {
  const chips = toSpecChips(machine.specs);
  const daily = Number(machine.base_daily_rate);
  const weekly = Number(machine.base_weekly_rate);

  return (
    <article 
      onClick={onInspect}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-white/10 bg-zinc-900/60 transition-all duration-300 hover:border-amber-400/50 hover:bg-zinc-900 hover:shadow-2xl hover:shadow-black cursor-pointer"
    >
      {/* 4:3 photo */}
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
        <div className="absolute right-2.5 top-2.5 rounded bg-zinc-950/80 px-2 py-0.5 font-mono text-[10px] uppercase text-zinc-300 backdrop-blur">
          {machine.category?.name ?? "Plant"}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 font-mono text-base font-bold text-white transition-colors group-hover:text-amber-300">
          {machine.name}
        </h3>

        {/* View Details Hint */}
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

        {/* Prevent card click bubbling when clicking the button directly */}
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
/* Empty state                                                         */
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
            className="h-11 bg-amber-400 px-6 font-mono text-xs font-bold uppercase tracking-widest text-zinc-950 transition-colors hover:bg-amber-300"
          >
            Clear all filters
          </button>
        )}
        <button
          type="button"
          onClick={onChangeRegion}
          className={
            hasActiveFilters
              ? "h-11 border border-white/15 px-6 font-mono text-xs uppercase tracking-widest text-zinc-300 transition-colors hover:border-white/40 hover:text-white"
              : "h-11 bg-amber-400 px-6 font-mono text-xs font-bold uppercase tracking-widest text-zinc-950 transition-colors hover:bg-amber-300"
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