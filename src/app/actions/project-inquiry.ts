// src/app/actions/project-inquiry.ts
"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

const ADMIN_WHATSAPP_PHONE = "27698343972";

interface PackageItem {
  machineId: string;
  machineName: string;
  quantity: number;
  hireType: "dry" | "wet";
}

interface ProjectInquiryPayload {
  projectName: string;
  projectDescription: string;
  siteAddress: string;
  sitePostcode: string;
  region: string;
  startDate: string;
  endDate?: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  items: PackageItem[];
}

export async function submitProjectPackageInquiry(payload: ProjectInquiryPayload) {
  const supabase = createAdminClient();

  const totalUnits = payload.items.reduce((acc, curr) => acc + curr.quantity, 0);

  // 1. Format notes with Project Scope
  const notesText = `[PROJECT PACKAGE: ${payload.projectName || "Commercial Civils"}] - ${payload.projectDescription}`;

  // 2. Insert into hire_requests
  const { data, error } = await supabase
    .from("hire_requests")
    .insert({
      hire_type: payload.items.some((i) => i.hireType === "wet") ? "wet" : "dry",
      start_date: payload.startDate,
      end_date: payload.endDate || null,
      site_address: payload.siteAddress,
      site_postcode: payload.sitePostcode,
      site_contact_name: payload.contactName,
      site_contact_phone: payload.contactPhone,
      site_contact_email: payload.contactEmail,
      notes: notesText,
      region: payload.region,
      status: "pending",
      fleet_package: payload.items,
    })
    .select("id")
    .single();

  if (error) {
    console.error("Failed to insert project inquiry:", error);
    throw new Error("Failed to submit project inquiry");
  }

  // 3. Construct WhatsApp Message for the Broker
  const packageListFormatted = payload.items
    .map((item) => `• ${item.quantity}x ${item.machineName} (${item.hireType.toUpperCase()})`)
    .join("\n");

  const messageText =
    `🏗️ *NEW MULTI-MACHINE PROJECT INQUIRY (${totalUnits} UNITS)*\n` +
    `----------------------------------------\n` +
    `🏢 *Project:* ${payload.projectName}\n` +
    `📍 *Site Location:* ${payload.siteAddress}, ${payload.sitePostcode} (${payload.region})\n` +
    `📅 *Dates:* ${payload.startDate} → ${payload.endDate || "Open-ended"}\n\n` +
    `🚜 *REQUESTED FLEET PACKAGE:*\n${packageListFormatted}\n\n` +
    `📝 *Scope Notes:* "${payload.projectDescription}"\n\n` +
    `👤 *Contractor:* ${payload.contactName}\n` +
    `📞 *Phone:* ${payload.contactPhone}\n` +
    `✉️ *Email:* ${payload.contactEmail}\n` +
    `🔗 *Open in Desk:* https://plantgrid.co.za/admin/requests`;

  const whatsappUrl = `https://wa.me/${ADMIN_WHATSAPP_PHONE}?text=${encodeURIComponent(messageText)}`;

  revalidatePath("/admin/requests");
  revalidatePath("/dashboard");

  return {
    success: true,
    requestId: data?.id,
    whatsappUrl,
  };
}