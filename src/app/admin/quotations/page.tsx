
// src/app/admin/quotations/page.tsx

import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { getQuotationsForAdmin } from "./actions";

const currency = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
});

function formatDate(value: string | null) {
  if (!value) return "—";

  return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString(
    "en-ZA",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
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

// Page shell: allows Next.js to prerender the static structure.
export default function QuotationsPage() {
  return (
    <Suspense fallback={<QuotationsLoading />}>
      <QuotationsContent />
    </Suspense>
  );
}

// Request-dependent content: runs inside Suspense.
async function QuotationsContent() {
  await connection();

  const result = await getQuotationsForAdmin();

  if (!result.ok) {
    return (
      <main className="min-h-screen bg-zinc-950 p-6 text-white">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-2xl font-semibold">Quotations</h1>
          <p className="mt-4 text-sm text-red-300">{result.error}</p>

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

  const quotations = result.quotations;

  const draftCount = quotations.filter(
    (quote) => quote.status === "draft"
  ).length;

  const issuedCount = quotations.filter(
    (quote) => quote.status === "issued"
  ).length;

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-8 text-white sm:px-6">
      <div className="mx-auto max-w-7xl space-y-7">

        {/* Page heading */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">
              PlantGrid Dispatch
            </p>

            <h1 className="mt-2 text-2xl font-semibold tracking-tight">
              Quotations
            </h1>

            <p className="mt-1 text-sm text-zinc-400">
              Review and manage customer quotations.
            </p>
          </div>

          <Link
            href="/admin/requests"
            className="inline-flex h-10 items-center justify-center rounded-md border border-white/10 px-4 text-sm font-medium text-zinc-200 transition hover:bg-white/5"
          >
            Back to hire requests
          </Link>
        </div>

        {/* Summary metrics */}
        <div className="grid gap-3 sm:grid-cols-3">
          <Metric label="All quotations" value={quotations.length} />

          <Metric
            label="Drafts awaiting review"
            value={draftCount}
          />

          <Metric
            label="Issued quotations"
            value={issuedCount}
          />
        </div>

        {/* Quotation register */}
        <section className="overflow-hidden rounded-xl border border-white/10 bg-zinc-900/30">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold">
                Quotation register
              </h2>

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
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="border-b border-white/10 bg-white/[0.025] text-[10px] uppercase tracking-wider text-zinc-500">
                  <tr>
                    <th className="px-5 py-3 font-medium">
                      Reference
                    </th>

                    <th className="px-5 py-3 font-medium">
                      Customer
                    </th>

                    <th className="px-5 py-3 font-medium">
                      Hire period
                    </th>

                    <th className="px-5 py-3 font-medium">
                      Total
                    </th>

                    <th className="px-5 py-3 font-medium">
                      Valid until
                    </th>

                    <th className="px-5 py-3 font-medium">
                      Status
                    </th>

                    <th className="px-5 py-3 text-right font-medium">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-white/[0.06]">
                  {quotations.map((quote) => (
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
                        {formatDate(quote.start_date)}

                        <span className="mx-1 text-zinc-600">
                          to
                        </span>

                        {formatDate(quote.end_date)}
                      </td>

                      <td className="px-5 py-4 font-semibold tabular-nums text-zinc-200">
                        {currency.format(
                          Number(quote.total_incl_vat || 0)
                        )}
                      </td>

                      <td className="px-5 py-4 text-xs text-zinc-400">
                        {formatDate(quote.validity_date)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold capitalize ${statusClass(
                            quote.status
                          )}`}
                        >
                          {quote.status}
                        </span>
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
      </div>
    </main>
  );
}

// Loading state
function QuotationsLoading() {
  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-8 text-white sm:px-6">
      <div className="mx-auto max-w-7xl animate-pulse space-y-7">
        <div className="space-y-3">
          <div className="h-3 w-40 rounded bg-zinc-800" />
          <div className="h-8 w-56 rounded bg-zinc-800" />
          <div className="h-4 w-72 rounded bg-zinc-900" />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((item) => (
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

// Metric component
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
