"use client";

import { useState } from "react";

export default function PrintQuotationButton({
  quotationId,
}: {
  quotationId: string;
}) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  async function downloadQuotation() {
    if (downloading) return;

    setDownloading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/admin/quotations/${encodeURIComponent(quotationId)}/pdf`,
        {
          method: "GET",
          cache: "no-store",
        }
      );

      if (!response.ok) {
        const result = await response.json().catch(() => null);
        throw new Error(
          result?.error || "Unable to generate the quotation PDF."
        );
      }

      const blob = await response.blob();

      if (!blob.size) {
        throw new Error("The generated PDF is empty.");
      }

      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");

      const contentDisposition = response.headers.get(
        "Content-Disposition"
      );

      const filenameMatch = contentDisposition?.match(
        /filename="?([^"]+)"?/i
      );

      link.href = objectUrl;
      link.download =
        filenameMatch?.[1] || `PlantGrid-Quotation-${quotationId}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(objectUrl);
      }, 1000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while downloading the PDF."
      );
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={downloadQuotation}
        disabled={downloading}
        className="inline-flex h-10 items-center justify-center rounded-md bg-amber-400 px-5 text-xs font-bold text-zinc-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {downloading ? "Generating PDF..." : "Download quotation PDF"}
      </button>

      {error && (
        <p className="max-w-xs text-xs text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}