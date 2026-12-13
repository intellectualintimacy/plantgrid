// src/components/Navbar.tsx
import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { Phone, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { logout } from "@/app/login/actions";
import { connection } from "next/server";

export default function Navbar() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-zinc-200/80 bg-white/95 backdrop-blur-xl shadow-sm">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 lg:px-12">
        {/* Official Brand Logo (Static - instant render) */}
        <Link href="/" className="flex items-center gap-3">
          <div className="relative flex items-center">
            <Image
              src="/PlantGrid_Logo.png"
              alt="PlantGrid South Africa"
              width={200}
              height={50}
              priority
              className="h-10 sm:h-11 w-auto object-contain"
            />
          </div>
        </Link>

        {/* Region & Direct Concierge */}
        <div className="flex items-center gap-6 sm:gap-8">
          <div className="hidden md:flex flex-col text-right">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-500">
              OPERATIONS HUB
            </span>
            <span className="text-xs font-mono font-bold tracking-wider text-zinc-900">
              Cape Town, South Africa
            </span>
          </div>

          <a
            href="tel:+27698343972"
            className="hidden sm:flex items-center gap-2 border border-zinc-300 bg-zinc-100/60 px-4 py-2 font-mono text-xs font-medium tracking-wider text-zinc-900 hover:border-zinc-900 hover:bg-zinc-100 transition-all duration-300"
          >
            <Phone className="h-3.5 w-3.5 text-amber-600" />
            <span>+27 69 834 3972</span>
          </a>

          {/* Dynamic Auth Indicator (Streamed via Suspense to satisfy Next.js 16) */}
          <Suspense fallback={<AuthButtonSkeleton />}>
            <UserAuthControls />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Dynamic Session Component (Reads cookies safely inside Suspense)   */
/* ------------------------------------------------------------------ */

async function UserAuthControls() {
  await connection(); 
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile = null;
  if (user) {
    const { data } = await supabase
      .from("profiles")
      .select("company_name, role")
      .eq("id", user.id)
      .single();
    profile = data;
  }

  if (!user) {
    return (
      <Link
        href="/login"
        className="border border-zinc-900 bg-zinc-900 text-white px-5 py-2 font-mono text-xs font-bold uppercase tracking-wider hover:bg-zinc-800 transition-colors"
      >
        Sign In
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3 border-l border-zinc-200 pl-4">
      <div className="flex flex-col text-right">
        <span className="font-mono text-xs font-bold text-zinc-900 max-w-[140px] truncate">
          {profile?.company_name || "Account"}
        </span>
        <span className="font-mono text-[9px] uppercase tracking-wider text-amber-600 font-semibold">
          {profile?.role === "admin"
            ? "Operations Broker"
            : profile?.role === "supplier"
            ? "Fleet Partner"
            : "Contractor"}
        </span>
      </div>

      {profile?.role === "admin" && (
        <Link
          href="/admin/requests"
          className="rounded bg-zinc-900 px-3 py-1.5 font-mono text-xs text-white hover:bg-zinc-800"
        >
          Admin Desk
        </Link>
      )}

      {profile?.role === "supplier" && (
        <Link
          href="/partner/fleet"
          className="rounded bg-amber-400 px-3 py-1.5 font-mono text-xs font-bold text-zinc-950 hover:bg-amber-300"
        >
          My Fleet
        </Link>
      )}

      {profile?.role !== "admin" && profile?.role !== "supplier" && (
                <Link
                  href="/dashboard"
                  className="rounded bg-amber-400 px-3 py-1.5 font-mono text-xs font-bold text-zinc-950 hover:bg-amber-300"
                >
                  My Site Jobs
                </Link>
      )}
      
      <form action={logout}>
        <button
          type="submit"
          className="flex h-8 w-8 items-center justify-center rounded border border-zinc-300 text-zinc-600 hover:text-red-600 hover:border-red-300 transition-colors"
          title="Sign Out"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}

function AuthButtonSkeleton() {
  return (
    <div className="h-9 w-24 bg-zinc-100 border border-zinc-200 animate-pulse" />
  );
}