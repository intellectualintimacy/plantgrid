
// src/types/database.ts

export const HIRE_TYPES = ["dry", "wet"] as const;
export type HireType = (typeof HIRE_TYPES)[number];

export const HIRE_STATUSES = [
  "pending",
  "sourcing",
  "quoted",
  "confirmed",
  "active",
  "off_hired",
  "cancelled",
] as const;
export type HireStatus = (typeof HIRE_STATUSES)[number];

export function isHireType(value: unknown): value is HireType {
  return typeof value === "string" && HIRE_TYPES.some((item) => item === value);
}

export function isHireStatus(value: unknown): value is HireStatus {
  return typeof value === "string" && HIRE_STATUSES.some((item) => item === value);
}

export function parseHireStatus(value: unknown): HireStatus {
  return isHireStatus(value) ? value : "pending";
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  parent_category_id: string | null;
}

/**
 * specs is free-form JSONB. Keys are display-ready or snake_case.
 */
export type MachinerySpecs = Record<string, unknown>;

export interface Machinery {
  id: string;
  category_id: string | null;
  name: string;
  specs: MachinerySpecs;
  base_daily_rate: number;
  base_weekly_rate: number;
  image_url: string | null;
  regions?: string[] | null;
  mobilization_hours: number | null;
  description?: string | null;
  plant_unit_number?: string | null;
  supplier_id?: string | null;
  wholesale_daily_rate?: number | null;
  wholesale_weekly_rate?: number | null;
  is_active: boolean | null;
  created_at: string | null;
}

/** Shape returned by a machinery query with its category relation. */
export interface MachineryWithCategory extends Machinery {
  category: Pick<
    Category,
    "id" | "name" | "slug" | "parent_category_id"
  > | null;
}

/** Full row, for admin/server use only. Never select this on a public page. */
export interface HireRequest {
  id: string;
  customer_id: string | null;
  machinery_id: string | null;
  hire_type: HireType | null;
  start_date: string;
  end_date: string | null;
  site_address: string;
  site_postcode: string;
  site_contact_name: string;
  site_contact_phone: string;
  site_contact_email: string;
  notes: string | null;
  region: string | null;
  status: HireStatus | null;
  assigned_supplier_name: string | null;
  supplier_cost: number | null;
  quoted_price_to_customer: number | null;
  created_at: string | null;
}

/** What the browser is allowed to send. Internal/pricing columns are excluded. */
export type HireRequestInsert = Pick<
  HireRequest,
  | "machinery_id"
  | "hire_type"
  | "start_date"
  | "end_date"
  | "site_address"
  | "site_postcode"
  | "site_contact_name"
  | "site_contact_phone"
  | "site_contact_email"
  | "notes"
  | "region"
> & {
  customer_id?: string | null;
  status?: "pending";
};

/**
 * Columns safe to send to the public marketplace client component.
 * Wholesale rates, yard identity, and fleet numbers stay on the server.
 */
export const PUBLIC_MACHINERY_SELECT =
  "id, category_id, name, specs, base_daily_rate, base_weekly_rate, regions, mobilization_hours, is_active, image_url, created_at, category:categories(id, name, slug, parent_category_id)";

/** Customer portal columns. Broker cost and assigned yard are excluded. */
export const CLIENT_HIRE_SELECT =
  "id, machinery_id, hire_type, start_date, end_date, site_address, site_postcode, notes, status, quoted_price_to_customer, region, created_at";

export interface ClientHireRequest {
  id: string;
  machinery_id: string | null;
  hire_type: HireType | null;
  start_date: string;
  end_date: string | null;
  site_address: string;
  site_postcode: string;
  notes: string | null;
  status: HireStatus;
  quoted_price_to_customer: number | null;
  region: string | null;
  created_at: string | null;
}

function record(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
}

function text(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function finite(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (
    typeof value === "string" &&
    value.trim() &&
    Number.isFinite(Number(value))
  ) {
    return Number(value);
  }

  return null;
}

function isSpecs(value: unknown): value is MachinerySpecs {
  const row = record(value);
  if (!row) return false;

  return Object.values(row).every(
    (item) =>
      item === null ||
      typeof item === "string" ||
      typeof item === "number" ||
      typeof item === "boolean"
  );
}

/** Copies only public machine fields. Broker columns cannot survive this mapper. */
export function toPublicMachinery(
  value: unknown
): MachineryWithCategory | null {
  const row = record(value);

  if (!row || typeof row.id !== "string" || typeof row.name !== "string") {
    return null;
  }

  const categoryRow = record(row.category);

  const category =
    categoryRow &&
    typeof categoryRow.id === "string" &&
    typeof categoryRow.name === "string" &&
    typeof categoryRow.slug === "string"
      ? {
          id: categoryRow.id,
          name: categoryRow.name,
          slug: categoryRow.slug,
          parent_category_id: text(categoryRow.parent_category_id),
        }
      : null;

  return {
    id: row.id,
    category_id: text(row.category_id),
    name: row.name,
    specs: isSpecs(row.specs) ? row.specs : {},
    base_daily_rate: finite(row.base_daily_rate) ?? 0,
    base_weekly_rate: finite(row.base_weekly_rate) ?? 0,
    regions: Array.isArray(row.regions)
      ? row.regions.filter(
          (item): item is string => typeof item === "string"
        )
      : null,
    mobilization_hours: finite(row.mobilization_hours),
    is_active: typeof row.is_active === "boolean" ? row.is_active : null,
    image_url: text(row.image_url),
    created_at: text(row.created_at),
    category,
  };
}

/** Customer DTO. assigned_supplier_name and supplier_cost are never copied. */
export function toClientHire(value: unknown): ClientHireRequest | null {
  const row = record(value);

  if (!row || typeof row.id !== "string") {
    return null;
  }

  return {
    id: row.id,
    machinery_id: text(row.machinery_id),
    hire_type: isHireType(row.hire_type) ? row.hire_type : null,
    start_date: text(row.start_date) ?? "",
    end_date: text(row.end_date),
    site_address: text(row.site_address) ?? "",
    site_postcode: text(row.site_postcode) ?? "",
    notes: text(row.notes),
    status: parseHireStatus(row.status),
    quoted_price_to_customer: finite(row.quoted_price_to_customer),
    region: text(row.region),
    created_at: text(row.created_at),
  };
}

export function toCategory(value: unknown): Category | null {
  const row = record(value);

  if (!row || typeof row.id !== "string" || typeof row.name !== "string") {
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    slug: text(row.slug) ?? "",
    description: text(row.description),
    image_url: text(row.image_url),
    parent_category_id: text(row.parent_category_id),
  };
}
