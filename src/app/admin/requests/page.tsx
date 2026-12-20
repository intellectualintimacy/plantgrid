// src/app/admin/requests/page.tsx
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { enforceRoute } from "@/lib/auth/session";
import GenerateQuoteModal from "@/components/admin/GenerateQuoteModal";
import { isHireType, parseHireStatus, type HireStatus, type HireType } from "@/types/database";
import { 
  Phone, 
  Mail, 
  MapPin, 
  Calendar, 
  MessageSquare,
  Truck,
  Layers
} from "lucide-react";
import BrokerActionDrawer from "@/components/admin/BrokerActionDrawer";

export const metadata = {
  title: "Broker Dispatch Terminal | PlantGrid Operations",
};

const money = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  maximumFractionDigits: 0,
});

export default function AdminRequestsPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 py-8 lg:py-10">
      <Suspense fallback={<AdminSkeleton />}>
        <LiveRequestsFeed />
      </Suspense>
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* Types directly mapped to your Supabase schema                      */
/* ------------------------------------------------------------------ */

interface PackageItem {
  machineId: string;
  machineName: string;
  quantity: number;
  hireType: string;
}

interface HireRequestRow {
  id: string;
  customer_id: string | null;
  machinery_id: string | null;
  hire_type: HireType | null;
  start_date: string;
  end_date: string | null;
  site_address: string;
  site_postcode: string;
  site_contact_name: string;
  site_contact_phone: string;
  site_contact_email: string;
  notes: string | null;
  status: HireStatus;
  assigned_supplier_name: string | null;
  supplier_cost: number | null;
  quoted_price_to_customer: number | null;
  region: string | null;
  created_at: string;
  fleet_package: PackageItem[] | null;
}

interface MachineRow {
  id: string;
  name: string;
  category_id: string | null;
  supplier_id: string | null;
  is_active: boolean;
  wholesale_daily_rate: number | null;
}

interface SupplierRow {
  id: string;
  company_name: string;
  contact_name: string;
  contact_phone: string;
  depot_city: string;
  regions: string[];
}

/* ------------------------------------------------------------------ */
/* Dynamic Live Feed with Real Inventory Matchmaking                  */
/* ------------------------------------------------------------------ */

async function LiveRequestsFeed() {
  await connection();
  await enforceRoute("/admin/requests");

  const adminClient = createAdminClient();

  // Fetch flat data to guarantee fast, non-blocking execution
  const [reqRes, machRes, suppRes] = await Promise.all([
    adminClient.from("hire_requests").select("*").order("created_at", { ascending: false }),
    adminClient.from("machinery").select("id, name, category_id, supplier_id, is_active, wholesale_daily_rate"),
    adminClient.from("suppliers").select("id, company_name, contact_name, contact_phone, depot_city, regions"),
  ]);

  const items = (reqRes.data ?? []).flatMap((row) => {
    const hire = toHireRow(row);
    return hire ? [hire] : [];
  });
  const machines = (machRes.data ?? []).flatMap((row) => {
    const machine = toMachineRow(row);
    return machine ? [machine] : [];
  });
  const allSuppliers = (suppRes.data ?? []).flatMap((row) => {
    const supplier = toSupplierRow(row);
    return supplier ? [supplier] : [];
  });

  // Map machinery in memory for instant lookups
  const machineMap = new Map<string, string>();
  for (const m of machines) {
    machineMap.set(m.id, m.name);
  }

  // Safe KPI calculations
  const totalPending = items.filter((r) => r.status === "pending").length;
  const totalActive = items.filter((r) => r.status === "active").length;

  let totalProjectedProfit = 0;
  for (const item of items) {
    if (item.quoted_price_to_customer && item.supplier_cost) {
      totalProjectedProfit += Number(item.quoted_price_to_customer) - Number(item.supplier_cost);
    }
  }

  return (
    <>
      {/* Metric Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
        <div className="border border-white/[0.08] bg-zinc-900/40 p-5 rounded-lg">
          <span className="font-mono text-[10px] uppercase tracking-widest text-amber-400">
            Action Required
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <p className="font-mono text-3xl font-bold text-white">{totalPending}</p>
            <span className="font-mono text-xs text-zinc-500">Unquoted Inquiries</span>
          </div>
        </div>

        <div className="border border-white/[0.08] bg-zinc-900/40 p-5 rounded-lg">
          <span className="font-mono text-[10px] uppercase tracking-widest text-emerald-400">
            Active on Site
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <p className="font-mono text-3xl font-bold text-white">{totalActive}</p>
            <span className="font-mono text-xs text-zinc-500">Mobilized Machines</span>
          </div>
        </div>

        <div className="border border-white/[0.08] bg-zinc-900/40 p-5 rounded-lg">
          <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-400">
            Locked Broker Margin
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <p className="font-mono text-3xl font-bold text-amber-400">
              {money.format(totalProjectedProfit)}
            </p>
            <span className="font-mono text-xs text-zinc-500">Net Profit Spread</span>
          </div>
        </div>
      </div>

      {/* Requests Table Header */}
      <div className="border-b border-white/[0.08] pb-4 mb-6 flex items-center justify-between">
        <div>
          <h2 className="font-mono text-xl font-bold uppercase tracking-tight text-white">
            Incoming Job Inquiries ({items.length})
          </h2>
          <p className="text-xs text-zinc-400 font-mono mt-0.5">
            Review contractor requirements, check candidate suppliers with stock, and deploy equipment.
          </p>
        </div>
        <span className="font-mono text-xs text-zinc-500 uppercase">
          Live Stream Active
        </span>
      </div>

      {/* Requests List */}
      {items.length === 0 ? (
        <div className="border border-dashed border-white/10 p-12 text-center text-zinc-500 font-mono text-sm rounded-xl">
          No dispatch requests logged yet. Submit a test hire request from the homepage!
        </div>
      ) : (
        <div className="space-y-6">
          {items.map((req) => {
            const supplierCost = req.supplier_cost ? Number(req.supplier_cost) : 0;
            const quotePrice = req.quoted_price_to_customer ? Number(req.quoted_price_to_customer) : 0;
            const margin = quotePrice - supplierCost;

            const isPackage = Array.isArray(req.fleet_package) && req.fleet_package.length > 0;
            const totalUnits = isPackage ? req.fleet_package!.reduce((a, b) => a + b.quantity, 0) : 1;

            const machineName = req.machinery_id 
              ? (machineMap.get(req.machinery_id) || "Heavy Equipment") 
              : isPackage 
              ? `Project Package (${totalUnits} Units)` 
              : "Custom Plant Request";

            const hireTypeStr = req.hire_type || "dry";

            // 1. Identify the requested machine & category
            const requestedMachine = machines.find((m) => m.id === req.machinery_id);

            // 2. Filter ONLY plant yards that have this active machine/category in stock
            const matchingSuppliers = allSuppliers.filter((s) => {
              return machines.some((m) => {
                if (!m.is_active || m.supplier_id !== s.id) return false;
                return (
                  m.id === req.machinery_id ||
                  (requestedMachine && m.category_id === requestedMachine.category_id)
                );
              });
            });

            return (
              <div
                key={req.id}
                className="border border-white/[0.08] bg-zinc-900/40 rounded-xl p-6 transition-all hover:border-white/20 space-y-6"
              >
                {/* Top: Client Details vs Profit Metrics */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/[0.06]">
                  {/* Client & Machinery Column */}
                  <div className="space-y-3 max-w-xl">
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={`font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 font-bold rounded ${
                          req.status === "pending"
                            ? "bg-amber-400/20 text-amber-400 border border-amber-400/40"
                            : req.status === "active"
                            ? "bg-emerald-400/20 text-emerald-400 border border-emerald-400/40"
                            : "bg-zinc-800 text-zinc-300 border border-white/10"
                        }`}
                      >
                        {req.status}
                      </span>

                      {isPackage && (
                        <span className="rounded bg-amber-400 text-zinc-950 px-2 py-0.5 font-mono text-[10px] font-bold uppercase flex items-center gap-1">
                          <Layers className="h-3 w-3" />
                          {totalUnits}-Unit Package
                        </span>
                      )}

                      <span className="font-mono text-sm font-bold text-white">
                        {machineName}
                      </span>

                      {!isPackage && (
                        <span className="font-mono text-xs text-amber-400 uppercase">
                          ({hireTypeStr} hire)
                        </span>
                      )}
                    </div>

                    {/* Multi-Machine Package Checklist */}
                    {isPackage && (
                      <div className="rounded-lg border border-amber-400/30 bg-amber-400/10 p-3.5 font-mono text-xs space-y-1.5">
                        <span className="font-bold text-amber-300 uppercase block text-[11px] tracking-wide">
                          Configured Fleet Package Breakdown:
                        </span>
                        <ul className="space-y-1 text-zinc-200">
                          {req.fleet_package!.map((item, idx) => (
                            <li key={idx} className="flex items-center gap-2">
                              <span className="font-bold text-amber-400">{item.quantity}x</span>
                              <span>{item.machineName}</span>
                              <span className="text-[10px] text-zinc-500 uppercase">({item.hireType} hire)</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Site Contact info */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 font-mono text-xs text-zinc-300">
                      <div>
                        <span className="text-zinc-500">Contractor: </span>
                        <strong>{req.site_contact_name || "Anonymous Contractor"}</strong>
                      </div>

                      <div className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 text-amber-400" />
                        <a href={`tel:${req.site_contact_phone || ""}`} className="hover:underline text-white">
                          {req.site_contact_phone || "No Phone"}
                        </a>
                      </div>

                      <div className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 text-zinc-500" />
                        <a href={`mailto:${req.site_contact_email || ""}`} className="hover:underline truncate max-w-[200px]">
                          {req.site_contact_email || "No Email"}
                        </a>
                      </div>

                      <div className="flex items-center gap-2">
                        <MapPin className="h-3.5 w-3.5 text-zinc-500" />
                        <span className="truncate max-w-[220px]">
                          {req.site_address}, {req.site_postcode}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 text-xs font-mono text-zinc-500">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                        {req.start_date || "Immediate"} → {req.end_date ?? "Open-ended"}
                      </span>
                      {req.notes && <span className="italic text-zinc-400">“{req.notes}”</span>}
                    </div>
                  </div>

                  {/* Financials & Edit Action */}
                  <div className="flex flex-row lg:flex-col items-end justify-between lg:justify-center gap-4 border-t lg:border-t-0 lg:border-l border-white/[0.08] lg:pl-6 pt-4 lg:pt-0">
                    <div className="text-right">
                      <span className="font-mono text-[10px] uppercase text-zinc-500 block">
                        Assigned Supplier
                      </span>
                      <p className="font-mono text-xs font-bold text-white">
                        {req.assigned_supplier_name ?? "Not Yet Assigned"}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="font-mono text-[10px] uppercase text-zinc-500 block">
                        Broker Margin
                      </span>
                      <p className={`font-mono text-lg font-bold ${margin > 0 ? "text-emerald-400" : "text-zinc-500"}`}>
                        {quotePrice > 0 ? money.format(margin) : "Unquoted"}
                      </p>
                    </div>

                    {/* Action Drawer & Official Quote Generator */}
                    <div className="flex items-center gap-2">
                      <GenerateQuoteModal
                        request={{
                          id: req.id,
                          site_contact_name: req.site_contact_name || "Contractor",
                          site_contact_phone: req.site_contact_phone || "",
                          site_contact_email: req.site_contact_email || "",
                          site_address: req.site_address,
                          site_postcode: req.site_postcode,
                          start_date: req.start_date,
                          end_date: req.end_date,
                          hire_type: req.hire_type,
                          machinery_id: req.machinery_id,
                          assigned_supplier_name: req.assigned_supplier_name,
                          supplier_cost: req.supplier_cost,
                          quoted_price_to_customer: req.quoted_price_to_customer,
                        }}
                        machineName={machineName}
                        defaultSupplierCost={req.supplier_cost || 0}
                        fleetPackage={req.fleet_package}
                      />

                      <BrokerActionDrawer
                        request={{
                          id: req.id,
                          status: req.status,
                          assigned_supplier_name: req.assigned_supplier_name,
                          supplier_cost: req.supplier_cost,
                          quoted_price_to_customer: req.quoted_price_to_customer,
                          site_contact_name: req.site_contact_name || "Contractor",
                        }}
                        suppliers={matchingSuppliers.length > 0 ? matchingSuppliers : allSuppliers}
                      />
                    </div>
                  </div>
                </div>

                {/* Bottom: Candidate Supplier Dispatch Bar */}
                <div className="rounded-lg border border-white/[0.06] bg-zinc-950/60 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-amber-400 font-bold flex items-center gap-2">
                      <Truck className="h-3.5 w-3.5" />
                      Candidate Plant Yards in Network ({matchingSuppliers.length > 0 ? matchingSuppliers.length : allSuppliers.length})
                    </span>
                    <span className="text-[10px] font-mono text-zinc-500">
                      Masked dispatch inquiries (client info protected)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {(matchingSuppliers.length > 0 ? matchingSuppliers : allSuppliers).slice(0, 2).map((s) => {
                      const contactPhone = s.contact_phone || "";
                      const cleanPhone = contactPhone.replace(/[^0-9]/g, "");

                      const dispatchDetails = isPackage 
                        ? `Multi-Machine Package:\n${req.fleet_package!.map((p) => `• ${p.quantity}x ${p.machineName} (${p.hireType.toUpperCase()})`).join("\n")}`
                        : `Machine: ${machineName}\nHire Type: ${hireTypeStr.toUpperCase()} HIRE`;

                      const whatsappText = encodeURIComponent(
                        `Hi ${s.contact_name || "Team"} (${s.company_name}), PlantGrid Logistics here.\n\nWe have a confirmed site requirement:\n${dispatchDetails}\n- Start Date: ${req.start_date || "ASAP"}\n- Location: ${req.site_postcode || "KZN"}\n\nDo you have capacity in your yard to supply? Please confirm wholesale rate.`
                      );

                      return (
                        <div
                          key={s.id}
                          className="flex items-center justify-between rounded border border-white/5 bg-zinc-900/50 p-3 font-mono text-xs"
                        >
                          <div>
                            <p className="font-bold text-zinc-200">{s.company_name}</p>
                            <p className="text-[10px] text-zinc-500">{s.depot_city || "Yard"} · {s.contact_name || "Dispatch"}</p>
                          </div>

                          <div className="flex items-center gap-2">
                            {contactPhone && (
                              <a
                                href={`tel:${contactPhone}`}
                                className="border border-white/10 hover:border-white px-2.5 py-1 text-[10px] text-zinc-300 rounded transition-colors"
                              >
                                Call Depot
                              </a>
                            )}

                            {cleanPhone && (
                              <a
                                href={`https://wa.me/${cleanPhone}?text=${whatsappText}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500 hover:text-black text-emerald-400 font-bold px-2.5 py-1 text-[10px] rounded transition-colors flex items-center gap-1"
                              >
                                <MessageSquare className="h-3 w-3" />
                                WhatsApp
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Safe Field Extractors & Type Narrowers                              */
/* ------------------------------------------------------------------ */

function text(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function amount(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return null;
}

function rowOf(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null) return null;
  return value as Record<string, unknown>;
}

function toPackageItems(value: unknown): PackageItem[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  return value.map((item) => ({
    machineId: String(item?.machineId || ""),
    machineName: String(item?.machineName || "Equipment Unit"),
    quantity: Number(item?.quantity) || 1,
    hireType: String(item?.hireType || "dry"),
  }));
}

function toHireRow(value: unknown): HireRequestRow | null {
  const row = rowOf(value);
  if (!row || typeof row.id !== "string") return null;
  return {
    id: row.id,
    customer_id: text(row.customer_id),
    machinery_id: text(row.machinery_id),
    hire_type: isHireType(row.hire_type) ? row.hire_type : null,
    start_date: text(row.start_date) ?? "",
    end_date: text(row.end_date),
    site_address: text(row.site_address) ?? "",
    site_postcode: text(row.site_postcode) ?? "",
    site_contact_name: text(row.site_contact_name) ?? "",
    site_contact_phone: text(row.site_contact_phone) ?? "",
    site_contact_email: text(row.site_contact_email) ?? "",
    notes: text(row.notes),
    status: parseHireStatus(row.status),
    assigned_supplier_name: text(row.assigned_supplier_name),
    supplier_cost: amount(row.supplier_cost),
    quoted_price_to_customer: amount(row.quoted_price_to_customer),
    region: text(row.region),
    created_at: text(row.created_at) ?? "",
    fleet_package: toPackageItems(row.fleet_package),
  };
}

function toMachineRow(value: unknown): MachineRow | null {
  const row = rowOf(value);
  if (!row || typeof row.id !== "string") return null;
  return {
    id: row.id,
    name: text(row.name) ?? "Heavy Equipment",
    category_id: text(row.category_id),
    supplier_id: text(row.supplier_id),
    is_active: row.is_active !== false,
    wholesale_daily_rate: amount(row.wholesale_daily_rate),
  };
}

function toSupplierRow(value: unknown): SupplierRow | null {
  const row = rowOf(value);
  if (!row || typeof row.id !== "string" || typeof row.company_name !== "string") return null;
  return {
    id: row.id,
    company_name: row.company_name,
    contact_name: text(row.contact_name) ?? "",
    contact_phone: text(row.contact_phone) ?? "",
    depot_city: text(row.depot_city) ?? "",
    regions: Array.isArray(row.regions)
      ? row.regions.filter((item): item is string => typeof item === "string")
      : [],
  };
}

function AdminSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-28 border border-white/[0.08] bg-zinc-900/40 rounded-lg" />
        ))}
      </div>
      <div className="space-y-4">
        {[1, 2].map((i) => (
          <div key={i} className="h-44 border border-white/[0.08] bg-zinc-900/40 rounded-xl" />
        ))}
      </div>
    </div>
  );
}