// src/app/partner/fleet/page.tsx
import Link from "next/link";
import { Suspense } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { enforceRoute } from "@/lib/auth/session";
import { logout } from "@/app/login/actions";
import { connection } from "next/server";
import { 
  MapPin, 
  Phone, 
  Mail, 
} from "lucide-react";

import AddMachineModal from "@/components/partner/AddMachineModal";
import PartnerMachineRow from "@/components/partner/PartnerMachineRow";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Partner Fleet Operations | PlantGrid Network",
};

export default function PartnerFleetPage() {
  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 antialiased font-sans">
      {/* Partner Navbar */}
      <header className="border-b border-white/[0.08] bg-zinc-950/80 backdrop-blur-md px-6 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-8 w-8 items-center justify-center border border-amber-400 bg-amber-400 font-mono text-xs font-bold text-zinc-950"
            >
              PG
            </Link>
            <div className="flex flex-col">
              <span className="font-mono text-sm font-bold tracking-widest text-white uppercase">
                PLANT<span className="text-amber-400">GRID</span> PARTNER
              </span>
              <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                Supplier Fleet Operations
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="font-mono text-xs text-zinc-400 hover:text-white transition-colors"
            >
              Public Catalog ↗
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-7xl px-6 py-10">
        <Suspense fallback={<div className="h-96 animate-pulse bg-zinc-900/40 border border-white/10 rounded-xl" />}>
          <PartnerFleetContent />
        </Suspense>
      </main>
    </div>
  );
}

async function PartnerFleetContent() {
  await connection();
  const ctx = await enforceRoute("/partner/fleet");
  const adminClient = createAdminClient();

  if (ctx.role === "supplier" && !ctx.user.emailConfirmedAt) {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-amber-400/30 bg-zinc-900/60 p-8 text-center backdrop-blur-md shadow-2xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-400/10 text-amber-400 border border-amber-400/20 mb-5">
          <Mail className="h-8 w-8" />
        </div>
        <h2 className="font-mono text-xl font-bold uppercase text-white">
          Verify Your Supplier Email
        </h2>
        <p className="mt-3 text-sm text-zinc-400 leading-relaxed font-mono">
          We have sent an activation link to: <br />
          <strong className="text-amber-300 font-bold">{ctx.user.email}</strong>
        </p>
        <p className="mt-4 text-xs text-zinc-500 leading-relaxed">
          Please check your inbox (and spam folder) to verify your account before accessing the PlantGrid fleet dispatch system.
        </p>

        <div className="mt-8 pt-6 border-t border-white/10 flex items-center justify-center gap-4">
          <form action={logout}>
            <Button
              type="submit"
              variant="outline"
              className="font-mono text-xs uppercase tracking-wider text-zinc-400 border-zinc-700 hover:text-white"
            >
              Sign Out / Switch Account
            </Button>
          </form>
        </div>
      </div>
    );
  }

  let supplierId = ctx.supplierId;

  // Link an existing yard when this account is already a supplier.
  // Never promote a customer to supplier from an email match.
  if (ctx.role === "supplier" && !supplierId && ctx.user.email) {
    const { data: existingSupplier } = await adminClient
      .from("suppliers")
      .select("id")
      .eq("contact_email", ctx.user.email)
      .maybeSingle();

    if (existingSupplier?.id) {
      supplierId = existingSupplier.id;
      await adminClient
        .from("profiles")
        .update({ supplier_id: supplierId })
        .eq("id", ctx.user.id)
        .eq("role", "supplier");
    }
  }

  // 4. Fetch Supplier Details
  const { data: supplier } = supplierId
    ? await adminClient
        .from("suppliers")
        .select("company_name, depot_city, contact_phone")
        .eq("id", supplierId)
        .maybeSingle()
    : { data: null };

  const { data: machines } = supplierId
    ? await adminClient
        .from("machinery")
        .select(
          "id, name, plant_unit_number, is_active, wholesale_daily_rate, wholesale_weekly_rate, base_daily_rate, category:categories(name)"
        )
        .eq("supplier_id", supplierId)
        .order("created_at", { ascending: false })
    : { data: [] };

  // 6. Fetch Categories for Add Modal
  const { data: categories } = await adminClient
    .from("categories")
    .select("id, name")
    .order("name");

  const fleet = (machines ?? []).flatMap((row) => {
    const machine = toPartnerMachine(row);
    return machine ? [machine] : [];
  });
  const activeCount = fleet.filter((m) => m.is_active).length;

  return (
    <div className="space-y-8">
      {/* Dynamic Supplier Profile Card */}
      <div className="border border-white/10 bg-zinc-900/60 p-6 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="font-mono text-2xl font-bold text-white uppercase">
            {supplier?.company_name || ctx.companyName || "Plant Hire Partner"}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs font-mono text-zinc-400">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-zinc-500" />
              {supplier?.depot_city || "Regional Yard"}
            </span>
            <span className="flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-zinc-500" />
              {supplier?.contact_phone || "Contact Logged"}
            </span>
            <span className="flex items-center gap-1.5 text-zinc-500">
              <Mail className="h-3.5 w-3.5" />
              {ctx.user.email}
            </span>
          </div>
        </div>

        {supplierId && (
          <AddMachineModal
            supplierId={supplierId}
            categories={(categories ?? []).flatMap((row) => {
              if (!row || typeof row !== "object") return [];
              const category = row as { id?: unknown; name?: unknown };
              if (typeof category.id !== "string" || typeof category.name !== "string") {
                return [];
              }
              return [{ id: category.id, name: category.name }];
            })}
          />
        )}
      </div>

      {/* Fleet Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="border border-white/[0.08] bg-zinc-900/40 p-5 rounded-lg">
          <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-400">
            Your Listed Fleet
          </span>
          <p className="mt-2 font-mono text-3xl font-bold text-white">{fleet.length}</p>
        </div>

        <div className="border border-white/[0.08] bg-zinc-900/40 p-5 rounded-lg">
          <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-400">
            Active in Network
          </span>
          <p className="mt-2 font-mono text-3xl font-bold text-emerald-400">
            {activeCount}
          </p>
        </div>

        <div className="border border-white/[0.08] bg-zinc-900/40 p-5 rounded-lg">
          <span className="font-mono text-[10px] uppercase tracking-widest text-amber-400">
            Settlement Model
          </span>
          <p className="mt-2 font-mono text-base font-bold text-zinc-200">
            7-Day Direct EFT
          </p>
        </div>
      </div>

      {/* Fleet Inventory Table */}
      <div className="border border-white/10 rounded-xl overflow-hidden bg-zinc-900/40">
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <h2 className="font-mono text-lg font-bold uppercase text-white">
            Your Listed Fleet ({fleet.length})
          </h2>
          <span className="font-mono text-xs text-zinc-500">
            Isolated Supplier View
          </span>
        </div>

        {fleet.length === 0 ? (
          <div className="p-12 text-center font-mono text-sm text-zinc-500">
            No machines listed for this account yet. Click "Add Machine to Network" to deploy your first excavator, telehandler, or dumper.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {fleet.map((machine) => (
              <PartnerMachineRow key={machine.id} machine={machine} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function toPartnerMachine(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (typeof row.id !== "string" || typeof row.name !== "string") return null;

  const categoryValue = row.category;
  const categoryRow =
    categoryValue && typeof categoryValue === "object" && !Array.isArray(categoryValue)
      ? (categoryValue as { name?: unknown })
      : null;

  const daily =
    typeof row.base_daily_rate === "number"
      ? row.base_daily_rate
      : Number(row.base_daily_rate);

  return {
    id: row.id,
    name: row.name,
    plant_unit_number: typeof row.plant_unit_number === "string" ? row.plant_unit_number : null,
    is_active: typeof row.is_active === "boolean" ? row.is_active : null,
    wholesale_daily_rate:
      typeof row.wholesale_daily_rate === "number"
        ? row.wholesale_daily_rate
        : Number(row.wholesale_daily_rate) || null,
    wholesale_weekly_rate:
      typeof row.wholesale_weekly_rate === "number"
        ? row.wholesale_weekly_rate
        : Number(row.wholesale_weekly_rate) || null,
    base_daily_rate: Number.isFinite(daily) ? daily : 0,
    category: typeof categoryRow?.name === "string" ? { name: categoryRow.name } : null,
  };
}