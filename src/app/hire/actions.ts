"use server";

import { createClient } from "@/lib/supabase/server";
import { hireRequestSchema, zodError, type ActionResult } from "@/lib/validation";

function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function submitHireRequest(input: unknown): Promise<ActionResult> {
  const parsed = hireRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: zodError(parsed.error) };

  if (parsed.data.website?.trim()) return { ok: true };

  if (parsed.data.startDate < todayISO()) {
    return { ok: false, error: "Start date can't be in the past." };
  }
  if (parsed.data.endDate && parsed.data.endDate < parsed.data.startDate) {
    return { ok: false, error: "End date must be on or after the start date." };
  }

  const supabase = await createClient();
  const { data: machine, error: machineError } = await supabase
    .from("machinery")
    .select("id, is_active")
    .eq("id", parsed.data.machineryId)
    .maybeSingle();

  if (machineError || !machine || machine.is_active === false) {
    return { ok: false, error: "That machine is no longer available." };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.from("hire_requests").insert({
    customer_id: user?.id ?? null,
    machinery_id: parsed.data.machineryId,
    hire_type: parsed.data.hireType,
    start_date: parsed.data.startDate,
    end_date: parsed.data.endDate,
    site_address: parsed.data.siteAddress,
    site_postcode: parsed.data.sitePostcode.toUpperCase(),
    site_contact_name: parsed.data.contactName,
    site_contact_phone: parsed.data.contactPhone,
    site_contact_email: parsed.data.contactEmail.toLowerCase(),
    notes: parsed.data.notes,
    status: "pending",
  });

  if (error) {
    console.error("hire_requests insert failed:", error);
    return {
      ok: false,
      error: "We couldn't send your request. Check your connection and try again.",
    };
  }

  return { ok: true };
}
