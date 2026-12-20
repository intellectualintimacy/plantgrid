
// src/app/partner/fleet/page.tsx

import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import {
  MapPin,
  Phone,
  Mail,
} from "lucide-react";

import { createAdminClient } from "@/lib/supabase/admin";
import { enforceRoute } from "@/lib/auth/session";
import { logout } from "@/app/login/actions";

import AddMachineModal from "@/components/partner/AddMachineModal";
import PartnerMachineRow from "@/components/partner/PartnerMachineRow";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Partner Fleet Operations | PlantGrid Network",
};

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
  parent_category_id: string | null;
}

interface PartnerMachine {
  id: string;
  name: string;
  plant_unit_number: string | null;
  is_active: boolean | null;
  wholesale_daily_rate: number | null;
  wholesale_weekly_rate: number | null;
  base_daily_rate: number;
  category: {
    name: string;
  } | null;
}

export default function PartnerFleetPage() {
  return (
    <div className="min-h-screen bg-[#09090b] font-sans text-zinc-100 antialiased">
      <header className="border-b border-white/[0.08] bg-zinc-950/80 px-6 py-4 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex h-8 w-8 items-center justify-center border border-amber-400 bg-amber-400 font-mono text-xs font-bold text-zinc-950"
            >
              PG
            </Link>

            <div className="flex flex-col">
              <span className="font-mono text-sm font-bold uppercase tracking-widest text-white">
                PLANT<span className="text-amber-400">GRID</span> PARTNER
              </span>

              <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Supplier Fleet Operations
              </span>
            </div>
          </div>

          <Link
            href="/"
            className="font-mono text-xs text-zinc-400 transition-colors hover:text-white"
          >
            Public Catalog ↗
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-10">
        <Suspense
          fallback={
            <div
              className="h-96 animate-pulse rounded-xl border border-white/10 bg-zinc-900/40"
              aria-label="Loading supplier fleet"
            />
          }
        >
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
      <div className="mx-auto max-w-lg rounded-xl border border-amber-400/30 bg-zinc-900/60 p-8 text-center shadow-2xl backdrop-blur-md">
        <div className="mb-5 mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-amber-400/20 bg-amber-400/10 text-amber-400">
          <Mail className="h-8 w-8" />
        </div>

        <h2 className="font-mono text-xl font-bold uppercase text-white">
          Verify Your Supplier Email
        </h2>

        <p className="mt-3 font-mono text-sm leading-relaxed text-zinc-400">
          We have sent an activation link to:
          <br />
          <strong className="font-bold text-amber-300">
            {ctx.user.email}
          </strong>
        </p>

        <p className="mt-4 text-xs leading-relaxed text-zinc-500">
          Please check your inbox and spam folder to verify your
          account before accessing the PlantGrid fleet dispatch
          system.
        </p>

        <div className="mt-8 flex items-center justify-center gap-4 border-t border-white/10 pt-6">
          <form action={logout}>
            <Button
              type="submit"
              variant="outline"
              className="border-zinc-700 font-mono text-xs uppercase tracking-wider text-zinc-400 hover:text-white"
            >
              Sign Out / Switch Account
            </Button>
          </form>
        </div>
      </div>
    );
  }

  let supplierId = ctx.supplierId;

  // Link an existing yard only when the authenticated account
  // already has the supplier role.
  if (
    ctx.role === "supplier" &&
    !supplierId &&
    ctx.user.email
  ) {
    const { data: existingSupplier, error: supplierLookupError } =
      await adminClient
        .from("suppliers")
        .select("id")
        .eq("contact_email", ctx.user.email)
        .maybeSingle();

    if (supplierLookupError) {
      console.error(
        "Supplier account lookup failed:",
        supplierLookupError
      );
    }

    if (existingSupplier?.id) {
      supplierId = existingSupplier.id;

      const { error: profileUpdateError } = await adminClient
        .from("profiles")
        .update({ supplier_id: supplierId })
        .eq("id", ctx.user.id)
        .eq("role", "supplier");

      if (profileUpdateError) {
        console.error(
          "Supplier profile linking failed:",
          profileUpdateError
        );
      }
    }
  }

  const [
    supplierResult,
    machinesResult,
    categoriesResult,
  ] = await Promise.all([
    supplierId
      ? adminClient
          .from("suppliers")
          .select("company_name, depot_city, contact_phone")
          .eq("id", supplierId)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),

    supplierId
      ? adminClient
          .from("machinery")
          .select(
            "id, name, plant_unit_number, is_active, wholesale_daily_rate, wholesale_weekly_rate, base_daily_rate, category:categories(name)"
          )
          .eq("supplier_id", supplierId)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),

    adminClient
      .from("categories")
      .select("id, name, slug, parent_category_id")
      .order("name", { ascending: true }),
  ]);

  if (supplierResult.error) {
    console.error(
      "Supplier details fetch failed:",
      supplierResult.error
    );
  }

  if (machinesResult.error) {
    console.error(
      "Supplier machinery fetch failed:",
      machinesResult.error
    );
  }

  if (categoriesResult.error) {
    console.error(
      "Supplier categories fetch failed:",
      categoriesResult.error
    );
  }

  const supplier = supplierResult.data;

  const fleet: PartnerMachine[] = (
    machinesResult.data ?? []
  ).flatMap((row) => {
    const machine = toPartnerMachine(row);
    return machine ? [machine] : [];
  });

  // Only child categories represent selectable equipment types.
  const categories: CategoryOption[] = (
    categoriesResult.data ?? []
  ).flatMap((row) => {
    if (
      !row ||
      typeof row.id !== "string" ||
      typeof row.name !== "string" ||
      typeof row.slug !== "string"
    ) {
      return [];
    }

    return [
      {
        id: row.id,
        name: row.name,
        slug: row.slug,
        parent_category_id: row.parent_category_id,
      },
    ];
  });

  const equipmentTypes = categories.filter(
    (category) => category.parent_category_id !== null
  );

  const activeCount = fleet.filter(
    (machine) => machine.is_active
  ).length;

  return (
    <div className="space-y-8">
      {/* Supplier profile */}
      <section className="flex flex-col justify-between gap-6 rounded-xl border border-white/10 bg-zinc-900/60 p-6 md:flex-row md:items-center">
        <div>
          <h1 className="font-mono text-2xl font-bold uppercase text-white">
            {supplier?.company_name ||
              ctx.companyName ||
              "Plant Hire Partner"}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-4 font-mono text-xs text-zinc-400">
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
            categories={equipmentTypes.map((category) => ({
              id: category.id,
              name: category.name,
              slug: category.slug,
              parent_category_id: category.parent_category_id,
            }))}
          />
        )}
      </section>

      {/* Fleet statistics */}
      <section className="grid grid-cols-1 gap-6 sm:grid-cols-3">
        <div className="rounded-lg border border-white/[0.08] bg-zinc-900/40 p-5">
          <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-400">
            Your Listed Fleet
          </span>

          <p className="mt-2 font-mono text-3xl font-bold text-white">
            {fleet.length}
          </p>
        </div>

        <div className="rounded-lg border border-white/[0.08] bg-zinc-900/40 p-5">
          <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-400">
            Active in Network
          </span>

          <p className="mt-2 font-mono text-3xl font-bold text-emerald-400">
            {activeCount}
          </p>
        </div>

        <div className="rounded-lg border border-white/[0.08] bg-zinc-900/40 p-5">
          <span className="font-mono text-[10px] uppercase tracking-widest text-amber-400">
            Settlement Model
          </span>

          <p className="mt-2 font-mono text-base font-bold text-zinc-200">
            7-Day Direct EFT
          </p>
        </div>
      </section>

      {/* Fleet inventory */}
      <section className="overflow-hidden rounded-xl border border-white/10 bg-zinc-900/40">
        <div className="flex items-center justify-between border-b border-white/10 p-5">
          <h2 className="font-mono text-lg font-bold uppercase text-white">
            Your Listed Fleet ({fleet.length})
          </h2>

          <span className="font-mono text-xs text-zinc-500">
            Isolated Supplier View
          </span>
        </div>

        {fleet.length === 0 ? (
          <div className="p-12 text-center font-mono text-sm text-zinc-500">
            No machines listed for this account yet. Use Add
            Machine to Network to list your first piece of
            equipment.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {fleet.map((machine) => (
              <PartnerMachineRow
                key={machine.id}
                machine={machine}
              />
            ))}
          </div>
        )}
      </section>

      {categoriesResult.error && (
        <p className="text-xs text-amber-400" role="status">
          Equipment categories could not be loaded. Please refresh
          the page or contact PlantGrid support.
        </p>
      )}
    </div>
  );
}

function toPartnerMachine(
  value: unknown
): PartnerMachine | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const row = value as Record<string, unknown>;

  if (
    typeof row.id !== "string" ||
    typeof row.name !== "string"
  ) {
    return null;
  }

  const categoryValue = row.category;

  const categoryRow =
    categoryValue &&
    typeof categoryValue === "object" &&
    !Array.isArray(categoryValue)
      ? (categoryValue as { name?: unknown })
      : null;

  const daily =
    typeof row.base_daily_rate === "number"
      ? row.base_daily_rate
      : Number(row.base_daily_rate);

  const wholesaleDaily = Number(row.wholesale_daily_rate);
  const wholesaleWeekly = Number(row.wholesale_weekly_rate);

  return {
    id: row.id,
    name: row.name,

    plant_unit_number:
      typeof row.plant_unit_number === "string"
        ? row.plant_unit_number
        : null,

    is_active:
      typeof row.is_active === "boolean"
        ? row.is_active
        : null,

    wholesale_daily_rate:
      Number.isFinite(wholesaleDaily) && wholesaleDaily > 0
        ? wholesaleDaily
        : null,

    wholesale_weekly_rate:
      Number.isFinite(wholesaleWeekly) && wholesaleWeekly > 0
        ? wholesaleWeekly
        : null,

    base_daily_rate: Number.isFinite(daily) ? daily : 0,

    category:
      typeof categoryRow?.name === "string"
        ? { name: categoryRow.name }
        : null,
  };
}
