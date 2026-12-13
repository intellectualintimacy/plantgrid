// src/app/actions/hire-request.ts
"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import type { HireRequestInsert } from "@/types/database";

const ADMIN_WHATSAPP_PHONE = "27698343972"; // Clean format for WhatsApp API

export async function submitHireRequest(payload: HireRequestInsert & { machine_name: string }) {
  const supabase = createAdminClient();

  // 1. Insert into database
  const { data, error } = await supabase
    .from("hire_requests")
    .insert({
      customer_id: payload.customer_id ?? null,
      machinery_id: payload.machinery_id,
      hire_type: payload.hire_type,
      start_date: payload.start_date,
      end_date: payload.end_date,
      site_address: payload.site_address,
      site_postcode: payload.site_postcode,
      site_contact_name: payload.site_contact_name,
      site_contact_phone: payload.site_contact_phone,
      site_contact_email: payload.site_contact_email,
      notes: payload.notes,
      region: payload.region,
      status: "pending",
    })
    .select("id")
    .single();

  if (error) {
    console.error("Database insert error:", error);
    throw new Error("Failed to log hire request");
  }

  // 2. Construct the WhatsApp Dispatch Alert Text
  const messageText = 
    `🚨 *NEW PLANTGRID SITE INQUIRY*\n` +
    `--------------------------------\n` +
    `🚜 *Equipment:* ${payload.machine_name}\n` +
    `⚙️ *Hire Type:* ${(payload.hire_type || "dry").toUpperCase()} HIRE\n` +
    `📅 *Dates:* ${payload.start_date} → ${payload.end_date || "Open-ended"}\n` +
    `📍 *Site Location:* ${payload.site_address}, ${payload.site_postcode}\n\n` +
    `👤 *Contractor:* ${payload.site_contact_name}\n` +
    `📞 *Phone:* ${payload.site_contact_phone}\n` +
    `✉️ *Email:* ${payload.site_contact_email}\n` +
    (payload.notes ? `📝 *Notes:* "${payload.notes}"\n\n` : `\n`) 

  const encodedMessage = encodeURIComponent(messageText);
  const whatsappUrl = `https://wa.me/${ADMIN_WHATSAPP_PHONE}?text=${encodedMessage}`;

  // 3. Optional: Trigger CallMeBot Free WhatsApp API in background (if API key set)
  // To get a free key: Send "I allow callmebot to send me messages" to +34 941 86 00 25 on WhatsApp
  const callMeBotApiKey = process.env.CALLMEBOT_API_KEY;
  if (callMeBotApiKey) {
    try {
      fetch(
        `https://api.callmebot.com/whatsapp.php?phone=+${ADMIN_WHATSAPP_PHONE}&text=${encodedMessage}&apikey=${callMeBotApiKey}`
      ).catch((err) => console.error("CallMeBot background error:", err));
    } catch (e) {
      // background notification fail-safe
    }
  }

  return { 
    success: true, 
    requestId: data?.id,
    whatsappUrl 
  };
}