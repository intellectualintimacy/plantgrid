// src/app/admin/layout.tsx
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
    <div className="min-h-screen bg-[#09090b] text-zinc-100 antialiased font-sans">
      {/* Streamed Dynamic Sidebar (Wrapped in Suspense to satisfy Next.js 16) */}
      <Suspense fallback={<SidebarSkeleton />}>
        <DynamicAdminSidebar />
      </Suspense>

      {/* Main Content Area (Offset by sidebar width on desktop) */}
      <div className="lg:pl-72 pt-16 lg:pt-0">
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Dynamic Sidebar Component (Reads connection & DB inside Suspense)  */
/* ------------------------------------------------------------------ */

async function DynamicAdminSidebar() {
  await connection();
  const supabase = await createClient();
  const adminClient = createAdminClient();

  // 1. Verify User Session & Role
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role === "supplier") {
    redirect("/partner/fleet");
  }

  // 2. Fetch live network counts for the persistent sidebar
  const [suppRes, machRes, reqRes] = await Promise.all([
    adminClient.from("suppliers").select("id", { count: "exact", head: true }),
    adminClient.from("machinery").select("id", { count: "exact", head: true }).eq("is_active", true),
    adminClient.from("hire_requests").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  const supplierCount = suppRes.count ?? 0;
  const machineryCount = machRes.count ?? 0;
  const pendingInquiriesCount = reqRes.count ?? 0;

  return (
    <AdminSidebar
      supplierCount={supplierCount}
      machineryCount={machineryCount}
      pendingInquiriesCount={pendingInquiriesCount}
    />
  );
}

function SidebarSkeleton() {
  return (
    <aside className="hidden lg:flex fixed top-0 bottom-0 left-0 w-72 flex-col justify-between border-r border-white/[0.08] bg-zinc-950 p-6 animate-pulse">
      <div className="space-y-6">
        <div className="h-8 w-36 bg-zinc-900 rounded" />
        <div className="h-28 bg-zinc-900/60 rounded-xl border border-white/5" />
        <div className="space-y-2">
          <div className="h-9 bg-zinc-900 rounded-lg" />
          <div className="h-9 bg-zinc-900 rounded-lg" />
          <div className="h-9 bg-zinc-900 rounded-lg" />
        </div>
      </div>
    </aside>
  );
}