
import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";

import { getQuotationForAdmin } from "@/app/admin/quotations/actions";
import QuotationPdf from "@/app/admin/quotations/QuotationPdf";
import React from "react";

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function fetchAsDataUrl(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { cache: "no-store" });

    if (!response.ok) return null;

    const contentType =
      response.headers.get("content-type") || "application/octet-stream";

    if (!contentType.startsWith("image/")) return null;

    const arrayBuffer = await response.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString("base64");

    return `data:${contentType};base64,${base64}`;
  } catch {
    return null;
  }
}

export async function GET(
  request: Request,
  { params }: RouteContext
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { error: "A quotation ID is required." },
        { status: 400 }
      );
    }

    const result = await getQuotationForAdmin(id);

    if (!result.ok) {
      const status =
        result.error === "The quotation could not be found." ? 404 : 403;

      return NextResponse.json(
        { error: result.error },
        { status }
      );
    }

    const quotation = result.quotation;
    const origin = new URL(request.url).origin;

    const [logoDataUrl, signatureDataUrl] = await Promise.all([
      fetchAsDataUrl(`${origin}/PlantGrid_Logo.png`),
      quotation.signature_url
        ? fetchAsDataUrl(quotation.signature_url)
        : Promise.resolve(null),
    ]);

    const pdfElement = React.createElement(QuotationPdf, {
        quotation,
        logoDataUrl,
        signatureDataUrl,
    }) as React.ReactElement<import("@react-pdf/renderer").DocumentProps>;

    const pdfBuffer = await renderToBuffer(pdfElement);

    const safeQuoteNumber = quotation.quote_number.replace(
      /[^a-zA-Z0-9_-]/g,
      "-"
    );

    const filename = `${safeQuoteNumber}-R${quotation.revision}.pdf`;

    return new Response(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Quotation PDF generation failed:", error);

    return NextResponse.json(
      { error: "The quotation PDF could not be generated." },
      { status: 500 }
    );
  }
}
