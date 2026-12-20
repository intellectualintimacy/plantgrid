
// src/app/admin/quotations/[id]/print/page.tsx

import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";

import { getQuotationForAdmin } from "../../actions";
import QuotationDocument from "../../QuotationDocument";
import PrintQuotationButton from "./PrintQuotationButton";

interface PrintQuotationPageProps {
  params: Promise<{ id: string }>;
}

// Static page shell with Suspense boundary.
export default function PrintQuotationPage({
  params,
}: PrintQuotationPageProps) {
  return (
    <Suspense fallback={<PrintQuotationLoading />}>
      <PrintQuotationContent params={params} />
    </Suspense>
  );
}

// Request-dependent quotation loading.
async function PrintQuotationContent({
  params,
}: PrintQuotationPageProps) {
  await connection();

  const { id } = await params;

  const result = await getQuotationForAdmin(id);

  if (!result.ok) {
    if (result.error === "The quotation could not be found.") {
      notFound();
    }

    return (
      <main className="min-h-screen bg-zinc-950 p-6 text-white">
        <div className="mx-auto max-w-3xl rounded-xl border border-red-500/20 bg-red-500/5 p-6">
          <h1 className="text-lg font-semibold">
            Unable to load quotation
          </h1>

          <p className="mt-2 text-sm text-red-300">
            {result.error}
          </p>

          <Link
            href="/admin/quotations"
            className="mt-5 inline-flex text-sm text-amber-400 hover:text-amber-300"
          >
            Back to quotations
          </Link>
        </div>
      </main>
    );
  }

  const quotation = result.quotation;

  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-6 text-white sm:px-6">

      {/* Print controls - hidden when printing */}
      <div className="no-print mx-auto mb-6 flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href={`/admin/quotations/${quotation.id}`}
            className="text-xs font-mono text-zinc-500 hover:text-amber-400"
          >
            ← BACK TO QUOTATION
          </Link>

          <h1 className="mt-2 text-lg font-semibold">
            Print quotation
          </h1>

          <p className="mt-1 text-xs text-zinc-500">
            {quotation.quote_number} · Revision {quotation.revision}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/admin/quotations/${quotation.id}`}
            className="rounded-lg border border-white/10 px-4 py-2.5 text-xs font-medium text-zinc-300 hover:bg-white/5"
          >
            Back to review
          </Link>

          <PrintQuotationButton quotationId={quotation.id} />
        </div>
      </div>

      {/* Draft warning */}
      {quotation.status === "draft" && (
        <div className="no-print mx-auto mb-5 max-w-5xl rounded-lg border border-amber-400/20 bg-amber-400/5 p-4">
          <p className="text-sm font-semibold text-amber-300">
            Draft quotation
          </p>

          <p className="mt-1 text-xs text-zinc-400">
            This quotation has not yet been issued. Review it before
            sending it to the customer.
          </p>
        </div>
      )}

      {/* Quotation document */}
      <QuotationDocument quotation={quotation} />
    </main>
  );
}

// Loading placeholder.
function PrintQuotationLoading() {
  return (
    <main className="min-h-screen bg-zinc-950 p-6">
      <div className="mx-auto max-w-5xl animate-pulse space-y-6">
        <div className="h-8 w-64 rounded bg-zinc-800" />

        <div className="mx-auto min-h-[700px] max-w-[800px] rounded-lg bg-white/5" />
      </div>
    </main>
  );
}
