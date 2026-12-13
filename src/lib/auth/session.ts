import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { guardPath, isUserRole, type UserRole } from "@/lib/auth/access";

export type AuthContext = {
  user: {
    id: string;
    email: string | null;
    emailConfirmedAt: string | null;
  };
  role: UserRole;
  supplierId: string | null;
  companyName: string | null;
  contactName: string | null;
};

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

/**
 * Session is taken from the signed cookie via getUser() (verified with Auth).
 * Role is read from profiles with the service role, never from user_metadata.
 */
export const getAuthContext = cache(async (): Promise<AuthContext | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("company_name, contact_name, role, supplier_id")
    .eq("id", user.id)
    .maybeSingle();

  const role: UserRole = isUserRole(data?.role) ? data.role : "customer";

  return {
    user: {
      id: user.id,
      email: user.email ?? null,
      emailConfirmedAt: user.email_confirmed_at ?? null,
    },
    role,
    supplierId: text(data?.supplier_id),
    companyName: text(data?.company_name),
    contactName: text(data?.contact_name),
  };
});

/** Page-level authorization. Redirects when the role cannot open this path. */
export async function enforceRoute(pathname: string): Promise<AuthContext> {
  const ctx = await getAuthContext();
  const target = guardPath(pathname, ctx?.role ?? null);
  if (target) redirect(target);
  if (!ctx) redirect("/login");
  return ctx;
}
