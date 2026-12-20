
import { z } from "zod";
import { HIRE_STATUSES } from "@/types/database";

export type ActionResult = { ok: true } | { ok: false; error: string };

export function zodError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Check the form and try again.";
}

const email = z.email({ error: "Enter a valid email address." });

const phone = z
  .string()
  .trim()
  .refine(
    (value) => {
      const digits = value.replace(/\D/g, "");
      return digits.length >= 7 && digits.length <= 15;
    },
    { error: "Enter a valid phone number." }
  );

const password = z
  .string()
  .min(6, { error: "Password must be at least 6 characters." })
  .max(72, { error: "Password is too long." });

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, {
    error: "Choose a valid date.",
  });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, { error: "Enter your password." }).max(72),
});

export const registerSchema = z.object({
  email,
  password,
  companyName: z
    .string()
    .trim()
    .min(2, { error: "Enter your company name." })
    .max(160),
  contactName: z
    .string()
    .trim()
    .min(2, { error: "Enter a contact name." })
    .max(120),
  phone,
});

export const partnerRegisterSchema = registerSchema.extend({
  depotCity: z
    .string()
    .trim()
    .min(2, { error: "Enter the depot city." })
    .max(120),
});

export const hireRequestSchema = z.object({
  machineryId: z.uuid({ error: "Choose a machine from the fleet." }),
  hireType: z.enum(["dry", "wet"], {
    error: "Choose dry or wet hire.",
  }),
  startDate: isoDate,
  endDate: isoDate.nullable(),
  siteAddress: z
    .string()
    .trim()
    .min(3, { error: "Enter the site address." })
    .max(300),
  sitePostcode: z
    .string()
    .trim()
    .min(2, { error: "Enter the postcode." })
    .max(12),
  contactName: z
    .string()
    .trim()
    .min(2, { error: "Enter a contact name." })
    .max(120),
  contactPhone: phone,
  contactEmail: email,
  notes: z.string().trim().max(1000).nullable(),
  website: z.string().max(200).optional(),
});

const money = z
  .number()
  .finite()
  .nonnegative()
  .max(10_000_000)
  .nullable();

export const updateHireSchema = z.object({
  id: z.uuid({ error: "That hire reference is not valid." }),
  status: z.enum(HIRE_STATUSES, {
    error: "Choose a valid pipeline status.",
  }),
  assigned_supplier_name: z.string().trim().max(160).nullable(),
  supplier_cost: money,
  quoted_price_to_customer: money,
});

export const hireIdSchema = z.uuid({
  error: "That hire reference is not valid.",
});

export const machineIdSchema = z.uuid({
  error: "That machine reference is not valid.",
});

const optionalMachineText = z
  .string()
  .trim()
  .max(500)
  .nullable();

const optionalMachineNumber = z
  .number()
  .finite()
  .nonnegative()
  .max(10_000_000)
  .nullable();

export const addMachineSchema = z.object({
  categoryId: z.uuid({
    error: "Choose a valid plant category.",
  }),

  name: z
    .string()
    .trim()
    .min(2, { error: "Enter the equipment name." })
    .max(160),

  make: z
    .string()
    .trim()
    .max(100)
    .nullable(),

  model: z
    .string()
    .trim()
    .max(100)
    .nullable(),

  year: z
    .number()
    .int()
    .min(1950)
    .max(2100)
    .nullable(),

  plantUnitNumber: z
    .string()
    .trim()
    .max(40),

  condition: z.enum(
    ["new", "excellent", "good", "fair", "refurbished"],
    { error: "Choose the machine condition." }
  ),

  operatingHours: optionalMachineNumber,

  weight: optionalMachineNumber,
  enginePower: optionalMachineNumber,
  digDepth: optionalMachineNumber,
  bucketCapacity: optionalMachineNumber,
  liftCapacity: optionalMachineNumber,
  maxLiftHeight: optionalMachineNumber,

  description: z
    .string()
    .trim()
    .max(2000),

  attachments: optionalMachineText,
  additionalFeatures: optionalMachineText,

  hireTypes: z
    .array(z.enum(["dry", "wet"]))
    .min(1, { error: "Select at least one hire arrangement." }),

  operatorAvailable: z.boolean(),

  fuelArrangement: z.enum(
    ["supplier", "contractor", "agreed"],
    { error: "Choose the fuel arrangement." }
  ),

  wholesaleDaily: z
    .number()
    .finite()
    .positive()
    .max(10_000_000, {
      error: "The daily payout rate is too high.",
    }),

  wholesaleWeekly: z
    .number()
    .finite()
    .nonnegative()
    .max(10_000_000)
    .nullable(),

  mobilizationHours: z
    .number()
    .int()
    .min(1)
    .max(720),

  depotLocation: z
    .string()
    .trim()
    .max(160),

  regions: z
    .array(
      z.enum(["kwazulu-natal", "gauteng", "western-cape"])
    )
    .min(1, {
      error: "Select at least one operating region.",
    }),
});
