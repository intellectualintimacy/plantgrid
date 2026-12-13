"use server";

import { revalidatePath } from "next/cache";
import { getAuthContext } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { updateHireSchema, zodError, type ActionResult } from "@/lib/validation";

export async function updateHireRequest(
  id: string,
  data: {
    status: string;
    assigned_supplier_name?: string | null;
    supplier_cost?: number | null;
    quoted_price_to_customer?: number | null;
  }
): Promise<ActionResult> {
  const ctx = await getAuthContext();
  if (!ctx || ctx.role !== "admin") {
    return { ok: false, error: "Only the dispatch desk can update a hire." };
  }

  const parsed = updateHireSchema.safeParse({
    id,
    status: data.status,
    assigned_supplier_name: data.assigned_supplier_name?.trim() || null,
    supplier_cost: data.supplier_cost ?? null,
    quoted_price_to_customer: data.quoted_price_to_customer ?? null,
  });

  if (!parsed.success) return { ok: false, error: zodError(parsed.error) };

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("hire_requests")
    .update({
      status: parsed.data.status,
      assigned_supplier_name: parsed.data.assigned_supplier_name,
      supplier_cost: parsed.data.supplier_cost,
      quoted_price_to_customer: parsed.data.quoted_price_to_customer,
    })
    .eq("id", parsed.data.id);

  if (error) {
    console.error("Failed to update hire request:", error);
    return { ok: false, error: "The dispatch update could not be saved." };
  }

  revalidatePath("/admin/requests");
  revalidatePath("/dashboard");
  return { ok: true };
}
