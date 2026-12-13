"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isUserRole, roleHome } from "@/lib/auth/access";
import {
  loginSchema,
  partnerRegisterSchema,
  registerSchema,
  zodError,
} from "@/lib/validation";

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function login(formData: FormData) {
  const parsed = loginSchema.safeParse({
    email: field(formData, "email"),
    password: field(formData, "password"),
  });
  if (!parsed.success) return { error: zodError(parsed.error) };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email.trim().toLowerCase(),
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return { error: "Those credentials were not recognised." };
  }

  const adminClient = createAdminClient();
  const { data: profile } = await adminClient
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  revalidatePath("/", "layout");
  redirect(roleHome(isUserRole(profile?.role) ? profile.role : "customer"));
}

export async function registerContractor(formData: FormData) {
  const parsed = registerSchema.safeParse({
    email: field(formData, "email"),
    password: field(formData, "password"),
    companyName: field(formData, "companyName"),
    contactName: field(formData, "contactName"),
    phone: field(formData, "phone"),
  });
  if (!parsed.success) return { error: zodError(parsed.error) };

  const email = parsed.data.email.trim().toLowerCase();
  const supabase = await createClient();
  const adminClient = createAdminClient();

  const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
    email,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: {
      company_name: parsed.data.companyName,
      contact_name: parsed.data.contactName,
      phone: parsed.data.phone,
    },
  });

  if (authError || !authData.user) {
    return { error: authError?.message ?? "We couldn't create that account." };
  }

  const { error: profileError } = await adminClient.from("profiles").upsert({
    id: authData.user.id,
    company_name: parsed.data.companyName,
    contact_name: parsed.data.contactName,
    phone: parsed.data.phone,
    role: "customer",
  });

  if (profileError) {
    console.error("contractor profile upsert failed:", profileError);
    return { error: "The account was created but the profile could not be saved." };
  }

  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password: parsed.data.password,
  });

  if (signInError) return { error: "Account created. Sign in to open your site jobs." };

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function registerPartner(formData: FormData) {
  const parsed = partnerRegisterSchema.safeParse({
    email: field(formData, "email"),
    password: field(formData, "password"),
    companyName: field(formData, "companyName"),
    contactName: field(formData, "contactName"),
    phone: field(formData, "phone"),
    depotCity: field(formData, "depotCity"),
  });
  if (!parsed.success) return { error: zodError(parsed.error) };

  const email = parsed.data.email.trim().toLowerCase();
  const supabase = await createClient();
  const adminClient = createAdminClient();

  const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
    email,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: {
      company_name: parsed.data.companyName,
      contact_name: parsed.data.contactName,
      phone: parsed.data.phone,
    },
  });

  if (authError || !authData.user) {
    return { error: authError?.message ?? "We couldn't create that yard account." };
  }

  const { data: supplier, error: supplierError } = await adminClient
    .from("suppliers")
    .insert({
      company_name: parsed.data.companyName,
      contact_name: parsed.data.contactName,
      contact_phone: parsed.data.phone,
      contact_email: email,
      depot_city: parsed.data.depotCity,
      regions: ["western-cape"],
    })
    .select("id")
    .single();

  if (supplierError || !supplier) {
    console.error("supplier insert failed:", supplierError);
    return { error: "The yard record could not be created. Contact dispatch." };
  }

  const { error: profileError } = await adminClient.from("profiles").upsert({
    id: authData.user.id,
    company_name: parsed.data.companyName,
    contact_name: parsed.data.contactName,
    phone: parsed.data.phone,
    supplier_id: supplier.id,
    role: "supplier",
  });

  if (profileError) {
    console.error("partner profile upsert failed:", profileError);
    return { error: "The yard was created but the login profile could not be saved." };
  }

  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password: parsed.data.password,
  });

  if (signInError) return { error: "Yard created. Sign in to open your fleet." };

  revalidatePath("/", "layout");
  redirect("/partner/fleet");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
