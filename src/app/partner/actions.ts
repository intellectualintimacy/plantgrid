
"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { getAuthContext } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  addMachineSchema,
  machineIdSchema,
  zodError,
  type ActionResult,
} from "@/lib/validation";

const BROKER_MARKUP_PERCENT = 0.1;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function numberField(value: FormDataEntryValue | null): number {
  if (typeof value !== "string" || value.trim() === "") {
    return Number.NaN;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

function stringField(
  value: FormDataEntryValue | null,
  fallback = ""
): string {
  return typeof value === "string" ? value.trim() : fallback;
}

function isUploadedFile(
  value: FormDataEntryValue | null
): value is File {
  return (
    typeof File !== "undefined" &&
    value instanceof File &&
    value.size > 0
  );
}

export async function addPartnerMachine(
  formData: FormData
): Promise<ActionResult> {
  const ctx = await getAuthContext();

  if (!ctx || ctx.role !== "supplier" || !ctx.supplierId) {
    return {
      ok: false,
      error: "Only an authorised plant yard can list equipment.",
    };
  }

  const dailyRate = numberField(
    formData.get("wholesale_daily_rate")
  );

  const weeklyRateRaw = stringField(
    formData.get("wholesale_weekly_rate")
  );

  const weeklyRate =
    weeklyRateRaw === ""
      ? 0
      : numberField(formData.get("wholesale_weekly_rate"));

  const mobilizationRaw = stringField(
    formData.get("mobilization_hours")
  );

  const mobilizationHours =
    mobilizationRaw === ""
      ? 24
      : numberField(formData.get("mobilization_hours"));

  const parsed = addMachineSchema.safeParse({
    categoryId: stringField(formData.get("category_id")),
    name: stringField(formData.get("name")),
    plantUnitNumber: stringField(
      formData.get("plant_unit_number")
    ),
    wholesaleDaily: dailyRate,
    wholesaleWeekly: weeklyRate,
    mobilizationHours,
    weight: stringField(formData.get("weight")),
    digDepth: stringField(formData.get("dig_depth")),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: zodError(parsed.error),
    };
  }

  const supabase = createAdminClient();

  // Only allow a supplier to select a child equipment category.
  const { data: category, error: categoryError } = await supabase
    .from("categories")
    .select("id, name, slug, parent_category_id")
    .eq("id", parsed.data.categoryId)
    .maybeSingle();

  if (categoryError || !category) {
    console.error("Invalid machinery category:", categoryError);

    return {
      ok: false,
      error: "Please select a valid equipment category.",
    };
  }

  if (!category.parent_category_id) {
    return {
      ok: false,
      error: "Please select an equipment type rather than a parent category.",
    };
  }

  // Confirm that the supplier record exists.
  const { data: supplier, error: supplierError } = await supabase
    .from("suppliers")
    .select("id")
    .eq("id", ctx.supplierId)
    .maybeSingle();

  if (supplierError || !supplier) {
    console.error("Supplier verification failed:", supplierError);

    return {
      ok: false,
      error: "Your supplier account could not be verified.",
    };
  }

  const imageEntry = formData.get("imageFile");
  const imageFile = isUploadedFile(imageEntry) ? imageEntry : null;

  let uploadedImageUrl: string | null = null;
  let uploadedImagePath: string | null = null;

  if (!imageFile) {
    return {
      ok: false,
      error: "Please upload a photograph of the equipment.",
    };
  }

  if (imageFile.size > MAX_IMAGE_BYTES) {
    return {
      ok: false,
      error: "Machine photos must be 5MB or smaller.",
    };
  }

  const extension = IMAGE_TYPES[imageFile.type];

  if (!extension) {
    return {
      ok: false,
      error: "Upload a JPG, PNG or WebP photo.",
    };
  }

  const fileName = `machine-${randomUUID()}.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from("machinery-images")
    .upload(fileName, await imageFile.arrayBuffer(), {
      contentType: imageFile.type,
      upsert: false,
    });

  if (uploadError) {
    console.error("Storage upload error:", uploadError);

    return {
      ok: false,
      error: "The photo could not be uploaded. Please try again.",
    };
  }

  uploadedImagePath = fileName;

  const {
    data: { publicUrl },
  } = supabase.storage
    .from("machinery-images")
    .getPublicUrl(fileName);

  uploadedImageUrl = publicUrl;

  const daily = parsed.data.wholesaleDaily;
const weekly = parsed.data.wholesaleWeekly ?? daily * 3.5;

const baseDaily = Math.round(daily * (1 + BROKER_MARKUP_PERCENT));
const baseWeekly = Math.round(weekly * (1 + BROKER_MARKUP_PERCENT));

  const description = stringField(
    formData.get("description")
  );

  const { error: insertError } = await supabase
    .from("machinery")
    .insert({
      supplier_id: ctx.supplierId,
      category_id: category.id,
      name: parsed.data.name,
      plant_unit_number: parsed.data.plantUnitNumber || null,
      description: description || null,
      wholesale_daily_rate: daily,
      wholesale_weekly_rate: weekly,
      base_daily_rate: baseDaily,
      base_weekly_rate: baseWeekly,
      mobilization_hours: parsed.data.mobilizationHours,
      regions: ["western-cape", "gauteng", "kwazulu-natal"],
      specs: {
        weight: parsed.data.weight
          ? `${parsed.data.weight}T`
          : null,
        dig_depth: parsed.data.digDepth
          ? `${parsed.data.digDepth}m`
          : null,
        listing_details: {
          submitted_by_supplier: true,
          equipment_type: category.name,
          equipment_category_slug: category.slug,
        },
      },
      image_url: uploadedImageUrl,
      is_active: true,
    });

  if (insertError) {
    console.error("Failed to add partner machine:", insertError);

    if (uploadedImagePath) {
      const { error: cleanupError } = await supabase.storage
        .from("machinery-images")
        .remove([uploadedImagePath]);

      if (cleanupError) {
        console.error("Machine image cleanup failed:", cleanupError);
      }
    }

    return {
      ok: false,
      error: "The machine could not be added to the network.",
    };
  }

  revalidatePath("/partner/fleet");
  revalidatePath("/");
  revalidatePath("/admin");

  return { ok: true };
}

export async function toggleMachineAvailability(
  machineId: string
): Promise<ActionResult> {
  const ctx = await getAuthContext();

  if (!ctx || ctx.role !== "supplier" || !ctx.supplierId) {
    return {
      ok: false,
      error: "Only the owning yard can change availability.",
    };
  }

  const parsed = machineIdSchema.safeParse(machineId);

  if (!parsed.success) {
    return {
      ok: false,
      error: zodError(parsed.error),
    };
  }

  const supabase = createAdminClient();

  const { data: machine, error: readError } = await supabase
    .from("machinery")
    .select("id, supplier_id, is_active")
    .eq("id", parsed.data)
    .maybeSingle();

  if (
    readError ||
    !machine ||
    machine.supplier_id !== ctx.supplierId
  ) {
    return {
      ok: false,
      error: "That machine isn't on your fleet.",
    };
  }

  const { error: updateError } = await supabase
    .from("machinery")
    .update({
      is_active: !machine.is_active,
    })
    .eq("id", machine.id)
    .eq("supplier_id", ctx.supplierId);

  if (updateError) {
    console.error(
      "toggleMachineAvailability failed:",
      updateError
    );

    return {
      ok: false,
      error: "Availability could not be updated.",
    };
  }

  revalidatePath("/partner/fleet");
  revalidatePath("/");

  return { ok: true };
}
