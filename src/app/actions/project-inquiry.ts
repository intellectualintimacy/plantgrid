"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";

const ADMIN_WHATSAPP_PHONE = "27698343972";

const VALID_REGIONS = new Set([
  "western-cape",
  "gauteng",
  "kwazulu-natal",
]);

type HireType = "dry" | "wet";

interface PackageItem {
  machineId: string;
  machineName: string;
  quantity: number;
  hireType: HireType;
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

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

function cleanText(value: unknown, maxLength: number): string {
  return typeof value === "string"
    ? value.trim().slice(0, maxLength)
    : "";
}

function validHireType(value: unknown): value is HireType {
  return value === "dry" || value === "wet";
}

export async function submitProjectPackageInquiry(
  payload: ProjectInquiryPayload
) {
  if (!payload || typeof payload !== "object") {
    throw new Error("Invalid project enquiry.");
  }

  const projectName = cleanText(payload.projectName, 150) || "Commercial project";
  const projectDescription = cleanText(payload.projectDescription, 3000);
  const siteAddress = cleanText(payload.siteAddress, 500);
  const sitePostcode = cleanText(payload.sitePostcode, 20);
  const region = cleanText(payload.region, 50);
  const startDate = cleanText(payload.startDate, 10);
  const endDate = cleanText(payload.endDate, 10);
  const contactName = cleanText(payload.contactName, 150);
  const contactPhone = cleanText(payload.contactPhone, 40);
  const contactEmail = cleanText(payload.contactEmail, 254).toLowerCase();

  if (!VALID_REGIONS.has(region)) {
    throw new Error("Select a valid delivery region.");
  }

  if (!siteAddress || !sitePostcode) {
    throw new Error("Enter the project site address and postcode.");
  }

  if (!isValidDate(startDate)) {
    throw new Error("Enter a valid project start date.");
  }

  if (endDate && (!isValidDate(endDate) || endDate < startDate)) {
    throw new Error("The project end date must be on or after the start date.");
  }

  if (!contactName || !contactPhone) {
    throw new Error("Enter the project contact's name and phone number.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
    throw new Error("Enter a valid contact email address.");
  }

  if (!Array.isArray(payload.items) || payload.items.length < 1 || payload.items.length > 30) {
    throw new Error("Add between 1 and 30 equipment lines.");
  }

  const requestedItems = payload.items.map((item) => {
    if (!item || typeof item !== "object") {
      throw new Error("One of the equipment lines is invalid.");
    }

    const machineId = cleanText(item.machineId, 80);
    const quantity = Number(item.quantity);

    if (!machineId) {
      throw new Error("Select equipment for every line.");
    }

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
      throw new Error("Each equipment quantity must be between 1 and 100.");
    }

    if (!validHireType(item.hireType)) {
      throw new Error("Select a valid hire type for every machine.");
    }

    return {
      machineId,
      quantity,
      hireType: item.hireType,
    };
  });

  const uniqueMachineIds = [...new Set(requestedItems.map((item) => item.machineId))];

  const supabase = createAdminClient();

  const { data: machines, error: machinesError } = await supabase
    .from("machinery")
    .select("id, name, is_active, regions, specs")
    .in("id", uniqueMachineIds);

  if (machinesError) {
    console.error("Project package machine lookup failed:", machinesError);
    throw new Error("Equipment availability could not be verified.");
  }

  const machineById = new Map(
    (machines ?? []).map((machine) => [machine.id, machine])
  );

  const verifiedItems = requestedItems.map((item) => {
    const machine = machineById.get(item.machineId);

    if (!machine || !machine.is_active) {
      throw new Error("One or more selected machines are no longer available.");
    }

    const machineRegions = machine.regions ?? [];

    if (machineRegions.length > 0 && !machineRegions.includes(region)) {
      throw new Error(
        `${machine.name} is not listed as available in the selected region.`
      );
    }

    const specs = (machine.specs ?? {}) as Record<string, unknown>;
    const hireTypes = specs.hire_types;

    // Enforce supplier-declared hire types where they are recorded.
    if (Array.isArray(hireTypes)) {
      const supported = hireTypes.filter(
        (value): value is HireType => value === "dry" || value === "wet"
      );

      if (!supported.includes(item.hireType)) {
        throw new Error(
          `${machine.name} is not listed for ${item.hireType} hire.`
        );
      }
    }

    return {
      machineId: machine.id,
      machineName: machine.name,
      quantity: item.quantity,
      hireType: item.hireType,
    };
  });

  const totalUnits = verifiedItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  if (totalUnits > 200) {
    throw new Error("A project package cannot exceed 200 total units.");
  }

  const notesText = [
    `[PROJECT PACKAGE: ${projectName}]`,
    projectDescription,
  ]
    .filter(Boolean)
    .join("\n\n");

  const { data, error } = await supabase
    .from("hire_requests")
    .insert({
      hire_type: verifiedItems.some((item) => item.hireType === "wet")
        ? "wet"
        : "dry",
      start_date: startDate,
      end_date: endDate || null,
      site_address: siteAddress,
      site_postcode: sitePostcode,
      site_contact_name: contactName,
      site_contact_phone: contactPhone,
      site_contact_email: contactEmail,
      notes: notesText,
      region,
      status: "pending",
      fleet_package: verifiedItems,
    })
    .select("id")
    .single();

  if (error || !data?.id) {
    console.error("Failed to insert project inquiry:", error);
    throw new Error("Failed to submit project inquiry.");
  }

  const packageListFormatted = verifiedItems
    .map(
      (item) =>
        `• ${item.quantity}x ${item.machineName} (${item.hireType.toUpperCase()})`
    )
    .join("\n");

  const messageText =
    `🏗️ *NEW MULTI-MACHINE PROJECT INQUIRY (${totalUnits} UNITS)*\n` +
    `----------------------------------------\n` +
    `🏢 *Project:* ${projectName}\n` +
    `📍 *Site Location:* ${siteAddress}, ${sitePostcode} (${region})\n` +
    `📅 *Dates:* ${startDate} → ${endDate || "Open-ended"}\n\n` +
    `🚜 *REQUESTED FLEET PACKAGE:*\n${packageListFormatted}\n\n` +
    `📝 *Scope Notes:* "${projectDescription || "Not supplied"}"\n\n` +
    `👤 *Contractor:* ${contactName}\n` +
    `📞 *Phone:* ${contactPhone}\n` +
    `✉️ *Email:* ${contactEmail}\n` +
    `🔗 *Open in Desk:* https://plantgrid.co.za/admin/requests`;

  const whatsappUrl =
    `https://wa.me/${ADMIN_WHATSAPP_PHONE}?text=${encodeURIComponent(messageText)}`;

  revalidatePath("/admin/requests");
  revalidatePath("/dashboard");

  return {
    success: true,
    requestId: data.id,
    whatsappUrl,
  };
}