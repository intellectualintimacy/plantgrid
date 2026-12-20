
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import AdminSidebar from "@/components/admin/AdminSidebar";

export const metadata = {
  title: "PlantGrid Operations Desk",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#09090b] font-sans text-zinc-100 antialiased">
      <Suspense fallback={<SidebarSkeleton />}>
        <DynamicAdminSidebar />
      </Suspense>

      {/* Main content area */}
      <div className="min-w-0 pt-16 lg:pl-72 lg:pt-0">
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Dynamic Sidebar                                                     */
/* ------------------------------------------------------------------ */

async function DynamicAdminSidebar() {
  await connection();

  const supabase = await createClient();
  const adminClient = createAdminClient();

  // 1. Verify user session
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // 2. Verify user role
  const { data: profile } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role === "supplier") {
    redirect("/partner/fleet");
  }

  // 3. Fetch network statistics
  const [
    supplierResult,
    machineryResult,
    activeMachineryResult,
    requestsResult,
  ] = await Promise.all([
    // All onboarded supplier yards
    adminClient
      .from("suppliers")
      .select("id", { count: "exact", head: true }),

    // All active machinery units
    adminClient
      .from("machinery")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),

    // Supplier IDs belonging to active machinery
    adminClient
      .from("machinery")
      .select("supplier_id")
      .eq("is_active", true)
      .not("supplier_id", "is", null),

    // Pending job inquiries
    adminClient
      .from("hire_requests")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending"),
  ]);

  // 4. Calculate unique active supplier yards
  const activeSupplierIds = new Set(
    (activeMachineryResult.data ?? [])
      .map((machine) => machine.supplier_id)
      .filter((supplierId): supplierId is string => Boolean(supplierId))
  );

  const supplierCount = supplierResult.count ?? 0;
  const activeSupplierCount = activeSupplierIds.size;
  const machineryCount = machineryResult.count ?? 0;
  const pendingInquiriesCount = requestsResult.count ?? 0;

  return (
    <AdminSidebar
      supplierCount={supplierCount}
      activeSupplierCount={activeSupplierCount}
      machineryCount={machineryCount}
      pendingInquiriesCount={pendingInquiriesCount}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Sidebar Loading State                                               */
/* ------------------------------------------------------------------ */

function SidebarSkeleton() {
  return (
    <>
      {/* Mobile top bar placeholder */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-16 items-center border-b border-white/[0.08] bg-zinc-950 px-4 lg:hidden">
        <div className="h-8 w-36 animate-pulse rounded bg-zinc-900" />
      </div>

      {/* Desktop sidebar placeholder */}
      <aside className="fixed bottom-0 left-0 top-0 z-40 hidden w-72 animate-pulse flex-col border-r border-white/[0.08] bg-zinc-950 p-6 lg:flex">
        <div className="space-y-8">
          <div className="h-9 w-40 rounded bg-zinc-900" />

          <div className="space-y-4 rounded-xl border border-white/5 bg-zinc-900/60 p-4">
            <div className="h-4 w-full rounded bg-zinc-800" />
            <div className="h-4 w-full rounded bg-zinc-800" />
            <div className="h-4 w-full rounded bg-zinc-800" />
            <div className="h-4 w-full rounded bg-zinc-800" />
          </div>

          <div className="space-y-2">
            <div className="h-3 w-32 rounded bg-zinc-900" />
            <div className="h-10 rounded-lg bg-zinc-900" />
            <div className="h-10 rounded-lg bg-zinc-900" />
            <div className="h-10 rounded-lg bg-zinc-900" />
            <div className="h-10 rounded-lg bg-zinc-900" />
          </div>
        </div>
      </aside>
    </>
  );
}
