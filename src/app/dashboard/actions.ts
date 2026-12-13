"use server";

import { revalidatePath } from "next/cache";
import { getAuthContext } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { hireIdSchema, type ActionResult } from "@/lib/validation";
import { isHireStatus, type HireStatus } from "@/types/database";

type AuthContext = NonNullable<Awaited<ReturnType<typeof getAuthContext>>>;

// Explicit discriminated union. Letting TypeScript infer this from several
// object literals adds `error?: undefined` to the success branch, which is
// what broke `owned.error` at the call sites.
type OwnedHire =
  | { ok: false; error: string }
  | {
      ok: true;
      ctx: AuthContext;
      admin: ReturnType<typeof createAdminClient>;
      status: HireStatus | null;
      id: string;
    };

const BUSINESS_TIME_ZONE = "Africa/Johannesburg";

/**
 * "YYYY-MM-DD" in South Africa. toISOString() is UTC, so between 00:00 and
 * 02:00 SAST it would record yesterday's date and bill an extra day.
 */
function todayInBusinessZone(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: BUSINESS_TIME_ZONE }).format(new Date());
}

async function ownedHire(requestId: string): Promise<OwnedHire> {
  const parsed = hireIdSchema.safeParse(requestId);
  if (!parsed.success) return { ok: false, error: "That hire reference is not valid." };

  const ctx = await getAuthContext();
  if (!ctx) return { ok: false, error: "Sign in to manage this hire." };

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("hire_requests")
    .select("id, customer_id, status")
    .eq("id", parsed.data)
    .maybeSingle();

  if (error || !data) return { ok: false, error: "We couldn't find that hire." };
  if (data.customer_id !== ctx.user.id) {
    return { ok: false, error: "This hire isn't on your account." };
  }

  return {
    ok: true,
    ctx,
    admin,
    status: isHireStatus(data.status) ? data.status : null,
    id: parsed.data,
  };
}

export async function acceptQuote(requestId: string): Promise<ActionResult> {
  const owned = await ownedHire(requestId);
  if (!owned.ok) return { ok: false, error: owned.error };
  if (owned.status !== "quoted") {
    return { ok: false, error: "This quote is no longer open to accept." };
  }

  const { data: updated, error } = await owned.admin
    .from("hire_requests")
    .update({ status: "confirmed" })
    .eq("id", owned.id)
    .eq("customer_id", owned.ctx.user.id)
    .eq("status", "quoted")
    .select("id");

  if (error) {
    console.error("acceptQuote failed:", error);
    return { ok: false, error: "We couldn't confirm this booking." };
  }
  // Zero rows means the status changed between the check and the update
  if (!updated?.length) {
    return { ok: false, error: "This quote was just updated. Refresh and try again." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/admin/requests");
  return { ok: true };
}

export async function offHireEquipment(requestId: string): Promise<ActionResult> {
  const owned = await ownedHire(requestId);
  if (!owned.ok) return { ok: false, error: owned.error };
  if (owned.status !== "active") {
    return { ok: false, error: "Only a machine that is active on site can be off-hired." };
  }

  const { data: updated, error } = await owned.admin
    .from("hire_requests")
    .update({ status: "off_hired", end_date: todayInBusinessZone() })
    .eq("id", owned.id)
    .eq("customer_id", owned.ctx.user.id)
    .eq("status", "active")
    .select("id");

  if (error) {
    console.error("offHireEquipment failed:", error);
    return { ok: false, error: "We couldn't off-hire this machine." };
  }
  if (!updated?.length) {
    return { ok: false, error: "This hire was just updated. Refresh and try again." };
  }

  revalidatePath("/dashboard");
  revalidatePath("/admin/requests");
  return { ok: true };
}