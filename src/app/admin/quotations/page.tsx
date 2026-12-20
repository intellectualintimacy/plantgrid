
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { enforceRoute } from "@/lib/auth/session";

const currency = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  maximumFractionDigits: 0,
});

interface QuotationRow {
  id: string;
  quote_number: string;
  revision: number;
  status: string;
  customer_name: string;
  customer_email: string;
  start_date: string;
  end_date: string;
  total_incl_vat: number | string | null;
  validity_date: string;
  created_at: string;
  accepted_at: string | null;
  acceptance_channel: string | null;
  payment_status: string;
  payment_proof_submitted_at: string | null;
  payment_verified_at: string | null;
}

function formatDate(value: string | null | undefined) {
  if (!value) return "—";

  const date = new Date(`${value.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-ZA", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Johannesburg",
  });
}

function statusClass(status: string) {
  switch (status) {
    case "draft":
      return "border-amber-500/30 bg-amber-500/10 text-amber-300";
    case "issued":
      return "border-blue-500/30 bg-blue-500/10 text-blue-300";
    case "accepted":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
    case "declined":
      return "border-red-500/30 bg-red-500/10 text-red-300";
    case "expired":
      return "border-zinc-500/30 bg-zinc-500/10 text-zinc-400";
    case "superseded":
      return "border-purple-500/30 bg-purple-500/10 text-purple-300";
    default:
      return "border-white/10 bg-white/5 text-zinc-400";
  }
}

function paymentClass(status: string) {
  switch (status) {
    case "verified":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
    case "proof_submitted":
      return "border-amber-500/30 bg-amber-500/10 text-amber-300";
    case "rejected":
      return "border-red-500/30 bg-red-500/10 text-red-300";
    default:
      return "border-zinc-500/30 bg-zinc-500/10 text-zinc-400";
  }
}

function paymentLabel(status: string) {
  switch (status) {
    case "proof_submitted":
      return "Proof submitted";
    case "verified":
      return "Verified";
    case "rejected":
      return "Proof rejected";
    default:
      return "Unpaid";
  }
}

export default function QuotationsPage() {
  return (
    <Suspense fallback={<QuotationsLoading />}>
      <QuotationsContent />
    </Suspense>
  );
}

async function QuotationsContent() {
  await connection();
  await enforceRoute("/admin/quotations");

  const adminClient = createAdminClient();

  const { data, error } = await adminClient
    .from("quotations")
    .select(`
      id,
      quote_number,
      revision,
      status,
      customer_name,
      customer_email,
      start_date,
      end_date,
      total_incl_vat,
      validity_date,
      created_at,
      accepted_at,
      acceptance_channel,
      payment_status,
      payment_proof_submitted_at,
      payment_verified_at
    `)
    .order("created_at", { ascending: false });

  if (error) {
    return (
      <main className="min-h-screen bg-zinc-950 p-6 text-white">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-2xl font-semibold">Quotations</h1>
          <p className="mt-4 text-sm text-red-300">
            Unable to load quotations: {error.message}
          </p>
          <Link
            href="/admin/requests"
            className="mt-5 inline-flex text-sm text-amber-400 hover:text-amber-300"
          >
            Back to hire requests
          </Link>
        </div>
      </main>
    );
  }

  const quotations = (data ?? []) as QuotationRow[];

  const draftCount = quotations.filter(q => q.status === "draft").length;
  const issuedCount = quotations.filter(q => q.status === "issued").length;
  const acceptedCount = quotations.filter(q => q.status === "accepted").length;

  const awaitingPaymentCount = quotations.filter(
    q => q.status === "accepted" && q.payment_status === "proof_submitted"
  ).length;

  const verifiedPaymentCount = quotations.filter(
    q => q.status === "accepted" && q.payment_status === "verified"
  ).length;

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-8 text-white sm:px-6">
      <div className="mx-auto max-w-7xl space-y-7">
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
              PlantGrid Dispatch
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">
              Quotations
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              Manage customer quotations, acceptance and payment verification.
            </p>
          </div>

          <Link
            href="/admin/requests"
            className="inline-flex h-10 items-center justify-center rounded-md border border-white/10 px-4 text-sm font-medium text-zinc-200 transition hover:bg-white/5"
          >
            Back to hire requests
          </Link>
        </section>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <Metric label="All quotations" value={quotations.length} />
          <Metric label="Drafts awaiting review" value={draftCount} />
          <Metric label="Issued quotations" value={issuedCount} />
          <Metric label="Accepted quotations" value={acceptedCount} />
          <Metric
            label="Awaiting payment verification"
            value={awaitingPaymentCount}
          />
        </section>

        <section className="overflow-hidden rounded-xl border border-white/10 bg-zinc-900/30">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold">Quotation register</h2>
              <p className="mt-1 text-xs text-zinc-500">
                Newest quotations appear first.
              </p>
            </div>
            <span className="text-xs tabular-nums text-zinc-500">
              {quotations.length} records
            </span>
          </div>

          {quotations.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <p className="text-sm font-medium text-zinc-300">
                No quotations have been created yet.
              </p>
              <p className="mt-2 text-xs text-zinc-500">
                Create a quotation from a hire request in the dispatch desk.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px] text-left text-sm">
                <thead className="border-b border-white/10 bg-white/[0.025] text-[10px] uppercase tracking-wider text-zinc-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">Reference</th>
                    <th className="px-5 py-3 font-medium">Customer</th>
                    <th className="px-5 py-3 font-medium">Hire period</th>
                    <th className="px-5 py-3 font-medium">Total</th>
                    <th className="px-5 py-3 font-medium">Valid until</th>
                    <th className="px-5 py-3 font-medium">Quotation status</th>
                    <th className="px-5 py-3 font-medium">Payment status</th>
                    <th className="px-5 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/[0.06]">
                  {quotations.map(quote => (
                    <tr
                      key={quote.id}
                      className="transition hover:bg-white/[0.025]"
                    >
                      <td className="px-5 py-4">
                        <p className="font-semibold text-white">
                          {quote.quote_number}
                        </p>
                        <p className="mt-1 text-[10px] text-zinc-500">
                          Revision {quote.revision}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-zinc-200">
                          {quote.customer_name}
                        </p>
                        <p className="mt-1 text-xs text-zinc-500">
                          {quote.customer_email}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-xs text-zinc-400">
                        {formatDate(quote.start_date)} to {formatDate(quote.end_date)}
                      </td>

                      <td className="px-5 py-4 font-semibold tabular-nums text-zinc-200">
                        {currency.format(Number(quote.total_incl_vat || 0))}
                      </td>

                      <td className="px-5 py-4 text-xs text-zinc-400">
                        {formatDate(quote.validity_date)}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-col items-start gap-1.5">
                          <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold capitalize ${statusClass(quote.status)}`}>
                            {quote.status}
                          </span>

                          {quote.status === "accepted" && quote.acceptance_channel && (
                            <span className="text-[10px] text-zinc-500">
                              Accepted via {quote.acceptance_channel}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold ${paymentClass(quote.payment_status || "unpaid")}`}>
                          {paymentLabel(quote.payment_status || "unpaid")}
                        </span>

                        {quote.payment_verified_at && (
                          <p className="mt-1 text-[10px] text-zinc-500">
                            Verified {formatDate(quote.payment_verified_at)}
                          </p>
                        )}

                        {quote.payment_proof_submitted_at &&
                          quote.payment_status === "proof_submitted" && (
                            <p className="mt-1 text-[10px] text-zinc-500">
                              Submitted {formatDate(quote.payment_proof_submitted_at)}
                            </p>
                          )}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <Link
                          href={`/admin/quotations/${quote.id}`}
                          className="text-xs font-semibold text-amber-400 hover:text-amber-300"
                        >
                          Review quotation
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="flex flex-wrap justify-between gap-2 text-[10px] text-zinc-600">
          <p>
            {verifiedPaymentCount} accepted quotations with verified payment.
          </p>
          <p>
            Proof of payment is not treated as cleared funds until verified.
          </p>
        </div>
      </div>
    </main>
  );
}

function QuotationsLoading() {
  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-8 text-white sm:px-6">
      <div className="mx-auto max-w-7xl animate-pulse space-y-7">
        <div className="space-y-3">
          <div className="h-3 w-40 rounded bg-zinc-800" />
          <div className="h-8 w-56 rounded bg-zinc-800" />
          <div className="h-4 w-72 rounded bg-zinc-900" />
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {[1, 2, 3, 4, 5].map(item => (
            <div
              key={item}
              className="h-24 rounded-xl border border-white/10 bg-zinc-900/40"
            />
          ))}
        </div>

        <div className="h-80 rounded-xl border border-white/10 bg-zinc-900/40" />
      </div>
    </main>
  );
}

function Metric({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-zinc-900/40 p-4">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-white">
        {value}
      </p>
    </div>
  );
}
