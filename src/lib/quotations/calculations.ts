
/**
 * PlantGrid quotation calculation engine.
 *
 * Commercial rules:
 * - Equipment hire receives a 10% PlantGrid markup.
 * - Transport and other charges receive no automatic markup.
 * - Daily hire uses inclusive calendar days.
 * - Weekly hire rounds up to complete 7-day periods.
 * - Fixed hire is one agreed amount per unit for the entire period.
 * - VAT is zero because PlantGrid is currently not VAT registered.
 *
 * All monetary calculations are performed in ZAR.
 */

export type QuoteItemType = "equipment" | "transport" | "other";

export type RateBasis = "daily" | "weekly" | "fixed";

export type HireType = "dry" | "wet";

export type QuoteLineInput = {
  itemType: QuoteItemType;
  description: string;

  quantity: number;

  /**
   * Supplier's wholesale rate per unit.
   * For transport and other charges, this is the agreed underlying cost.
   */
  supplierRate: number;

  /**
   * Pricing basis applies to equipment.
   * Transport and other charges are treated as fixed amounts.
   */
  rateBasis?: RateBasis | null;

  /**
   * Required for equipment lines.
   */
  hireType?: HireType | null;

  /**
   * PlantGrid markup percentage.
   * Equipment defaults to 10%.
   * Transport and other charges default to 0%.
   */
  markupRate?: number;

  machineryId?: string | null;
};

export type CalculatedQuoteLine = {
  itemType: QuoteItemType;
  description: string;
  quantity: number;

  hireType: HireType | null;
  rateBasis: RateBasis | null;

  supplierRate: number;
  markupRate: number;
  markupAmount: number;

  customerRate: number;

  billablePeriods: number;
  lineTotal: number;

  machineryId: string | null;
};

export type QuoteTotals = {
  equipmentTotal: number;
  logisticsTotal: number;
  otherChargesTotal: number;

  subtotalExclVat: number;
  vatAmount: number;
  totalInclVat: number;

  supplierTotal: number;
  margin: number;
};

const DEFAULT_EQUIPMENT_MARKUP = 10;
const VAT_RATE = 0;

/**
 * Round monetary amounts to two decimal places.
 */
export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) {
    throw new Error("Invalid monetary amount.");
  }

  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Validate a non-negative monetary value.
 */
function validateMoney(value: number, fieldName: string): void {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0
  ) {
    throw new Error(`${fieldName} must be a valid non-negative amount.`);
  }
}

/**
 * Validate a positive quantity.
 */
function validateQuantity(quantity: number): void {
  if (
    typeof quantity !== "number" ||
    !Number.isFinite(quantity) ||
    quantity <= 0
  ) {
    throw new Error("Quantity must be greater than zero.");
  }
}

/**
 * Convert YYYY-MM-DD into a UTC date.
 *
 * Using UTC avoids daylight-saving and timezone differences
 * affecting the inclusive hire duration.
 */
function parseDate(dateString: string): Date {
  if (
    typeof dateString !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(dateString)
  ) {
    throw new Error("A valid hire date is required.");
  }

  const date = new Date(`${dateString}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== dateString
  ) {
    throw new Error("The supplied hire date is invalid.");
  }

  return date;
}

/**
 * Calculate the number of billable periods.
 *
 * Daily:
 *   1 day = 1 period
 *   5 days = 5 periods
 *
 * Weekly:
 *   1-7 days = 1 period
 *   8-14 days = 2 periods
 *   15-21 days = 3 periods
 *
 * Fixed:
 *   One agreed amount for the entire hire period.
 */
export function calculateBillablePeriods(
  startDateString: string,
  endDateString: string,
  basis: RateBasis
): number {
  const startDate = parseDate(startDateString);
  const endDate = parseDate(endDateString);

  const millisecondsPerDay = 24 * 60 * 60 * 1000;

  const differenceInDays = Math.round(
    (endDate.getTime() - startDate.getTime()) /
      millisecondsPerDay
  );

  if (differenceInDays < 0) {
    throw new Error("Hire end date cannot be before the start date.");
  }

  // Inclusive duration: a hire starting and ending on the
  // same date is one billable day.
  const totalDays = differenceInDays + 1;

  switch (basis) {
    case "daily":
      return totalDays;

    case "weekly":
      return Math.ceil(totalDays / 7);

    case "fixed":
      return 1;

    default:
      throw new Error("Unsupported pricing basis.");
  }
}

/**
 * Calculate one quotation line.
 *
 * Equipment:
 *   Supplier rate + 10% markup.
 *
 * Transport:
 *   Supplier rate with no automatic markup.
 *
 * Other:
 *   Supplier rate with no automatic markup.
 *
 * Markup is applied to the equipment rate before
 * multiplying by quantity and billable periods.
 */
export function calculateQuoteLine(
  line: QuoteLineInput,
  startDate: string,
  endDate: string
): CalculatedQuoteLine {
  if (!line || typeof line !== "object") {
    throw new Error("Invalid quotation line.");
  }

  if (
    !["equipment", "transport", "other"].includes(line.itemType)
  ) {
    throw new Error("Unsupported quotation item type.");
  }

  if (
    typeof line.description !== "string" ||
    !line.description.trim()
  ) {
    throw new Error("Every quotation line needs a description.");
  }

  validateQuantity(line.quantity);
  validateMoney(line.supplierRate, "Supplier rate");

  let markupRate = 0;
  let rateBasis: RateBasis | null = null;
  let hireType: HireType | null = null;
  let billablePeriods = 1;

  if (line.itemType === "equipment") {
    if (
      line.rateBasis !== "daily" &&
      line.rateBasis !== "weekly" &&
      line.rateBasis !== "fixed"
    ) {
      throw new Error(
        `Select a valid pricing basis for "${line.description}".`
      );
    }

    if (line.hireType !== "dry" && line.hireType !== "wet") {
      throw new Error(
        `Select dry or wet hire for "${line.description}".`
      );
    }

    rateBasis = line.rateBasis;
    hireType = line.hireType;

    markupRate =
      line.markupRate === undefined
        ? DEFAULT_EQUIPMENT_MARKUP
        : line.markupRate;

    if (
      !Number.isFinite(markupRate) ||
      markupRate < 0 ||
      markupRate > 100
    ) {
      throw new Error("Markup must be between 0% and 100%.");
    }

    billablePeriods = calculateBillablePeriods(
      startDate,
      endDate,
      rateBasis
    );
  } else {
    // Transport and other agreed charges are fixed line amounts.
    // They are not automatically multiplied by hire duration.
    markupRate = 0;
    billablePeriods = 1;
  }

  const supplierLineTotal = roundCurrency(
    line.supplierRate * line.quantity * billablePeriods
  );

  const markupAmount =
    line.itemType === "equipment"
      ? roundCurrency(supplierLineTotal * (markupRate / 100))
      : 0;

  const customerLineTotal = roundCurrency(
    supplierLineTotal + markupAmount
  );

  // This is the customer-facing rate per unit per period,
  // including the equipment markup where applicable.
  const customerRate = roundCurrency(
    line.supplierRate * (1 + markupRate / 100)
  );

  return {
    itemType: line.itemType,
    description: line.description.trim(),
    quantity: line.quantity,

    hireType,
    rateBasis,

    supplierRate: roundCurrency(line.supplierRate),
    markupRate,
    markupAmount,

    customerRate,

    billablePeriods,
    lineTotal: customerLineTotal,

    machineryId: line.machineryId ?? null,
  };
}

/**
 * Calculate the quotation totals.
 *
 * Customer-facing:
 * - Equipment total
 * - Transport/logistics total
 * - Other charges
 * - Subtotal
 * - VAT
 * - Final total
 *
 * Internal:
 * - Supplier total
 * - PlantGrid gross margin
 *
 * Internal values must not be displayed on customer-facing PDFs.
 */
export function calculateQuoteTotals(
  lines: CalculatedQuoteLine[]
): QuoteTotals {
  if (!Array.isArray(lines) || lines.length === 0) {
    throw new Error("A quotation must contain at least one line item.");
  }

  let equipmentTotal = 0;
  let logisticsTotal = 0;
  let otherChargesTotal = 0;

  let supplierTotal = 0;
  let margin = 0;

  for (const line of lines) {
    validateMoney(line.lineTotal, "Line total");
    validateMoney(line.supplierRate, "Supplier rate");
    validateMoney(line.markupAmount, "Markup amount");

    const supplierLineTotal = roundCurrency(
      line.supplierRate *
        line.quantity *
        line.billablePeriods
    );

    supplierTotal += supplierLineTotal;
    margin += line.markupAmount;

    switch (line.itemType) {
      case "equipment":
        equipmentTotal += line.lineTotal;
        break;

      case "transport":
        logisticsTotal += line.lineTotal;
        break;

      case "other":
        otherChargesTotal += line.lineTotal;
        break;
    }
  }

  equipmentTotal = roundCurrency(equipmentTotal);
  logisticsTotal = roundCurrency(logisticsTotal);
  otherChargesTotal = roundCurrency(otherChargesTotal);

  supplierTotal = roundCurrency(supplierTotal);
  margin = roundCurrency(margin);

  const subtotalExclVat = roundCurrency(
    equipmentTotal + logisticsTotal + otherChargesTotal
  );

  const vatAmount = roundCurrency(
    subtotalExclVat * VAT_RATE
  );

  const totalInclVat = roundCurrency(
    subtotalExclVat + vatAmount
  );

  return {
    equipmentTotal,
    logisticsTotal,
    otherChargesTotal,

    subtotalExclVat,
    vatAmount,
    totalInclVat,

    supplierTotal,
    margin,
  };
}
