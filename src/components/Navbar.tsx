// src/components/Navbar.tsx
import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { connection } from "next/server";
import { Phone, LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { logout } from "@/app/login/actions";

export default function Navbar() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/[0.08] bg-zinc-950/60 backdrop-blur-xl transition-all">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 lg:px-12">
        {/* Brand Logo in an Architectural Frosted Badge */}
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

        {/* Region & Direct Concierge */}
        <div className="flex items-center gap-6 sm:gap-8">

          <a
            href="tel:+27698343972"
            className="hidden sm:flex items-center gap-2 border border-white/10 bg-zinc-900/50 px-4 py-2 font-mono text-xs tracking-wider text-zinc-300 hover:border-amber-400/60 hover:text-white transition-all duration-300 rounded-md backdrop-blur-sm"
          >
            <Phone className="h-3.5 w-3.5 text-amber-400" />
            <span>+27 69 834 3972</span>
          </a>

          {/* Dynamic Auth Indicator (Streamed via Suspense) */}
          <Suspense fallback={<AuthButtonSkeleton />}>
            <UserAuthControls />
          </Suspense>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* Dynamic Session Component                                          */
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
        className="rounded bg-amber-400 hover:bg-amber-300 text-zinc-950 px-6 py-2.5 font-mono text-xs font-bold uppercase tracking-widest transition-all duration-300 shadow-lg shadow-amber-400/10"
      >
        Sign In
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3 border-l border-white/10 pl-4 font-mono">
      <div className="flex flex-col text-right">
        <span className="text-xs font-bold text-white max-w-[140px] truncate">
          {profile?.company_name || "Account"}
        </span>
        <span className="text-[9px] uppercase tracking-wider text-amber-400 font-semibold">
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
          className="rounded bg-white/10 border border-white/20 px-3 py-1.5 text-xs text-white hover:bg-white hover:text-black transition-colors"
        >
          Admin Desk
        </Link>
      )}

      {profile?.role === "supplier" && (
        <Link
          href="/partner/fleet"
          className="rounded bg-amber-400 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-300 transition-colors"
        >
          My Fleet
        </Link>
      )}

      {profile?.role !== "admin" && profile?.role !== "supplier" && (
        <Link
          href="/dashboard"
          className="rounded bg-amber-400 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-300 transition-colors"
        >
          My Site Jobs
        </Link>
      )}

      <form action={logout}>
        <button
          type="submit"
          className="flex h-8 w-8 items-center justify-center rounded border border-white/10 text-zinc-400 hover:text-red-400 hover:border-red-400/30 transition-colors"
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
    <div className="h-9 w-24 rounded bg-zinc-800/60 border border-white/10 animate-pulse" />
  );
}