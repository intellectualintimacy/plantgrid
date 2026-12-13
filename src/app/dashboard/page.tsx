// src/app/dashboard/page.tsx
import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { enforceRoute } from "@/lib/auth/session";
import { CLIENT_HIRE_SELECT, toClientHire } from "@/types/database";
import { 
  MapPin, 
  Calendar, 
  ShieldCheck, 
  HardHat,
  ChevronRight
} from "lucide-react";

import Navbar from "@/components/Navbar";
import ClientActionControls from "@/components/dashboard/ClientActionControls";

export const metadata = {
  title: "Contractor Operations Portal | PlantGrid",
};

const money = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  maximumFractionDigits: 0,
});

export default function ContractorDashboardPage() {
  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 antialiased font-sans">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12 pt-28 pb-16">
        <Suspense fallback={<div className="h-96 rounded-xl border border-white/10 bg-zinc-900/40 animate-pulse" />}>
          <ContractorOrdersFeed />
        </Suspense>
      </main>
    </div>
  );
}

async function ContractorOrdersFeed() {
  await connection();
  const ctx = await enforceRoute("/dashboard");
  const adminClient = createAdminClient();

  if (ctx.user.email) {
    await adminClient
      .from("hire_requests")
      .update({ customer_id: ctx.user.id })
      .eq("site_contact_email", ctx.user.email)
      .is("customer_id", null);
  }

  const [reqRes, machRes] = await Promise.all([
    adminClient
      .from("hire_requests")
      .select(CLIENT_HIRE_SELECT)
      .eq("customer_id", ctx.user.id)
      .order("created_at", { ascending: false }),
    adminClient.from("machinery").select("id, name, image_url"),
  ]);

  const requests = (reqRes.data ?? []).flatMap((row) => {
    const hire = toClientHire(row);
    return hire ? [hire] : [];
  });
  const machines = (machRes.data ?? []).flatMap((row) => {
    if (!row || typeof row !== "object") return [];
    const machine = row as { id?: unknown; name?: unknown; image_url?: unknown };
    if (typeof machine.id !== "string") return [];
    return [
      {
        id: machine.id,
        name: typeof machine.name === "string" ? machine.name : "Heavy Plant",
        image_url: typeof machine.image_url === "string" ? machine.image_url : null,
      },
    ];
  });

  const machineMap = new Map(machines.map((m) => [m.id, m]));

  const activeHires = requests.filter((r) => r.status === "active").length;
  const pendingQuotes = requests.filter((r) => r.status === "quoted").length;

  return (
    <div className="space-y-8">
      {/* Contractor Account Banner */}
      <div className="rounded-xl border border-white/10 bg-zinc-900/60 p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 backdrop-blur-md">
        <div>
          <div className="inline-flex items-center gap-2 rounded bg-amber-400/10 px-2.5 py-1 text-xs font-mono text-amber-400 border border-amber-400/20 mb-3">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>COMMERCIAL SITE ACCOUNT</span>
          </div>

          <h1 className="font-mono text-2xl md:text-3xl font-bold uppercase text-white">
            {ctx.companyName || "Contractor Projects"}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-4 text-xs font-mono text-zinc-400">
            <span>Contact: {ctx.contactName || ctx.user.email}</span>
            <span>·</span>
            <span>Account Email: {ctx.user.email}</span>
          </div>
        </div>

        <Link
          href="/#fleet"
          className="inline-flex items-center gap-2 rounded bg-amber-400 px-6 py-3 font-mono text-xs font-bold uppercase tracking-widest text-zinc-950 hover:bg-amber-300 transition-colors shadow-lg"
        >
          <span>Order More Plant</span>
          <ChevronRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="rounded-xl border border-white/[0.08] bg-zinc-900/40 p-5">
          <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-400">
            Active On Your Sites
          </span>
          <p className="mt-2 font-mono text-3xl font-bold text-white">{activeHires}</p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-zinc-900/40 p-5">
          <span className="font-mono text-[10px] uppercase tracking-widest text-amber-400">
            Quotes Ready For Review
          </span>
          <p className="mt-2 font-mono text-3xl font-bold text-amber-400">{pendingQuotes}</p>
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-zinc-900/40 p-5">
          <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-400">
            Total Machine Inquiries
          </span>
          <p className="mt-2 font-mono text-3xl font-bold text-zinc-300">{requests.length}</p>
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <h2 className="font-mono text-xl font-bold uppercase tracking-tight text-white">
            Your Equipment Orders &amp; Site Hires ({requests.length})
          </h2>
          <span className="font-mono text-xs text-zinc-500">
            Updated In Real-Time
          </span>
        </div>

        {requests.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/10 p-12 text-center font-mono text-sm text-zinc-500 space-y-3">
            <HardHat className="h-8 w-8 text-zinc-600 mx-auto" />
            <p className="text-zinc-300 font-bold">No machinery requested yet.</p>
            <p className="text-xs text-zinc-500">
              Browse our regional marketplace to order diggers, dumpers, and telehandlers to your site.
            </p>
            <Link
              href="/#fleet"
              className="inline-block mt-4 rounded bg-amber-400 text-zinc-950 px-5 py-2 text-xs font-bold uppercase tracking-wider"
            >
              Explore Available Plant
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {requests.map((job) => {
              const machine = job.machinery_id ? machineMap.get(job.machinery_id) : null;
              const machineName = machine?.name || "Heavy Plant";
              const quotedPrice = job.quoted_price_to_customer ? Number(job.quoted_price_to_customer) : null;

              // Step tracking calculation
              const stepIndex =
                job.status === "pending" ? 1 :
                job.status === "sourcing" ? 2 :
                job.status === "quoted" ? 3 :
                job.status === "confirmed" || job.status === "active" ? 4 :
                5;

              return (
                <div
                  key={job.id}
                  className="rounded-xl border border-white/10 bg-zinc-900/40 p-6 md:p-8 space-y-6 transition-all hover:border-white/20"
                >
                  {/* Visual Tracker Bar */}
                  <div className="space-y-2">
                    <div className="flex justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                      <span className={stepIndex >= 1 ? "text-amber-400 font-bold" : ""}>1. Received</span>
                      <span className={stepIndex >= 2 ? "text-amber-400 font-bold" : ""}>2. Sourcing Yard</span>
                      <span className={stepIndex >= 3 ? "text-amber-400 font-bold" : ""}>3. Quote Delivered</span>
                      <span className={stepIndex >= 4 ? "text-emerald-400 font-bold" : ""}>4. Active on Site</span>
                      <span className={stepIndex >= 5 ? "text-zinc-300 font-bold" : ""}>5. Off-Hired</span>
                    </div>

                    <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden flex">
                      <div
                        className={`transition-all duration-500 ${
                          job.status === "active" ? "bg-emerald-400" : "bg-amber-400"
                        }`}
                        style={{ width: `${(stepIndex / 5) * 100}%` }}
                      />
                    </div>
                  </div>

                  {/* Job Details Card */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pt-2">
                    <div className="flex items-start gap-4">
                      {machine?.image_url && (
                        <div className="relative h-16 w-24 rounded-lg overflow-hidden bg-black shrink-0 border border-white/10 hidden sm:block">
                          <Image
                            src={machine.image_url}
                            alt={machineName}
                            fill
                            className="object-cover"
                          />
                        </div>
                      )}

                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 font-bold rounded ${
                              job.status === "active"
                                ? "bg-emerald-400/20 text-emerald-400 border border-emerald-400/40"
                                : job.status === "quoted"
                                ? "bg-amber-400/20 text-amber-400 border border-amber-400/40"
                                : "bg-zinc-800 text-zinc-300 border border-white/10"
                            }`}
                          >
                            {job.status}
                          </span>

                          <span className="font-mono text-xs uppercase text-zinc-400">
                            Ref: {job.id.substring(0, 8)}
                          </span>
                        </div>

                        <h3 className="font-mono text-lg font-bold text-white">
                          {machineName}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-zinc-400">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-amber-400" />
                            {job.site_address}, {job.site_postcode}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-zinc-500" />
                            {job.start_date} → {job.end_date || "Open-ended"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Price and Action Section */}
                    <div className="flex flex-col md:items-end gap-3 border-t md:border-t-0 md:border-l border-white/10 pt-4 md:pt-0 md:pl-6">
                      {quotedPrice ? (
                        <div className="text-left md:text-right font-mono">
                          <span className="text-[10px] uppercase text-zinc-500 block">
                            Confirmed Quote Rate
                          </span>
                          <span className="text-xl font-bold text-amber-400">
                            {money.format(quotedPrice)}
                          </span>
                        </div>
                      ) : (
                        <div className="text-left md:text-right font-mono text-xs text-zinc-500">
                          <span>Calculating mobilization...</span>
                        </div>
                      )}

                      <ClientActionControls
                        requestId={job.id}
                        status={job.status}
                        quotedPrice={quotedPrice}
                        machineName={machineName}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}