
// src/app/admin/quotations/[id]/page.tsx

import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";

import { getQuotationForAdmin } from "../actions";
import QuotationDocument from "../QuotationDocument";
import MarkQuotationIssuedButton from "./MarkQuotationIssuedButton";

interface QuotationReviewPageProps {
  params: Promise<{ id: string }>;
}

export default function QuotationReviewPage({
  params,
}: QuotationReviewPageProps) {
  return (
    <Suspense fallback={<QuotationLoading />}>
      <QuotationReviewContent params={params} />
    </Suspense>
  );
}

async function QuotationReviewContent({
  params,
}: QuotationReviewPageProps) {
  await connection();

  const { id } = await params;

  const result = await getQuotationForAdmin(id);

  if (!result.ok) {
    if (result.error === "The quotation could not be found.") {
      notFound();
    }

    return (
      <main className="min-h-screen bg-[#09090b] p-6 text-zinc-100">
        <div className="mx-auto max-w-3xl rounded-xl border border-red-500/20 bg-red-500/5 p-6">
          <h1 className="text-lg font-semibold text-white">
            Unable to load quotation
          </h1>

          <p className="mt-2 text-sm text-red-300">{result.error}</p>

          <Link
            href="/admin/quotations"
            className="mt-5 inline-flex text-sm text-amber-400 hover:text-amber-300"
          >
            ← Back to quotations
          </Link>
        </div>
      </main>
    );
  }

  const quotation = result.quotation;

  const isDraft = quotation.status === "draft";
  const isIssued = quotation.status === "issued";

  return (
    <main className="min-h-screen bg-[#09090b] px-4 py-6 text-zinc-100 sm:px-6 lg:px-8">
      {/* Page controls */}
      <div className="no-print mx-auto mb-6 flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/admin/quotations"
            className="text-xs font-mono text-zinc-500 hover:text-amber-400"
          >
            ← QUOTATION REGISTER
          </Link>

          <h1 className="mt-2 text-xl font-semibold text-white">
            {quotation.quote_number}
          </h1>

          <p className="mt-1 text-xs text-zinc-500">
            Revision {quotation.revision}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/quotations"
            className="rounded-lg border border-white/10 px-4 py-2.5 text-xs font-medium text-zinc-300 hover:bg-white/5"
          >
            Back to register
          </Link>

          <Link
            href={`/admin/quotations/${quotation.id}/print`}
            className="rounded-lg border border-white/10 px-4 py-2.5 text-xs font-medium text-zinc-300 hover:bg-white/5"
          >
            Print view
          </Link>

          {isDraft && (
            <MarkQuotationIssuedButton quotationId={quotation.id} />
          )}
        </div>
      </div>

      {/* Draft status notice */}
      {isDraft && (
        <div className="no-print mx-auto mb-6 max-w-5xl rounded-lg border border-amber-400/20 bg-amber-400/5 p-4">
          <p className="text-sm font-semibold text-amber-300">
            Draft quotation · Not yet issued
          </p>

          <p className="mt-1 text-xs leading-relaxed text-zinc-400">
            Review the quotation carefully and download or print the PDF.
            Once you have manually sent it to the customer, return here and
            select Mark as issued.
          </p>
        </div>
      )}

      {/* Issued status notice */}
      {isIssued && (
        <div className="no-print mx-auto mb-6 max-w-5xl rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4">
          <p className="text-sm font-semibold text-emerald-300">
            Quotation issued
          </p>

          <p className="mt-1 text-xs text-zinc-400">
            This quotation has been recorded as issued.
          </p>
        </div>
      )}

      {/* Other status notice */}
      {!isDraft && !isIssued && (
        <div className="no-print mx-auto mb-6 max-w-5xl rounded-lg border border-white/10 bg-zinc-900 p-4">
          <p className="text-sm font-semibold text-zinc-200">
            Quotation status: {quotation.status}
          </p>
        </div>
      )}

      {/* Quotation document */}
      <QuotationDocument quotation={quotation} />
    </main>
  );
}

function QuotationLoading() {
  return (
    <main className="min-h-screen bg-[#09090b] p-6 text-zinc-100">
      <div className="mx-auto max-w-5xl animate-pulse">
        <div className="mb-6 h-5 w-48 rounded bg-zinc-800" />
        <div className="mx-auto min-h-[700px] max-w-[800px] rounded-lg bg-white/5" />
      </div>
    </main>
  );
}
