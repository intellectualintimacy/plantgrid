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

const BROKER_MARKUP_PERCENT = 0.2;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function numberField(value: FormDataEntryValue | null): number {
  const parsed = typeof value === "string" ? Number(value) : Number.NaN;
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export async function addPartnerMachine(formData: FormData): Promise<ActionResult> {
  const ctx = await getAuthContext();
  if (!ctx || ctx.role !== "supplier" || !ctx.supplierId) {
    return { ok: false, error: "Only a verified plant yard can list equipment." };
  }

  const parsed = addMachineSchema.safeParse({
    categoryId: formData.get("category_id"),
    name: formData.get("name"),
    plantUnitNumber: formData.get("plant_unit_number") ?? "",
    wholesaleDaily: numberField(formData.get("wholesale_daily_rate")),
    wholesaleWeekly: numberField(formData.get("wholesale_weekly_rate")) || 0,
    mobilizationHours: numberField(formData.get("mobilization_hours")) || 24,
    weight: formData.get("weight") ?? "",
    digDepth: formData.get("dig_depth") ?? "",
  });

  if (!parsed.success) return { ok: false, error: zodError(parsed.error) };

  const supabase = createAdminClient();
  const imageFile = formData.get("imageFile");
  let uploadedImageUrl: string | null = null;

  if (imageFile instanceof File && imageFile.size > 0) {
    if (imageFile.size > MAX_IMAGE_BYTES) {
      return { ok: false, error: "Machine photos must be 5MB or smaller." };
    }
    const extension = IMAGE_TYPES[imageFile.type];
    if (!extension) {
      return { ok: false, error: "Upload a JPG, PNG, or WebP photo." };
    }

    const fileName = `machine-${randomUUID()}.${extension}`;
    const buffer = await imageFile.arrayBuffer();
    const { error: uploadError } = await supabase.storage
      .from("machinery-images")
      .upload(fileName, buffer, {
        contentType: imageFile.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("Storage upload error:", uploadError);
      return { ok: false, error: "The photo could not be uploaded. Try again." };
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("machinery-images").getPublicUrl(fileName);
    uploadedImageUrl = publicUrl;
  }

  const daily = parsed.data.wholesaleDaily;
  const weekly = parsed.data.wholesaleWeekly || daily * 3.5;
  const baseDaily = Math.round(daily * (1 + BROKER_MARKUP_PERCENT));
  const baseWeekly = Math.round(weekly * (1 + BROKER_MARKUP_PERCENT));

  const { error } = await supabase.from("machinery").insert({
    supplier_id: ctx.supplierId,
    category_id: parsed.data.categoryId,
    name: parsed.data.name,
    plant_unit_number: parsed.data.plantUnitNumber || null,
    wholesale_daily_rate: daily,
    wholesale_weekly_rate: weekly,
    base_daily_rate: baseDaily,
    base_weekly_rate: baseWeekly,
    mobilization_hours: parsed.data.mobilizationHours,
    regions: ["western-cape", "gauteng", "kwazulu-natal"],
    specs: {
      weight: parsed.data.weight ? `${parsed.data.weight}T` : "Standard",
      dig_depth: parsed.data.digDepth ? `${parsed.data.digDepth}m` : "Standard",
      emission_stage: "Stage V",
    },
    image_url: uploadedImageUrl,
    is_active: true,
  });

  if (error) {
    console.error("Failed to add partner machine:", error);
    return { ok: false, error: "The machine could not be added to the network." };
  }

  revalidatePath("/partner/fleet");
  revalidatePath("/");
  return { ok: true };
}

export async function toggleMachineAvailability(machineId: string): Promise<ActionResult> {
  const ctx = await getAuthContext();
  if (!ctx || ctx.role !== "supplier" || !ctx.supplierId) {
    return { ok: false, error: "Only the owning yard can change availability." };
  }

  const parsed = machineIdSchema.safeParse(machineId);
  if (!parsed.success) return { ok: false, error: zodError(parsed.error) };

  const supabase = createAdminClient();
  const { data: machine, error: readError } = await supabase
    .from("machinery")
    .select("id, supplier_id, is_active")
    .eq("id", parsed.data)
    .maybeSingle();

  if (readError || !machine || machine.supplier_id !== ctx.supplierId) {
    return { ok: false, error: "That machine isn't on your fleet." };
  }

  const { error } = await supabase
    .from("machinery")
    .update({ is_active: !machine.is_active })
    .eq("id", machine.id)
    .eq("supplier_id", ctx.supplierId);

  if (error) {
    console.error("toggleMachineAvailability failed:", error);
    return { ok: false, error: "Availability could not be updated." };
  }

  revalidatePath("/partner/fleet");
  revalidatePath("/");
  return { ok: true };
}
