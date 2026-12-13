"use server";

import { revalidatePath } from "next/cache";
import { getAuthContext } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { hireIdSchema, type ActionResult } from "@/lib/validation";
import { isHireStatus } from "@/types/database";

async function ownedHire(requestId: string) {
  const parsed = hireIdSchema.safeParse(requestId);
  if (!parsed.success) return { error: "That hire reference is not valid." as const };

  const ctx = await getAuthContext();
  if (!ctx) return { error: "Sign in to manage this hire." as const };

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("hire_requests")
    .select("id, customer_id, status")
    .eq("id", parsed.data)
    .maybeSingle();

  if (error || !data) return { error: "We couldn't find that hire." as const };
  if (data.customer_id !== ctx.user.id) {
    return { error: "This hire isn't on your account." as const };
  }

  return { ctx, admin, status: isHireStatus(data.status) ? data.status : null, id: parsed.data };
}

export async function acceptQuote(requestId: string): Promise<ActionResult> {
  const owned = await ownedHire(requestId);
  if ("error" in owned) return { ok: false, error: owned.error };
  if (owned.status !== "quoted") {
    return { ok: false, error: "This quote is no longer open to accept." };
  }

  const { error } = await owned.admin
    .from("hire_requests")
    .update({ status: "confirmed" })
    .eq("id", owned.id)
    .eq("customer_id", owned.ctx.user.id)
    .eq("status", "quoted");

  if (error) {
    console.error("acceptQuote failed:", error);
    return { ok: false, error: "We couldn't confirm this booking." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/admin/requests");
  return { ok: true };
}

export async function offHireEquipment(requestId: string): Promise<ActionResult> {
  const owned = await ownedHire(requestId);
  if ("error" in owned) return { ok: false, error: owned.error };
  if (owned.status !== "active") {
    return { ok: false, error: "Only a machine that is active on site can be off-hired." };
  }

  const today = new Date().toISOString().split("T")[0];
  const { error } = await owned.admin
    .from("hire_requests")
    .update({ status: "off_hired", end_date: today })
    .eq("id", owned.id)
    .eq("customer_id", owned.ctx.user.id)
    .eq("status", "active");

  if (error) {
    console.error("offHireEquipment failed:", error);
    return { ok: false, error: "We couldn't off-hire this machine." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/admin/requests");
  return { ok: true };
}
