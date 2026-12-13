// src/app/page.tsx
import { Suspense } from "react";
import type { Metadata } from "next";
import { AlertTriangle, ArrowDown, ChevronRight } from "lucide-react";
import { connection } from "next/server";

import { createClient } from "@/lib/supabase/server";
import {
  PUBLIC_MACHINERY_SELECT,
  toCategory,
  toPublicMachinery,
} from "@/types/database";

import Navbar from "@/components/Navbar";
import MarketplaceContainer from "@/components/marketplace/MarketplaceContainer";

export const metadata: Metadata = {
  title: "PLANTGRID | Heavy Equipment On-Demand Marketplace",
  description:
    "South Africa's premier plant hire marketplace. Excavators, dumpers, and lifting gear mobilized to site across Gauteng, Western Cape, and KZN.",
};

/* ------------------------------------------------------------------ */
/* Page shell: fully static, so it renders instantly                  */
/* ------------------------------------------------------------------ */

export default function HomePage() {
  return (
    <div className="h-screen w-full snap-y snap-mandatory overflow-y-scroll scroll-smooth bg-[#09090b] text-zinc-100 antialiased selection:bg-amber-400 selection:text-black">
      <Navbar />

      {/* Snap Section 1: Cinematic Video Hero */}
      <section className="relative flex h-screen w-full shrink-0 snap-start flex-col justify-between overflow-hidden px-6 pb-12 pt-24 lg:px-12">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 h-full w-full object-cover object-center brightness-[0.35] contrast-125"
        >
          <source src="/vidmachine.mp4" type="video/mp4" />
        </video>

        <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/80 via-transparent to-[#09090b]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(9,9,11,0.85)_100%)]" />

        <div className="relative z-10 mx-auto my-auto w-full max-w-7xl text-left">
          <h1 className="max-w-4xl font-mono text-4xl font-extralight uppercase leading-[1.05] tracking-tight text-zinc-100 sm:text-6xl lg:text-7xl">
            Engineered <br />
            <span className="font-bold tracking-normal text-white">
              Heavy Plant Sourcing.
            </span>
          </h1>

          <p className="mt-8 max-w-xl text-base font-light leading-relaxed text-zinc-400 sm:text-lg">
            Order construction plant like you order materials. 
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-6">
            <a
              href="#fleet"
              className="inline-flex items-center gap-3 bg-amber-400 px-8 py-4 font-mono text-xs font-bold uppercase tracking-widest text-zinc-950 shadow-xl transition-all duration-300 hover:bg-amber-300"
            >
              <span>Enter Fleet Marketplace</span>
              <ChevronRight className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between border-t border-white/10 pt-6 font-mono text-[10px] uppercase tracking-[0.25em] text-zinc-500">
          <a
            href="#fleet"
            className="flex items-center gap-2 transition-colors hover:text-amber-400"
          >
            <span>Scroll to Open Marketplace</span>
            <ArrowDown className="h-3 w-3 animate-bounce" />
          </a>
        </div>
      </section>

      {/* Snap Section 2: Marketplace */}
      <section
        id="fleet"
        className="relative flex min-h-screen w-full snap-start flex-col justify-start border-t border-white/[0.08] bg-[#09090b] px-4 pb-20 pt-24 sm:px-6 lg:px-12"
      >
        <div className="mx-auto w-full max-w-7xl">
          <Suspense fallback={<MarketplaceSkeleton />}>
            <MarketplaceContent />
          </Suspense>
        </div>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Server data boundary                                               */
/* ------------------------------------------------------------------ */

async function MarketplaceContent() {
  await connection();
  const supabase = await createClient();
  const [catRes, machRes] = await Promise.all([
    supabase.from("categories").select("id, name, slug, description, image_url").order("name"),
    supabase
      .from("machinery")
      .select(PUBLIC_MACHINERY_SELECT)
      .eq("is_active", true)
      .order("name"),
  ]);

  if (catRes.error) console.error("categories fetch failed:", catRes.error);
  if (machRes.error) console.error("machinery fetch failed:", machRes.error);

  if (catRes.error || machRes.error) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-dashed border-white/10 bg-zinc-900/30 px-6 py-16 text-center">
        <AlertTriangle className="h-8 w-8 text-amber-400" aria-hidden />
        <p className="mt-4 font-mono text-sm uppercase tracking-wider text-zinc-100">
          We couldn’t load the fleet
        </p>
        <p className="mt-1 max-w-sm text-sm text-zinc-400">
          Refresh the page, or call Direct Dispatch on +27 69 834 3972.
        </p>
      </div>
    );
  }

  return (
    <MarketplaceContainer
      categories={(catRes.data ?? []).flatMap((row) => {
        const category = toCategory(row);
        return category ? [category] : [];
      })}
      machinery={(machRes.data ?? []).flatMap((row) => {
        const machine = toPublicMachinery(row);
        return machine ? [machine] : [];
      })}
    />
  );
}

function MarketplaceSkeleton() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading fleet">
      <div className="h-16 rounded-xl border border-white/10 bg-zinc-900/50" />
      <div className="flex gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-12 w-40 rounded-lg bg-zinc-900/40" />
        ))}
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-96 rounded-xl bg-zinc-900/40" />
        ))}
      </div>
    </div>
  );
}