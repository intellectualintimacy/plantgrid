"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Check, ChevronDown, ChevronLeft, ChevronRight, HardHat, Link2,
  MapPin, Phone, Search, X, Zap, Radio, ArrowRight, MessageSquare,
  SlidersHorizontal,
} from "lucide-react";

import HireModal from "@/components/HireModal";
import MachineDetailModal from "@/components/marketplace/MachineDetailModal";
import ProjectPackageModal from "@/components/marketplace/ProjectPackageModal";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DEFAULT_REGION, REGIONS, getRegion, type RegionKey } from "@/lib/regions";
import type {
  Category,
  HireType,
  MachineryWithCategory,
  MachinerySpecs,
} from "@/types/database";

const money = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  maximumFractionDigits: 0,
});

const DISPATCH_PHONE = "+27 69 834 3972";
const DISPATCH_HREF = "tel:+27698343972";

type FilterKey = "24h" | "dry" | "wet" | "stage-v";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "24h", label: "24-hour mobilisation" },
  { key: "dry", label: "Dry hire" },
  { key: "wet", label: "Wet hire" },
  { key: "stage-v", label: "Stage V emissions" },
];

const SPEC_PRIORITY = [
  "dig_depth",
  "max_dig_depth",
  "lift_capacity",
  "max_lift_height",
  "payload",
  "operating_weight",
  "weight",
  "engine_power",
  "bucket_capacity",
  "width",
];

const norm = (value: string) =>
  value.toLowerCase().replace(/[-_/]+/g, " ").replace(/\s+/g, " ").trim();

function publicSpecs(machine: MachineryWithCategory): Record<string, unknown> {
  const specs = (machine.specs ?? {}) as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(specs).filter(([key, value]) =>
      key !== "listing_details" &&
      value !== null &&
      value !== undefined &&
      value !== "" &&
      value !== false &&
      typeof value !== "object"
    )
  );
}

function searchableText(machine: MachineryWithCategory) {
  const specs = publicSpecs(machine);
  const values = Object.entries(specs).flatMap(([key, value]) => [
    key,
    String(value),
  ]);
  return norm([
    machine.name,
    machine.category?.name ?? "",
    machine.description ?? "",
    ...values,
  ].join(" "));
}

function parseFilters(raw: string | null): Set<FilterKey> {
  const valid = new Set<FilterKey>();
  for (const part of (raw ?? "").split(",")) {
    if (FILTERS.some((filter) => filter.key === part.trim())) {
      valid.add(part.trim() as FilterKey);
    }
  }

  // Dry and wet are mutually exclusive.
  if (valid.has("dry") && valid.has("wet")) valid.delete("wet");
  return valid;
}

function machineHireTypes(machine: MachineryWithCategory): HireType[] | null {
  const value = (machine.specs as Record<string, unknown> | null)?.hire_types;
  if (!Array.isArray(value)) return null;

  const supported = value.filter(
    (item): item is HireType => item === "dry" || item === "wet"
  );

  return supported.length ? supported : [];
}

function supportsHireType(
  machine: MachineryWithCategory,
  hireType: HireType
): boolean {
  const supported = machineHireTypes(machine);

  // Older listings may not have hire_types recorded. Do not exclude them
  // from the catalogue, but do not claim a capability that is not recorded.
  return supported === null || supported.includes(hireType);
}

function supportsStageV(machine: MachineryWithCategory): boolean {
  const stage = (machine.specs as Record<string, unknown> | null)?.emission_stage;
  return typeof stage === "string" && norm(stage) === "stage v";
}

function inRegion(machine: MachineryWithCategory, region: RegionKey) {
  const regions = machine.regions ?? [];
  return regions.length === 0 || regions.includes(region);
}

function isFastMobilization(machine: MachineryWithCategory) {
  return (
    typeof machine.mobilization_hours === "number" &&
    Number.isFinite(machine.mobilization_hours) &&
    machine.mobilization_hours <= 24
  );
}

function toSpecChips(specs: MachinerySpecs | null, max = 3) {
  const entries = Object.entries((specs ?? {}) as Record<string, unknown>)
    .filter(([key, value]) =>
      key !== "listing_details" &&
      value !== null &&
      value !== undefined &&
      value !== "" &&
      value !== false &&
      typeof value !== "object"
    )
    .sort(([a], [b]) => {
      const ai = SPEC_PRIORITY.indexOf(a);
      const bi = SPEC_PRIORITY.indexOf(b);
      return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    });

  return entries.slice(0, max).map(([key, value]) => ({
    key,
    label: key.replace(/[_-]+/g, " "),
    value: value === true ? "Yes" : String(value),
  }));
}

function writeParams(mutate: (params: URLSearchParams) => void) {
  const params = new URLSearchParams(window.location.search);
  mutate(params);
  const query = params.toString();
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${query ? `?${query}` : ""}#fleet`
  );
}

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

  const hireChoice: HireType | undefined = filters.has("wet")
    ? "wet"
    : filters.has("dry")
      ? "dry"
      : undefined;

  const [regionOpen, setRegionOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [queryInput, setQueryInput] = useState(urlQuery);
  const [inspectingMachine, setInspectingMachine] =
    useState<MachineryWithCategory | null>(null);

  const carouselRef = useRef<HTMLDivElement>(null);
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

    const timeout = window.setTimeout(() => {
      lastWritten.current = value;
      writeParams((params) => {
        if (value) params.set("query", value);
        else params.delete("query");
      });
    }, 280);

    return () => window.clearTimeout(timeout);
  }, [queryInput]);

  const indexed = useMemo(
    () => machinery.map((machine) => ({
      machine,
      text: searchableText(machine),
    })),
    [machinery]
  );

  const baseFiltered = useMemo(() => {
    const tokens = norm(urlQuery).split(" ").filter(Boolean);

    return indexed
      .filter(({ machine, text }) => {
        if (!machine.is_active) return false;
        if (!inRegion(machine, region.key)) return false;
        if (filters.has("24h") && !isFastMobilization(machine)) return false;
        if (filters.has("dry") && !supportsHireType(machine, "dry")) return false;
        if (filters.has("wet") && !supportsHireType(machine, "wet")) return false;
        if (filters.has("stage-v") && !supportsStageV(machine)) return false;

        return tokens.every((token) => text.includes(token));
      })
      .map(({ machine }) => machine);
  }, [indexed, region.key, urlQuery, filters]);

  const parentCategories = useMemo(
    () => categories.filter((category) => !category.parent_category_id),
    [categories]
  );

  const childrenByParent = useMemo(() => {
    const map = new Map<string, Category[]>();

    for (const category of categories) {
      if (!category.parent_category_id) continue;
      const existing = map.get(category.parent_category_id) ?? [];
      existing.push(category);
      map.set(category.parent_category_id, existing);
    }

    return map;
  }, [categories]);

  const activeCategory = categories.find(
    (category) => category.slug === urlCategory
  ) ?? null;

  const activeParent = activeCategory?.parent_category_id
    ? categories.find((category) => category.id === activeCategory.parent_category_id) ?? null
    : activeCategory;

  const activeChildren = activeParent
    ? childrenByParent.get(activeParent.id) ?? []
    : [];

  const visible = useMemo(() => {
    if (!activeCategory) return baseFiltered;

    // Selecting a parent shows every child equipment type beneath it.
    if (!activeCategory.parent_category_id) {
      const childIds = new Set(
        (childrenByParent.get(activeCategory.id) ?? []).map((child) => child.id)
      );

      return baseFiltered.filter(
        (machine) =>
          machine.category_id === activeCategory.id ||
          (machine.category_id !== null && childIds.has(machine.category_id))
      );
    }

    return baseFiltered.filter(
      (machine) => machine.category_id === activeCategory.id
    );
  }, [activeCategory, baseFiltered, childrenByParent]);

  const counts = useMemo(() => {
    const result = new Map<string, number>();

    for (const machine of baseFiltered) {
      if (!machine.category_id) continue;

      result.set(
        machine.category_id,
        (result.get(machine.category_id) ?? 0) + 1
      );

      const child = categories.find((category) => category.id === machine.category_id);
      if (child?.parent_category_id) {
        result.set(
          child.parent_category_id,
          (result.get(child.parent_category_id) ?? 0) + 1
        );
      }
    }

    return result;
  }, [baseFiltered, categories]);

  const regionMachinery = useMemo(
    () => machinery.filter(
      (machine) => machine.is_active && inRegion(machine, region.key)
    ),
    [machinery, region.key]
  );

  const regionCount = regionMachinery.length;
  const hasActiveFilters = Boolean(urlQuery || activeCategory || filters.size);

  function setCategory(slug: string | null) {
    writeParams((params) => {
      if (slug) params.set("category", slug);
      else params.delete("category");
    });
  }

  function toggleFilter(key: FilterKey) {
    const next = new Set(filters);

    if (next.has(key)) next.delete(key);
    else next.add(key);

    if (key === "dry" && next.has("dry")) next.delete("wet");
    if (key === "wet" && next.has("wet")) next.delete("dry");

    writeParams((params) => {
      if (next.size) params.set("filter", [...next].join(","));
      else params.delete("filter");
    });
  }

  function clearSearch() {
    lastWritten.current = "";
    setQueryInput("");
    writeParams((params) => params.delete("query"));
  }

  function clearAll() {
    lastWritten.current = "";
    setQueryInput("");
    writeParams((params) => {
      params.delete("category");
      params.delete("query");
      params.delete("filter");
    });
  }

  function selectRegion(key: RegionKey) {
    writeParams((params) => {
      if (key === DEFAULT_REGION) params.delete("region");
      else params.set("region", key);
    });
    setRegionOpen(false);
  }

  function scrollCarousel(direction: "left" | "right") {
    carouselRef.current?.scrollBy({
      left: direction === "left" ? -360 : 360,
      behavior: "smooth",
    });
  }

  async function shareView() {
    const url = window.location.href;

    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title: "PlantGrid fleet", url });
        return;
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  const railButton = (active: boolean, empty: boolean) =>
    `group flex shrink-0 items-center gap-3 rounded-lg border px-5 py-3 font-mono text-xs uppercase tracking-wider transition-all ${
      active
        ? "border-amber-400 bg-amber-400 font-bold text-zinc-950"
        : empty
          ? "border-white/5 bg-zinc-900/30 text-zinc-600"
          : "border-white/10 bg-zinc-900/50 text-zinc-300 hover:border-white/30 hover:bg-zinc-900"
    }`;

  const countClass = (active: boolean) =>
    `rounded px-1.5 py-0.5 text-[10px] ${
      active ? "bg-black font-bold text-amber-400" : "bg-zinc-800 text-zinc-400"
    }`;

  return (
    <div className="space-y-6">
      {/* Region and search */}
      <div className="flex flex-col items-stretch justify-between gap-4 rounded-xl border border-white/10 bg-zinc-900/80 p-4 shadow-2xl backdrop-blur-md sm:p-5 md:flex-row md:items-center">
        <button
          type="button"
          onClick={() => setRegionOpen(true)}
          aria-haspopup="dialog"
          className="group flex cursor-pointer items-center gap-3 border-b border-white/10 pb-3 text-left md:border-b-0 md:border-r md:pb-0 md:pr-6"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-400/20 bg-amber-400/10 text-amber-400">
            <MapPin className="h-5 w-5" />
          </span>
          <span>
            <span className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
              Delivery region:
              <span className="font-bold text-zinc-500">
                {region.isActive ? "Live" : "Expanding soon"}
              </span>
            </span>
            <span className="flex flex-wrap items-center gap-x-1.5">
              <span className="font-mono text-sm font-bold text-white">{region.label}</span>
              <span className="flex items-center font-mono text-xs text-amber-400">
                Change <ChevronDown className="ml-0.5 h-3 w-3" />
              </span>
            </span>
          </span>
        </button>

        <div className="relative max-w-xl flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            inputMode="search"
            autoComplete="off"
            aria-label="Search equipment"
            placeholder="Search equipment, make, model or specification..."
            value={queryInput}
            onChange={(event) => setQueryInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") clearSearch();
            }}
            className="w-full rounded-lg border border-white/10 bg-zinc-950 py-3 pl-10 pr-10 font-mono text-base text-zinc-200 placeholder:text-zinc-600 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400 sm:py-2.5 sm:text-sm"
          />
          {queryInput && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-zinc-500 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="hidden items-center gap-2 font-mono text-xs text-zinc-400 lg:flex">
          {regionCount} {regionCount === 1 ? "unit" : "units"} in {region.short}
        </div>
      </div>

      {/* Actual working filters */}
      {region.isActive && (
        <section className="space-y-3">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-zinc-500">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Refine equipment
          </div>

          <div className="flex flex-wrap gap-2">
            {FILTERS.map((filter) => {
              const active = filters.has(filter.key);

              return (
                <button
                  key={filter.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleFilter(filter.key)}
                  className={`rounded-lg border px-3 py-2 font-mono text-[10px] uppercase tracking-wider transition-colors ${
                    active
                      ? "border-amber-400 bg-amber-400/10 text-amber-300"
                      : "border-white/10 bg-zinc-900/50 text-zinc-400 hover:border-white/25 hover:text-white"
                  }`}
                >
                  {active && <Check className="mr-1 inline h-3 w-3" />}
                  {filter.label}
                </button>
              );
            })}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAll}
                className="px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-zinc-500 underline hover:text-white"
              >
                Clear filters
              </button>
            )}
          </div>
        </section>
      )}

      {/* Multi-machine project enquiry */}
      {region.isActive && (
        <div className="flex flex-col items-stretch justify-between gap-4 rounded-xl border border-amber-400/30 bg-amber-400/5 p-4 backdrop-blur-md sm:flex-row sm:items-center sm:p-5">
          <div className="space-y-1">
            <span className="rounded bg-amber-400 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-zinc-950">
              Bulk sourcing
            </span>
            <h3 className="font-mono text-base font-bold uppercase text-white">
              Need multiple machines?
            </h3>
            <p className="font-mono text-xs text-zinc-400">
              Submit a project equipment package for coordinated sourcing.
            </p>
          </div>

          <div className="shrink-0">
            <ProjectPackageModal
              availableMachinery={regionMachinery}
              currentRegionKey={region.key}
              currentRegionLabel={region.label}
            />
          </div>
        </div>
      )}

      {/* Region launch gate */}
      {!region.isActive ? (
        <div className="space-y-6 rounded-2xl border border-white/10 bg-zinc-900/40 p-8 text-center sm:p-12">
          <Radio className="mx-auto h-10 w-10 text-amber-400" />
          <div className="mx-auto max-w-xl space-y-2">
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-amber-400">
              Controlled regional rollout
            </span>
            <h2 className="font-mono text-2xl font-bold uppercase text-white sm:text-3xl">
              Operations in {region.label} activating soon
            </h2>
            <p className="pt-1 text-sm leading-relaxed text-zinc-400">
              PlantGrid is currently focused on the Durban, Pinetown and
              Pietermaritzburg infrastructure corridors. Contact the dispatch
              desk to discuss requirements outside the active network.
            </p>
          </div>

          <div className="flex flex-col items-center justify-center gap-4 pt-2 sm:flex-row">
            <button
              type="button"
              onClick={() => selectRegion("kwazulu-natal")}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-amber-400 px-6 font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 hover:bg-amber-300 sm:w-auto"
            >
              Switch to active KZN network <ArrowRight className="h-4 w-4" />
            </button>

            <a
              href={`https://wa.me/27698343972?text=${encodeURIComponent(
                `Hi PlantGrid Operations, I have a civil requirement in ${region.label}. Can you assist with inter-provincial sourcing?`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-12 w-full items-center justify-center gap-2 rounded-lg border border-white/15 px-6 font-mono text-xs text-white hover:border-white/30 sm:w-auto"
            >
              <MessageSquare className="h-4 w-4 text-emerald-400" />
              Contact dispatch
            </a>
          </div>
        </div>
      ) : (
        <>
          {/* Parent category rail */}
          <section className="space-y-3 pt-2">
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
                  className="flex items-center gap-1.5 font-mono text-xs text-zinc-400 hover:text-white"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-amber-400" />
                  ) : (
                    <Link2 className="h-3.5 w-3.5" />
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
                className={railButton(!activeCategory, false)}
              >
                All machinery
                <span className={countClass(!activeCategory)}>{baseFiltered.length}</span>
              </button>

              {parentCategories.map((category) => {
                const active = activeParent?.id === category.id;
                const count = counts.get(category.id) ?? 0;

                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setCategory(category.slug)}
                    aria-pressed={active}
                    className={railButton(active, count === 0)}
                  >
                    {category.name}
                    <span className={countClass(active)}>{count}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Child equipment-type rail */}
          {activeParent && activeChildren.length > 0 && (
            <section className="space-y-2">
              <p className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                {activeParent.name} equipment types
              </p>

              <div className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none]">
                <button
                  type="button"
                  onClick={() => setCategory(activeParent.slug)}
                  aria-pressed={activeCategory?.id === activeParent.id}
                  className={`shrink-0 rounded-md border px-3 py-2 font-mono text-[10px] uppercase ${
                    activeCategory?.id === activeParent.id
                      ? "border-amber-400 text-amber-300"
                      : "border-white/10 text-zinc-400 hover:text-white"
                  }`}
                >
                  All {activeParent.name}
                </button>

                {activeChildren.map((child) => {
                  const active = activeCategory?.id === child.id;

                  return (
                    <button
                      key={child.id}
                      type="button"
                      onClick={() => setCategory(child.slug)}
                      aria-pressed={active}
                      className={`shrink-0 rounded-md border px-3 py-2 font-mono text-[10px] uppercase ${
                        active
                          ? "border-amber-400 bg-amber-400/10 text-amber-300"
                          : "border-white/10 text-zinc-400 hover:text-white"
                      }`}
                    >
                      {child.name}
                      <span className="ml-2 text-zinc-600">
                        {counts.get(child.id) ?? 0}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Machinery results */}
          {visible.length === 0 ? (
            <EmptyState
              query={urlQuery}
              regionShort={region.short}
              hasActiveFilters={hasActiveFilters}
              onClear={clearAll}
              onChangeRegion={() => setRegionOpen(true)}
            />
          ) : (
            <section className="relative space-y-4 pt-2">
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => scrollCarousel("left")}
                  aria-label="Previous machinery"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-zinc-900 text-zinc-300 hover:border-amber-400 hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCarousel("right")}
                  aria-label="Next machinery"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-zinc-900 text-zinc-300 hover:border-amber-400 hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div
                ref={carouselRef}
                className="flex snap-x snap-mandatory gap-6 overflow-x-auto pb-4 pt-1 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {visible.map((machine) => (
                  <div
                    key={machine.id}
                    className="flex w-[280px] shrink-0 snap-start flex-col sm:w-[320px] md:w-[340px]"
                  >
                    <MarketplaceCard
                      machine={machine}
                      regionKey={region.key}
                      defaultHireType={hireChoice}
                      onInspect={() => setInspectingMachine(machine)}
                    />
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Footer */}
      <footer className="mt-20 border-t border-white/[0.08] pb-6 pt-10 font-mono text-xs text-zinc-500">
        <div className="flex flex-col items-start justify-between gap-6 border-b border-white/5 pb-8 md:flex-row md:items-center">
          <div className="space-y-1.5">
            <Link href="/" className="flex items-center gap-3">
              <div className="rounded-lg border border-white/20 bg-white/95 px-3 py-1.5">
                <Image
                  src="/PlantGrid_Logo.png"
                  alt="PlantGrid South Africa"
                  width={160}
                  height={40}
                  priority
                  className="h-8 w-auto object-contain sm:h-9"
                />
              </div>
            </Link>
            <span className="text-[10px] text-zinc-400">
              Controlled launch: {region.label}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-zinc-400">
            <div>
              <span className="block text-[10px] uppercase text-zinc-600">
                Direct sourcing desk
              </span>
              <a href={DISPATCH_HREF} className="font-bold text-white hover:text-amber-400">
                {DISPATCH_PHONE}
              </a>
            </div>
            <div>
              <span className="block text-[10px] uppercase text-zinc-600">
                WhatsApp dispatch
              </span>
              <a
                href="https://wa.me/27698343972"
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-400 hover:underline"
              >
                Chat with desk ↗
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 pt-6 text-[11px] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} PLANTGRID (PTY) LTD. ALL RIGHTS RESERVED.</p>
          <div className="flex flex-wrap items-center gap-4 text-zinc-400">
            <Link href="/terms" className="hover:text-white hover:underline">Terms of Hire</Link>
            <span>·</span>
            <Link href="/privacy" className="hover:text-white hover:underline">Privacy Policy</Link>
          </div>
        </div>
      </footer>

      <MachineDetailModal
        machine={inspectingMachine}
        onClose={() => setInspectingMachine(null)}
        regionLabel={region.label}
        regionKey={region.key}
      />

      <Dialog open={regionOpen} onOpenChange={setRegionOpen}>
        <DialogContent className="w-[calc(100%-1.5rem)] rounded-xl border-white/10 bg-zinc-950 p-5 text-zinc-100 sm:max-w-md sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="font-mono text-lg uppercase tracking-wider text-white">
              Delivery region
            </DialogTitle>
            <DialogDescription className="text-zinc-400">
              Select the region where your project is located.
            </DialogDescription>
          </DialogHeader>

          <div role="radiogroup" aria-label="Delivery region" className="mt-3 space-y-2.5">
            {REGIONS.map((item) => {
              const active = item.key === region.key;
              const count = machinery.filter(
                (machine) => machine.is_active && inRegion(machine, item.key)
              ).length;

              return (
                <button
                  key={item.key}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => selectRegion(item.key)}
                  className={`flex w-full items-center gap-3 rounded-lg border p-4 text-left ${
                    active
                      ? "border-amber-400 bg-amber-400/10"
                      : "border-white/10 bg-zinc-900 hover:border-white/30"
                  }`}
                >
                  <MapPin className={`h-5 w-5 shrink-0 ${active ? "text-amber-400" : "text-zinc-500"}`} />
                  <span className="flex-1">
                    <span className="flex items-center justify-between">
                      <span className="font-mono text-sm font-bold text-white">{item.label}</span>
                      <span className="font-mono text-[9px] uppercase text-zinc-500">
                        {item.statusLabel}
                      </span>
                    </span>
                    <span className="mt-0.5 block font-mono text-xs text-zinc-500">
                      {item.hub} · {count} active units
                    </span>
                  </span>
                  {active && <Check className="h-4 w-4 text-amber-400" />}
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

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
  const chips = toSpecChips(machine.specs, 3);
  const daily = Number(machine.base_daily_rate);
  const weekly = Number(machine.base_weekly_rate);
  const validDaily = Number.isFinite(daily) && daily >= 0;
  const validWeekly = Number.isFinite(weekly) && weekly >= 0;

  return (
    <article
      className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border border-white/10 bg-zinc-900/60 transition-all hover:border-amber-400/50 hover:bg-zinc-900 hover:shadow-2xl"
      onClick={onInspect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onInspect();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`View ${machine.name} details`}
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
          <div className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded border border-amber-400/20 bg-zinc-950/90 px-2 py-1 font-mono text-[10px] font-bold text-amber-400">
            <Zap className="h-3 w-3 fill-amber-400" />
            24H MOBILIZATION
          </div>
        )}

        {machine.category?.name && (
          <div className="absolute right-2.5 top-2.5 rounded border border-white/10 bg-zinc-950/80 px-2 py-0.5 font-mono text-[10px] uppercase text-zinc-300">
            {machine.category.name}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 font-mono text-base font-bold text-white transition-colors group-hover:text-amber-300">
          {machine.name}
        </h3>

        <p className="mt-1 font-mono text-[11px] text-zinc-400">
          View equipment specifications and dimensions →
        </p>

        {chips.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {chips.map((chip) => (
              <span
                key={chip.key}
                className="rounded border border-white/5 bg-zinc-950 px-2 py-1 font-mono text-[10px] text-zinc-400"
              >
                <strong className="text-zinc-200">{chip.value}</strong> {chip.label}
              </span>
            ))}
          </div>
        )}

        <div className="mt-5 rounded-lg border border-white/5 bg-zinc-950/60 p-3">
          <div className="flex items-baseline justify-between">
            <div>
              <span className="block font-mono text-[9px] uppercase text-zinc-500">
                Daily rental
              </span>
              <span className="font-mono text-base font-bold text-white">
                {validDaily ? money.format(daily) : "Rate on request"}
                {validDaily && <span className="text-[10px] font-normal text-zinc-500">/day</span>}
              </span>
            </div>
            <div className="border-l border-white/10 pl-3 text-right">
              <span className="block font-mono text-[9px] uppercase text-amber-400/80">
                Weekly contract
              </span>
              <span className="font-mono text-sm font-semibold text-amber-400">
                {validWeekly ? money.format(weekly) : "Rate on request"}
                {validWeekly && <span className="text-[10px] font-normal text-amber-400/60">/wk</span>}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-auto pt-5" onClick={(event) => event.stopPropagation()}>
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
      <Search className="h-8 w-8 text-zinc-600" />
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
            className="h-11 bg-amber-400 px-6 font-mono text-xs font-bold uppercase tracking-widest text-zinc-950 hover:bg-amber-300"
          >
            Clear all filters
          </button>
        )}
        <button
          type="button"
          onClick={onChangeRegion}
          className="h-11 border border-white/15 px-6 font-mono text-xs uppercase tracking-widest text-zinc-300 hover:border-white/40 hover:text-white"
        >
          Change region
        </button>
      </div>

      <a
        href={DISPATCH_HREF}
        className="mt-6 inline-flex items-center gap-2 font-mono text-xs text-zinc-400 hover:text-amber-400"
      >
        <Phone className="h-3.5 w-3.5" />
        Can't find what you need? Call {DISPATCH_PHONE}
      </a>
    </div>
  );
}