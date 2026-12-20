"use server";

import { revalidatePath } from "next/cache";
import { getAuthContext } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";

const STORAGE_BUCKET = "plantgrid-quotations";
const EQUIPMENT_MARKUP_RATE = 10;
const MAX_SIGNATURE_BYTES = 1_000_000;

type HireType = "dry" | "wet";
type RateBasis = "daily" | "weekly" | "fixed";
type ItemType = "equipment" | "transport" | "other";

export interface QuotationDraftLineInput {
  description: string;
  itemType: ItemType;
  quantity: number;
  supplierRate: number;
  rateBasis: RateBasis | null;
  hireType: HireType | null;
  machineryId: string | null;
}

export interface CreateQuotationDraftInput {
  hireRequestId: string;
  validityDays: number;
  signatoryName: string;
  signatoryDesignation: string;
  signatureDataUrl: string;
  lines: QuotationDraftLineInput[];
}

type ActionError = {
  ok: false;
  error: string;
};

function isAdmin(ctx: Awaited<ReturnType<typeof getAuthContext>>) {
  return Boolean(ctx && ctx.role === "admin");
}

function getSouthAfricanDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Johannesburg",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function addDaysToDate(dateString: string, days: number): string {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);

  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, "0"),
    String(date.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

function parseSignatureDataUrl(dataUrl: string) {
  const match = dataUrl.match(/^data:image\/png;base64,([A-Za-z0-9+/=]+)$/);

  if (!match) {
    throw new Error("The signature image is invalid. Please sign again.");
  }

  const buffer = Buffer.from(match[1], "base64");

  if (!buffer.length || buffer.length > MAX_SIGNATURE_BYTES) {
    throw new Error("The signature image is too large. Please sign again.");
  }

  return buffer;
}

function getBillablePeriods(
  startDate: string,
  endDate: string,
  rateBasis: RateBasis
): number {
  if (rateBasis === "fixed") return 1;

  const start = new Date(`${startDate}T00:00:00.000Z`);
  const end = new Date(`${endDate}T00:00:00.000Z`);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end < start
  ) {
    throw new Error("The hire dates are invalid.");
  }

  const inclusiveDays =
    Math.floor((end.getTime() - start.getTime()) / 86_400_000) + 1;

  return rateBasis === "weekly"
    ? Math.ceil(inclusiveDays / 7)
    : inclusiveDays;
}

function validateAndCalculateLines(
  lines: QuotationDraftLineInput[],
  startDate: string,
  endDate: string
) {
  if (!Array.isArray(lines) || lines.length === 0) {
    throw new Error("Add at least one quotation line.");
  }

  if (lines.length > 50) {
    throw new Error("A quotation cannot contain more than 50 lines.");
  }

  const savedLines = lines.map((line, index) => {
    const description = String(line.description ?? "").trim();
    const quantity = Number(line.quantity);
    const supplierRate = Number(line.supplierRate);

    if (!description) {
      throw new Error(`Line ${index + 1}: Description is required.`);
    }

    if (description.length > 250) {
      throw new Error(`Line ${index + 1}: Description is too long.`);
    }

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10_000) {
      throw new Error(`Line ${index + 1}: Quantity is invalid.`);
    }

    if (
      !Number.isFinite(supplierRate) ||
      supplierRate < 0 ||
      supplierRate > 100_000_000
    ) {
      throw new Error(`Line ${index + 1}: Rate is invalid.`);
    }

    if (!["equipment", "transport", "other"].includes(line.itemType)) {
      throw new Error(`Line ${index + 1}: Line type is invalid.`);
    }

    const isEquipment = line.itemType === "equipment";

    if (
      isEquipment &&
      !["daily", "weekly", "fixed"].includes(String(line.rateBasis))
    ) {
      throw new Error(`Line ${index + 1}: Select a valid pricing basis.`);
    }

    if (isEquipment && !["dry", "wet"].includes(String(line.hireType))) {
      throw new Error(`Line ${index + 1}: Select dry or wet hire.`);
    }

    const rateBasis = isEquipment ? line.rateBasis : null;
    const hireType = isEquipment ? line.hireType : null;

    const periods = isEquipment
      ? getBillablePeriods(startDate, endDate, rateBasis!)
      : 1;

    const markupRate = isEquipment ? EQUIPMENT_MARKUP_RATE : 0;

    const supplierLineTotal = supplierRate * quantity * periods;
    const markupAmount = supplierLineTotal * (markupRate / 100);
    const customerRate = supplierRate * (1 + markupRate / 100);
    const lineTotal = supplierLineTotal + markupAmount;

    if (!Number.isFinite(lineTotal) || lineTotal > 1_000_000_000) {
      throw new Error(`Line ${index + 1}: Calculated amount is too large.`);
    }

    return {
      item_type: line.itemType,
      description,
      quantity,
      hire_type: hireType,
      rate_basis: rateBasis,
      supplier_rate: supplierRate,
      markup_rate: markupRate,
      markup_amount: Number(markupAmount.toFixed(2)),
      customer_rate: Number(customerRate.toFixed(2)),
      billable_periods: periods,
      line_total: Number(lineTotal.toFixed(2)),
      machinery_id: isEquipment ? line.machineryId || null : null,
    };
  });

  return savedLines;
}

export async function createQuotationDraft(
  input: CreateQuotationDraftInput
) {
  const ctx = await getAuthContext();

  if (!isAdmin(ctx)) {
    return {
      ok: false,
      error: "Only the PlantGrid dispatch desk can create quotations.",
    } satisfies ActionError;
  }

  if (
    !input.hireRequestId ||
    !Number.isInteger(input.validityDays) ||
    input.validityDays < 1 ||
    input.validityDays > 30
  ) {
    return {
      ok: false,
      error: "Check the hire request and quotation validity.",
    } satisfies ActionError;
  }

  const signatoryName = String(input.signatoryName ?? "").trim();
  const signatoryDesignation = String(
    input.signatoryDesignation ?? ""
  ).trim();

  if (!signatoryName || signatoryName.length > 120) {
    return {
      ok: false,
      error: "Enter a valid authorised signatory name.",
    } satisfies ActionError;
  }

  if (!signatoryDesignation || signatoryDesignation.length > 120) {
    return {
      ok: false,
      error: "Enter a valid signatory designation.",
    } satisfies ActionError;
  }

  const supabase = createAdminClient();

  const { data: hireRequest, error: requestError } = await supabase
    .from("hire_requests")
    .select(
      "id, customer_id, site_contact_name, site_contact_email, site_contact_phone, site_address, site_postcode, hire_type, start_date, end_date"
    )
    .eq("id", input.hireRequestId)
    .maybeSingle();

  if (requestError || !hireRequest) {
    console.error("Quotation request lookup failed:", requestError);
    return {
      ok: false,
      error: "The original hire request could not be found.",
    } satisfies ActionError;
  }

  if (
    !hireRequest.site_contact_name?.trim() ||
    !hireRequest.site_contact_email?.trim() ||
    !hireRequest.start_date ||
    !hireRequest.end_date ||
    !["dry", "wet"].includes(hireRequest.hire_type)
  ) {
    return {
      ok: false,
      error:
        "The hire request is missing customer details, hire dates or a valid hire arrangement.",
    } satisfies ActionError;
  }

  if (hireRequest.end_date < hireRequest.start_date) {
    return {
      ok: false,
      error: "The hire request has an invalid date range.",
    } satisfies ActionError;
  }

  let savedLines: ReturnType<typeof validateAndCalculateLines>;

  try {
    savedLines = validateAndCalculateLines(
      input.lines,
      hireRequest.start_date,
      hireRequest.end_date
    );
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "The quotation line items are invalid.",
    } satisfies ActionError;
  }

  const subtotal = Number(
    savedLines.reduce((sum, line) => sum + line.line_total, 0).toFixed(2)
  );

  const logisticsTotal = Number(
    savedLines
      .filter((line) => line.item_type === "transport")
      .reduce((sum, line) => sum + line.line_total, 0)
      .toFixed(2)
  );

  // PlantGrid is currently not charging VAT.
  const vatAmount = 0;
  const total = Number((subtotal + vatAmount).toFixed(2));

  const today = getSouthAfricanDate();
  const validityDate = addDaysToDate(today, input.validityDays);

  // Determine the next revision for this hire request.
  const { data: previousQuotation, error: revisionError } = await supabase
    .from("quotations")
    .select("revision")
    .eq("hire_request_id", input.hireRequestId)
    .order("revision", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (revisionError) {
    console.error("Quotation revision lookup failed:", revisionError);
    return {
      ok: false,
      error: "The quotation revision could not be determined. Please retry.",
    } satisfies ActionError;
  }

  const revision = (previousQuotation?.revision ?? 0) + 1;

  const { data: quoteNumber, error: quoteNumberError } = await supabase.rpc(
    "next_plantgrid_quote_number"
  );

  if (quoteNumberError || !quoteNumber) {
    console.error("Quotation number generation failed:", quoteNumberError);
    return {
      ok: false,
      error: "A quotation number could not be generated. Please retry.",
    } satisfies ActionError;
  }

  const quotationId = crypto.randomUUID();
  const signaturePath = `signatures/${quotationId}/authorised-signature.png`;

  let signatureUploaded = false;

  try {
    const signatureBuffer = parseSignatureDataUrl(input.signatureDataUrl);

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(signaturePath, signatureBuffer, {
        contentType: "image/png",
        upsert: false,
        cacheControl: "3600",
      });

    if (uploadError) {
      console.error("Quotation signature upload failed:", uploadError);
      throw new Error(
        "The signature could not be saved. Please try again."
      );
    }

    signatureUploaded = true;

    const { data: quotation, error: quotationError } = await supabase
      .from("quotations")
      .insert({
        id: quotationId,
        quote_number: quoteNumber,
        hire_request_id: input.hireRequestId,
        revision,
        status: "draft",
        customer_name: hireRequest.site_contact_name,
        customer_email: hireRequest.site_contact_email,
        customer_phone: hireRequest.site_contact_phone || null,
        site_address: hireRequest.site_address || null,
        site_postcode: hireRequest.site_postcode || null,
        hire_type: hireRequest.hire_type,
        start_date: hireRequest.start_date,
        end_date: hireRequest.end_date,
        subtotal_excl_vat: subtotal,
        logistics_total: logisticsTotal,
        vat_amount: vatAmount,
        total_incl_vat: total,
        validity_date: validityDate,
        signature_storage_path: signaturePath,
        signatory_name: signatoryName,
        signatory_designation: signatoryDesignation,
        created_by: ctx!.user.id,
      })
      .select("*")
      .single();

    if (quotationError || !quotation) {
      console.error("Quotation header insert failed:", quotationError);
      throw new Error("The quotation details could not be saved.");
    }

    const quotationItems = savedLines.map((line) => ({
      ...line,
      quotation_id: quotationId,
    }));

    const { data: savedItems, error: itemsError } = await supabase
      .from("quotation_items")
      .insert(quotationItems)
      .select("*");

    if (itemsError || !savedItems) {
      console.error("Quotation items insert failed:", itemsError);

      await supabase.from("quotations").delete().eq("id", quotationId);

      throw new Error("The quotation line items could not be saved.");
    }

    revalidatePath("/admin/requests");
    revalidatePath("/admin/quotations");
    revalidatePath(`/admin/quotations/${quotationId}`);

    return {
      ok: true as const,
      quotation: {
        ...quotation,
        quotation_items: savedItems,
      },
      totals: {
        subtotal,
        logisticsTotal,
        vatAmount,
        total,
      },
    };
  } catch (error) {
    if (signatureUploaded) {
      await supabase.storage
        .from(STORAGE_BUCKET)
        .remove([signaturePath]);
    }

    console.error("Quotation draft creation failed:", error);

    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "The quotation draft could not be saved.",
    } satisfies ActionError;
  }
}

export async function getQuotationsForAdmin() {
  const ctx = await getAuthContext();

  if (!isAdmin(ctx)) {
    return {
      ok: false,
      error: "You are not authorised to view quotations.",
    } satisfies ActionError;
  }

  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("quotations")
    .select(
      "id, quote_number, revision, status, customer_name, customer_email, site_address, start_date, end_date, total_incl_vat, validity_date, created_at"
    )
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Quotation register lookup failed:", error);
    return {
      ok: false,
      error: "The quotation register could not be loaded.",
    } satisfies ActionError;
  }

  return {
    ok: true as const,
    quotations: data ?? [],
  };
}


export async function getQuotationForAdmin(quotationId: string) {
  const ctx = await getAuthContext();

  if (!isAdmin(ctx)) {
    return {
      ok: false,
      error: "You are not authorised to view this quotation.",
    } satisfies ActionError;
  }

  const supabase = createAdminClient();

  const { data: quotation, error } = await supabase
    .from("quotations")
    .select("*, quotation_items(*)")
    .eq("id", quotationId)
    .maybeSingle();

  if (error || !quotation) {
    console.error("Quotation lookup failed:", error);
    return {
      ok: false,
      error: "The quotation could not be found.",
    } satisfies ActionError;
  }

  let signatureUrl: string | null = null;

  if (quotation.signature_storage_path) {
    const { data: signedUrlData, error: signedUrlError } =
      await supabase.storage
        .from(STORAGE_BUCKET)
        .createSignedUrl(quotation.signature_storage_path, 60 * 10);

    if (signedUrlError) {
      console.error("Signature URL generation failed:", signedUrlError);
    } else {
      signatureUrl = signedUrlData.signedUrl;
    }
  }

  return {
    ok: true as const,
    quotation: {
      ...quotation,
      signature_url: signatureUrl,
      quotation_items: [...(quotation.quotation_items ?? [])].sort(
        (a, b) => {
          const typeOrder = {
            equipment: 0,
            transport: 1,
            other: 2,
          };

          return (
            (typeOrder[a.item_type as ItemType] ?? 3) -
            (typeOrder[b.item_type as ItemType] ?? 3)
          );
        }
      ),
    },
  };
}

export async function markQuotationAsIssued(quotationId: string) {
  const ctx = await getAuthContext();

  if (!isAdmin(ctx)) {
    return {
      ok: false,
      error: "Only the PlantGrid dispatch desk can issue quotations.",
    } satisfies ActionError;
  }

  if (!quotationId) {
    return {
      ok: false,
      error: "A quotation reference is required.",
    } satisfies ActionError;
  }

  const supabase = createAdminClient();
  const today = getSouthAfricanDate();

  const { data: quotation, error: lookupError } = await supabase
    .from("quotations")
    .select("id, status, validity_date")
    .eq("id", quotationId)
    .maybeSingle();

  if (lookupError || !quotation) {
    return {
      ok: false,
      error: "The quotation could not be found.",
    } satisfies ActionError;
  }

  if (quotation.status !== "draft") {
    return {
      ok: false,
      error: "Only a draft quotation can be marked as issued.",
    } satisfies ActionError;
  }

  if (quotation.validity_date < today) {
    return {
      ok: false,
      error:
        "This quotation has passed its validity date. Create a new revision before issuing it.",
    } satisfies ActionError;
  }

  const { data: updated, error: updateError } = await supabase
    .from("quotations")
    .update({
      status: "issued",
      issued_at: new Date().toISOString(),
    })
    .eq("id", quotationId)
    .eq("status", "draft")
    .select("id")
    .maybeSingle();

  if (updateError || !updated) {
    console.error("Quotation issue update failed:", updateError);

    return {
      ok: false,
      error:
        "The quotation status could not be updated. Refresh the page and try again.",
    } satisfies ActionError;
  }

  revalidatePath("/admin/quotations");
  revalidatePath(`/admin/quotations/${quotationId}`);

  return { ok: true as const };
}
