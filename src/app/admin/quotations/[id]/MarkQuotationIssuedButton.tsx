"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { markQuotationAsIssued } from "../actions";

export default function MarkQuotationIssuedButton({
  quotationId,
}: {
  quotationId: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function markAsIssued() {
    const confirmed = window.confirm(
      "Have you already sent this quotation to the customer? Only continue if the PDF has been sent."
    );

    if (!confirmed) return;

    setError("");

    startTransition(async () => {
      const result = await markQuotationAsIssued(quotationId);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      router.refresh();
    });
  }

  return (
    <div className="no-print">
      <button
        type="button"
        onClick={markAsIssued}
        disabled={isPending}
        className="inline-flex h-10 items-center justify-center rounded-md border border-emerald-500/30 bg-emerald-500/10 px-4 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isPending ? "Updating..." : "Mark as issued"}
      </button>

      {error && (
        <p className="mt-2 max-w-xs text-xs text-red-300">{error}</p>
      )}
    </div>
  );
}