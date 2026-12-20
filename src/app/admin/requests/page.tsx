
import { Suspense } from "react";
import { connection } from "next/server";
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Truck,
  Wallet,
  Layers3,
  ArrowUpRight,
} from "lucide-react";

import { createAdminClient } from "@/lib/supabase/admin";
import { enforceRoute } from "@/lib/auth/session";
import GenerateQuoteModal from "@/components/admin/GenerateQuoteModal";
import BrokerActionDrawer from "@/components/admin/BrokerActionDrawer";

import {
  isHireType,
  parseHireStatus,
  type HireStatus,
  type HireType,
} from "@/types/database";

export const metadata = {
  title: "Job Inquiries | PlantGrid Operations",
};

const money = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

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

interface QuotationMarginRow {
  hire_request_id: string;
  status: string;
  payment_status: string | null;
  quotation_items: {
    item_type: string;
    markup_amount: number | string | null;
  }[] | null;
}

export default function AdminRequestsPage() {
  return (
    <main className="mx-auto w-full max-w-[1600px] px-4 pb-12 pt-6 sm:px-6 lg:px-8 lg:pt-9">
      <Suspense fallback={<AdminSkeleton />}>
        <LiveRequestsFeed />
      </Suspense>
    </main>
  );
}

async function LiveRequestsFeed() {
  await connection();
  await enforceRoute("/admin/requests");

  const adminClient = createAdminClient();

  const [reqRes, machRes, suppRes, quoteRes] = await Promise.all([
    adminClient
      .from("hire_requests")
      .select("*")
      .order("created_at", { ascending: false }),

    adminClient
      .from("machinery")
      .select(
        "id, name, category_id, supplier_id, is_active, wholesale_daily_rate"
      ),

    adminClient
      .from("suppliers")
      .select(
        "id, company_name, contact_name, contact_phone, depot_city, regions"
      ),

    adminClient
      .from("quotations")
      .select(`
        hire_request_id,
        status,
        payment_status,
        quotation_items (
          item_type,
          markup_amount
        )
      `),
  ]);

  if (reqRes.error || machRes.error || suppRes.error || quoteRes.error) {
    throw new Error(
      "Unable to load the PlantGrid operations register. Please refresh the page."
    );
  }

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

  const machineMap = new Map<string, string>();

  for (const machine of machines) {
    machineMap.set(machine.id, machine.name);
  }

  const totalPending = items.filter(
    (request) => request.status === "pending"
  ).length;

  const totalActive = items.filter(
    (request) => request.status === "active"
  ).length;

  const totalQuoted = items.filter(
    (request) => request.status === "quoted"
  ).length;

  /*
   * Realised gross margin is calculated only from:
   * 1. Accepted quotations.
   * 2. Payments verified as cleared.
   * 3. Equipment line markup only.
   *
   * quotation_items.markup_amount is already the complete line markup.
   * Do not multiply it by quantity or billable periods again.
   */
  const realisedMarginByRequest = new Map<string, number>();

  let realisedGrossMargin = 0;
  let acceptedAwaitingPayment = 0;

  const quotationRows =
    (quoteRes.data ?? []) as unknown as QuotationMarginRow[];

  for (const quote of quotationRows) {
    if (quote.status !== "accepted") continue;

    if (quote.payment_status === "proof_submitted") {
      acceptedAwaitingPayment += 1;
    }

    if (quote.payment_status !== "verified") continue;

    const equipmentMarkup = (quote.quotation_items ?? [])
      .filter((line) => line.item_type === "equipment")
      .reduce((total, line) => {
        const lineMarkup = Number(line.markup_amount ?? 0);

        return (
          total +
          (Number.isFinite(lineMarkup) ? lineMarkup : 0)
        );
      }, 0);

    realisedGrossMargin += equipmentMarkup;

    const previousMargin =
      realisedMarginByRequest.get(quote.hire_request_id) ?? 0;

    realisedMarginByRequest.set(
      quote.hire_request_id,
      previousMargin + equipmentMarkup
    );
  }

  return (
    <div className="space-y-7 sm:space-y-9">
      {/* PAGE HEADER */}
      <section className="flex flex-col gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Job Inquiries
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
            Manage contractor requirements, coordinate plant availability
            and prepare customer quotations.
          </p>
        </div>
      </section>

      {/* METRICS CAROUSEL */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
            Operations overview
          </p>

          <span className="flex items-center gap-1.5 text-[10px] text-zinc-600">
            Scroll to explore
            <ArrowUpRight className="h-3 w-3 rotate-45" />
          </span>
        </div>

        <div
          className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-4 pr-1"
          style={{ scrollbarWidth: "thin" }}
        >
          <div className="w-[85%] min-w-[270px] max-w-[340px] shrink-0 snap-start sm:w-[45%] lg:w-[32%]">
            <MetricCard
              label="Action required"
              value={String(totalPending)}
              description="Unquoted inquiries"
              icon={Clock3}
              accent="amber"
            />
          </div>

          <div className="w-[85%] min-w-[270px] max-w-[340px] shrink-0 snap-start sm:w-[45%] lg:w-[32%]">
            <MetricCard
              label="Currently on site"
              value={String(totalActive)}
              description="Active hire requests"
              icon={Truck}
              accent="emerald"
            />
          </div>

          <div className="w-[85%] min-w-[270px] max-w-[340px] shrink-0 snap-start sm:w-[45%] lg:w-[32%]">
            <MetricCard
              label="Quotations issued"
              value={String(totalQuoted)}
              description="Awaiting customer action"
              icon={ClipboardList}
              accent="blue"
            />
          </div>

          <div className="w-[85%] min-w-[270px] max-w-[340px] shrink-0 snap-start sm:w-[45%] lg:w-[32%]">
            <MetricCard
              label="Realised gross margin"
              value={money.format(realisedGrossMargin)}
              description="Accepted quotations with verified payment"
              icon={Wallet}
              accent="emerald"
              compact
            />
          </div>

          <div className="w-[85%] min-w-[270px] max-w-[340px] shrink-0 snap-start sm:w-[45%] lg:w-[32%]">
            <MetricCard
              label="Payment verification"
              value={String(acceptedAwaitingPayment)}
              description="Accepted quotations with proof submitted"
              icon={Clock3}
              accent="amber"
            />
          </div>
        </div>
      </section>

      {/* INCOMING REQUIREMENTS HEADER */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white sm:text-xl">
            Incoming requirements
          </h2>

          <p className="mt-1 text-xs text-zinc-500">
            {items.length} {items.length === 1 ? "request" : "requests"} in the
            dispatch register
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <Activity className="h-3.5 w-3.5 text-amber-400" />
          <span>Latest inquiries shown first</span>
        </div>
      </section>

      {/* EMPTY STATE */}
      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/10 bg-zinc-900/20 px-5 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-zinc-900 text-zinc-500">
            <ClipboardList className="h-5 w-5" />
          </div>

          <h3 className="mt-4 text-sm font-semibold text-zinc-200">
            No job inquiries yet
          </h3>

          <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-zinc-500">
            New contractor requirements will appear here when submitted
            through the PlantGrid marketplace.
          </p>
        </div>
      ) : (
        /* JOB INQUIRIES CAROUSEL */
        <div
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-5 pr-1"
          style={{ scrollbarWidth: "thin" }}
        >
          {items.map((req) => {
            const realisedMargin =
              realisedMarginByRequest.get(req.id) ?? 0;

            const hasRealisedMargin =
              realisedMarginByRequest.has(req.id);

            const isPackage =
              Array.isArray(req.fleet_package) &&
              req.fleet_package.length > 0;

            const totalUnits = isPackage
              ? req.fleet_package!.reduce(
                  (total, item) => total + item.quantity,
                  0
                )
              : 1;

            const machineName = req.machinery_id
              ? machineMap.get(req.machinery_id) || "Heavy Equipment"
              : isPackage
                ? `Project package · ${totalUnits} units`
                : "Custom plant request";

            const hireTypeStr = req.hire_type || "dry";

            const requestedMachine = machines.find(
              (machine) => machine.id === req.machinery_id
            );

            const matchingSuppliers = allSuppliers.filter((supplier) => {
              return machines.some((machine) => {
                if (
                  !machine.is_active ||
                  machine.supplier_id !== supplier.id
                ) {
                  return false;
                }

                return (
                  machine.id === req.machinery_id ||
                  (requestedMachine &&
                    machine.category_id === requestedMachine.category_id)
                );
              });
            });

            const candidateSuppliers =
              matchingSuppliers.length > 0
                ? matchingSuppliers
                : allSuppliers;

            return (
              <article
                key={req.id}
                className="w-[92%] min-w-[320px] max-w-[900px] shrink-0 snap-start overflow-hidden rounded-xl border border-white/[0.08] bg-zinc-900/40 transition-colors hover:border-white/[0.14] sm:w-[80%] lg:w-[72%] xl:w-[65%]"
              >
                {/* INQUIRY HEADER */}
                <div className="flex flex-col gap-4 border-b border-white/[0.07] p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={req.status} />

                      {isPackage && (
                        <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/20 bg-amber-400/10 px-2 py-1 text-[10px] font-semibold text-amber-300">
                          <Layers3 className="h-3 w-3" />
                          {totalUnits} unit package
                        </span>
                      )}

                      <span className="font-mono text-[10px] text-zinc-600">
                        #{req.id.slice(0, 8).toUpperCase()}
                      </span>
                    </div>

                    <div>
                      <h3 className="break-words text-base font-semibold text-white sm:text-lg">
                        {machineName}
                      </h3>

                      {!isPackage && (
                        <p className="mt-1 text-xs capitalize text-zinc-500">
                          {hireTypeStr} hire
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-lg border border-white/[0.06] bg-zinc-950/50 p-3 sm:min-w-[300px]">
                    <div className="min-w-0">
                      <p className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
                        Assigned supplier
                      </p>

                      <p className="mt-1 break-words text-xs font-medium text-zinc-200">
                        {req.assigned_supplier_name || "Not assigned"}
                      </p>
                    </div>

                    <div className="min-w-0 border-l border-white/[0.08] pl-3">
                      <p className="text-[9px] font-semibold uppercase tracking-wider text-zinc-500">
                        Realised gross margin
                      </p>

                      <p
                        className={`mt-1 break-words text-sm font-semibold ${
                          hasRealisedMargin
                            ? "text-emerald-400"
                            : "text-zinc-500"
                        }`}
                      >
                        {hasRealisedMargin
                          ? money.format(realisedMargin)
                          : "Not realised"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* INQUIRY DETAILS */}
                <div className="space-y-5 p-4 sm:p-5">
                  {isPackage && (
                    <section className="rounded-lg border border-amber-400/15 bg-amber-400/[0.04] p-3 sm:p-4">
                      <div className="mb-3 flex items-center gap-2">
                        <Package className="h-4 w-4 text-amber-400" />
                        <h4 className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                          Fleet package requirements
                        </h4>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {req.fleet_package!.map((item, index) => (
                          <div
                            key={`${item.machineId}-${index}`}
                            className="flex min-w-0 items-center justify-between gap-3 rounded-md border border-white/[0.05] bg-zinc-950/40 px-3 py-2.5"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="shrink-0 text-xs font-bold text-amber-400">
                                {item.quantity}×
                              </span>

                              <span className="truncate text-xs text-zinc-200">
                                {item.machineName}
                              </span>
                            </div>

                            <span className="shrink-0 text-[9px] uppercase text-zinc-500">
                              {item.hireType} hire
                            </span>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* CONTRACTOR, LOCATION AND HIRE PERIOD */}
                  <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                    <div className="min-w-0">
                      <SectionLabel>Contractor contact</SectionLabel>

                      <p className="mb-3 text-sm font-semibold text-zinc-100">
                        {req.site_contact_name || "Anonymous contractor"}
                      </p>

                      <div className="space-y-2.5">
                        <ContactLink
                          icon={Phone}
                          value={req.site_contact_phone || "No phone provided"}
                          href={
                            req.site_contact_phone
                              ? `tel:${req.site_contact_phone}`
                              : undefined
                          }
                        />

                        <ContactLink
                          icon={Mail}
                          value={req.site_contact_email || "No email provided"}
                          href={
                            req.site_contact_email
                              ? `mailto:${req.site_contact_email}`
                              : undefined
                          }
                        />
                      </div>
                    </div>

                    <div className="min-w-0">
                      <SectionLabel>Project location</SectionLabel>

                      <div className="flex items-start gap-2.5">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />

                        <div className="min-w-0">
                          <p className="break-words text-xs leading-5 text-zinc-200">
                            {req.site_address || "Site address not provided"}
                          </p>

                          {req.site_postcode && (
                            <p className="mt-1 text-xs text-zinc-500">
                              {req.site_postcode}
                            </p>
                          )}

                          {req.region && (
                            <p className="mt-1 text-[10px] uppercase tracking-wider text-zinc-600">
                              {req.region}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="min-w-0">
                      <SectionLabel>Required hire period</SectionLabel>

                      <div className="flex items-start gap-2.5">
                        <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />

                        <div>
                          <p className="text-xs text-zinc-200">
                            {formatDate(req.start_date)}
                          </p>

                          <p className="mt-1 text-[10px] text-zinc-500">
                            to{" "}
                            {req.end_date
                              ? formatDate(req.end_date)
                              : "Open-ended"}
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* CONTRACTOR NOTES */}
                  {req.notes && (
                    <section className="rounded-lg border border-white/[0.06] bg-zinc-950/40 p-3 sm:p-4">
                      <div className="mb-2 flex items-center gap-2">
                        <MessageCircleIcon />
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                          Contractor notes
                        </span>
                      </div>

                      <p className="whitespace-pre-wrap break-words text-xs leading-5 text-zinc-300">
                        {req.notes}
                      </p>
                    </section>
                  )}

                  {/* REQUEST MANAGEMENT */}
                  <section className="border-t border-white/[0.07] pt-5">
                    <div className="mb-3">
                      <h4 className="text-xs font-semibold text-white">
                        Request management
                      </h4>

                      <p className="mt-1 text-[10px] text-zinc-500">
                        Prepare a customer quotation or update supplier
                        allocation and request status.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <GenerateQuoteModal
                        request={{
                          id: req.id,
                          site_contact_name:
                            req.site_contact_name || "Contractor",
                          site_contact_phone: req.site_contact_phone || "",
                          site_contact_email: req.site_contact_email || "",
                          site_address: req.site_address,
                          site_postcode: req.site_postcode,
                          start_date: req.start_date,
                          end_date: req.end_date,
                          hire_type: req.hire_type,
                          machinery_id: req.machinery_id,
                          assigned_supplier_name:
                            req.assigned_supplier_name,
                          supplier_cost: req.supplier_cost,
                          quoted_price_to_customer:
                            req.quoted_price_to_customer,
                        }}
                        machineName={machineName}
                        defaultSupplierCost={req.supplier_cost || 0}
                        fleetPackage={req.fleet_package}
                      />

                      <BrokerActionDrawer
                        request={{
                          id: req.id,
                          status: req.status,
                          assigned_supplier_name:
                            req.assigned_supplier_name,
                          supplier_cost: req.supplier_cost,
                          quoted_price_to_customer:
                            req.quoted_price_to_customer,
                          site_contact_name:
                            req.site_contact_name || "Contractor",
                        }}
                        suppliers={
                          matchingSuppliers.length > 0
                            ? matchingSuppliers
                            : allSuppliers
                        }
                      />
                    </div>
                  </section>
                </div>

                {/* CANDIDATE PLANT YARDS */}
                <div className="border-t border-white/[0.07] bg-zinc-950/30 p-4 sm:p-5">
                  <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2">
                      <Truck className="h-4 w-4 text-amber-400" />

                      <h4 className="text-xs font-semibold text-zinc-200">
                        Candidate plant yards
                      </h4>

                      <span className="rounded-md border border-white/10 bg-zinc-900 px-2 py-0.5 text-[10px] text-zinc-400">
                        {candidateSuppliers.length}
                      </span>
                    </div>

                    <span className="text-[10px] text-zinc-600">
                      Supplier details are internal to PlantGrid
                    </span>
                  </div>

                  {candidateSuppliers.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-white/10 px-4 py-6 text-center">
                      <p className="text-xs text-zinc-500">
                        No supplier records are currently available.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                      {candidateSuppliers.slice(0, 2).map((supplier) => {
                        const contactPhone = supplier.contact_phone || "";
                        const cleanPhone = contactPhone.replace(/[^0-9]/g, "");

                        const dispatchDetails = isPackage
                          ? `Multi-Machine Package:\n${req.fleet_package!
                              .map(
                                (item) =>
                                  `• ${item.quantity}x ${item.machineName} (${item.hireType.toUpperCase()})`
                              )
                              .join("\n")}`
                          : `Machine: ${machineName}\nHire Type: ${hireTypeStr.toUpperCase()} HIRE`;

                        const whatsappText = encodeURIComponent(
                          `Hi ${supplier.contact_name || "Team"} (${supplier.company_name}), PlantGrid Logistics here.\n\nWe have a site requirement:\n${dispatchDetails}\n- Start Date: ${req.start_date || "ASAP"}\n- Location: ${req.site_postcode || req.region || "To be confirmed"}\n\nDo you have capacity to supply? Please confirm availability and your wholesale rate.`
                        );

                        return (
                          <div
                            key={supplier.id}
                            className="flex flex-col gap-3 rounded-lg border border-white/[0.07] bg-zinc-900/60 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4"
                          >
                            <div className="min-w-0">
                              <p className="break-words text-xs font-semibold text-zinc-100">
                                {supplier.company_name}
                              </p>

                              <p className="mt-1 text-[10px] text-zinc-500">
                                {supplier.depot_city ||
                                  "Depot location unavailable"}
                                {supplier.contact_name
                                  ? ` · ${supplier.contact_name}`
                                  : ""}
                              </p>
                            </div>

                            <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
                              {contactPhone && (
                                <a
                                  href={`tel:${contactPhone}`}
                                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md border border-white/10 px-3 text-[10px] font-semibold text-zinc-300 transition hover:border-white/30 hover:bg-white/5"
                                >
                                  <Phone className="h-3 w-3" />
                                  Call
                                </a>
                              )}

                              {cleanPhone && (
                                <a
                                  href={`https://wa.me/${cleanPhone}?text=${whatsappText}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md border border-emerald-500/20 bg-emerald-500/[0.07] px-3 text-[10px] font-semibold text-emerald-400 transition hover:bg-emerald-500/15"
                                >
                                  <MessageCircle className="h-3 w-3" />
                                  WhatsApp
                                  <ArrowUpRight className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {candidateSuppliers.length > 2 && (
                    <p className="mt-3 text-[10px] text-zinc-600">
                      Showing 2 of {candidateSuppliers.length} candidate yards.
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* FOOTER */}
      <div className="border-t border-white/[0.07] pt-5 text-center">
        <p className="text-[10px] text-zinc-600">
          PlantGrid Operations Desk · Internal dispatch information
        </p>
      </div>
    </div>
  );
}

function MetricCard({
  label,
  value,
  description,
  icon: Icon,
  accent,
  compact = false,
}: {
  label: string;
  value: string;
  description: string;
  icon: React.ElementType;
  accent: "amber" | "emerald" | "blue" | "neutral";
  compact?: boolean;
}) {
  const accents = {
    amber: "text-amber-400 bg-amber-400/10",
    emerald: "text-emerald-400 bg-emerald-400/10",
    blue: "text-blue-400 bg-blue-400/10",
    neutral: "text-zinc-300 bg-zinc-700/40",
  };

  return (
    <div className="flex h-full min-h-[132px] min-w-0 flex-col justify-between rounded-xl border border-white/[0.08] bg-zinc-900/40 p-4 transition-colors hover:border-white/[0.14] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            {label}
          </p>

          <p
            className={`mt-3 break-words font-mono font-semibold tracking-tight text-white ${
              compact ? "text-xl sm:text-2xl" : "text-3xl"
            }`}
          >
            {value}
          </p>
        </div>

        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${accents[accent]}`}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>

      <p className="mt-3 text-[10px] leading-4 text-zinc-500">
        {description}
      </p>
    </div>
  );
}

function StatusBadge({ status }: { status: HireStatus }) {
  const styles: Record<string, string> = {
    pending: "border-amber-400/20 bg-amber-400/10 text-amber-300",
    sourcing: "border-blue-400/20 bg-blue-400/10 text-blue-300",
    quoted: "border-violet-400/20 bg-violet-400/10 text-violet-300",
    confirmed: "border-cyan-400/20 bg-cyan-400/10 text-cyan-300",
    active: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
    off_hired: "border-zinc-500/20 bg-zinc-500/10 text-zinc-400",
    cancelled: "border-red-400/20 bg-red-400/10 text-red-300",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider ${
        styles[status] || "border-white/10 bg-zinc-800 text-zinc-300"
      }`}
    >
      {status === "active" ? (
        <CheckCircle2 className="h-3 w-3" />
      ) : (
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
      )}

      {status.replace("_", " ")}
    </span>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-3 text-[9px] font-semibold uppercase tracking-[0.16em] text-zinc-500">
      {children}
    </p>
  );
}

function ContactLink({
  icon: Icon,
  value,
  href,
}: {
  icon: React.ElementType;
  value: string;
  href?: string;
}) {
  const content = (
    <>
      <Icon className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
      <span className="min-w-0 break-all text-xs text-zinc-300">
        {value}
      </span>
    </>
  );

  if (!href) {
    return <div className="flex items-start gap-2">{content}</div>;
  }

  return (
    <a
      href={href}
      className="flex min-w-0 items-start gap-2 transition hover:text-amber-400"
    >
      {content}
    </a>
  );
}

function MessageCircleIcon() {
  return <MessageCircle className="h-3.5 w-3.5 text-zinc-500" />;
}

function formatDate(value: string | null | undefined) {
  if (!value) return "Not specified";

  const date = new Date(`${value.slice(0, 10)}T12:00:00`);

  if (Number.isNaN(date.getTime())) return "Not specified";

  return date.toLocaleDateString("en-ZA", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Johannesburg",
  });
}

function text(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function amount(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;

  if (
    typeof value === "string" &&
    value.trim() &&
    Number.isFinite(Number(value))
  ) {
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

  if (
    !row ||
    typeof row.id !== "string" ||
    typeof row.company_name !== "string"
  ) {
    return null;
  }

  return {
    id: row.id,
    company_name: row.company_name,
    contact_name: text(row.contact_name) ?? "",
    contact_phone: text(row.contact_phone) ?? "",
    depot_city: text(row.depot_city) ?? "",
    regions: Array.isArray(row.regions)
      ? row.regions.filter(
          (item): item is string => typeof item === "string"
        )
      : [],
  };
}

function AdminSkeleton() {
  return (
    <div className="animate-pulse space-y-7">
      <div className="space-y-3 border-b border-white/10 pb-6">
        <div className="h-3 w-32 rounded bg-zinc-800" />
        <div className="h-8 w-64 rounded bg-zinc-800" />
        <div className="h-4 w-full max-w-lg rounded bg-zinc-800" />
      </div>

      {/* CAROUSEL SKELETON */}
      <div
        className="flex gap-3 overflow-hidden"
      >
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-32 w-[280px] shrink-0 rounded-xl border border-white/[0.08] bg-zinc-900/40"
          />
        ))}
      </div>

      {/* INQUIRY CARD SKELETON */}
      <div className="flex gap-4 overflow-hidden">
        {[1, 2].map((item) => (
          <div
            key={item}
            className="h-72 w-[600px] shrink-0 rounded-xl border border-white/[0.08] bg-zinc-900/40"
          />
        ))}
      </div>
    </div>
  );
}
