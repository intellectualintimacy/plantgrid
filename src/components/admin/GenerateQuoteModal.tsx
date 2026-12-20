
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  FileCheck2,
  Plus,
  Trash2,
  RotateCcw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { createQuotationDraft } from "@/app/admin/quotations/actions";

type HireType = "dry" | "wet";
type RateBasis = "daily" | "weekly" | "fixed";
type ItemType = "equipment" | "transport" | "other";

interface FleetPackageItem {
  machineId: string;
  machineName: string;
  quantity: number;
  hireType: string;
}

interface RequestDetails {
  id: string;
  site_contact_name: string;
  site_contact_phone: string;
  site_contact_email: string;
  site_address: string;
  site_postcode: string;
  start_date: string;
  end_date: string | null;
  hire_type: string | null;
  machinery_id: string | null;
  assigned_supplier_name: string | null;
  supplier_cost: number | null;
  quoted_price_to_customer: number | null;
}

interface Props {
  request: RequestDetails;
  machineName: string;
  defaultSupplierCost: number;
  fleetPackage?: FleetPackageItem[] | null;
}

interface QuoteLine {
  id: string;
  machineryId: string | null;
  description: string;
  itemType: ItemType;
  quantity: string;
  supplierRate: string;
  rateBasis: RateBasis | null;
  hireType: HireType | null;
}

const MARKUP_RATE = 10;
const DEFAULT_VALIDITY_DAYS = 7;

const money = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function makeId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function validAmount(value: string): number {
  if (!value.trim()) return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function validQuantity(value: string): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 0;
}

function getPeriods(
  startDate: string,
  endDate: string | null,
  basis: RateBasis | null
): number {
  if (!basis || basis === "fixed") return 1;
  if (!endDate) return 0;

  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end < start
  ) {
    return 0;
  }

  const days =
    Math.floor((end.getTime() - start.getTime()) / 86400000) + 1;

  return basis === "weekly" ? Math.ceil(days / 7) : days;
}

function createEquipmentLine(
  description: string,
  quantity: number,
  supplierRate: number,
  hireType: HireType,
  machineryId: string | null
): QuoteLine {
  return {
    id: makeId(),
    machineryId,
    description,
    itemType: "equipment",
    quantity: String(Math.max(1, quantity)),
    supplierRate: supplierRate > 0 ? String(supplierRate) : "",
    rateBasis: "daily",
    hireType,
  };
}

function createChargeLine(
  description: string,
  itemType: "transport" | "other"
): QuoteLine {
  return {
    id: makeId(),
    machineryId: null,
    description,
    itemType,
    quantity: "1",
    supplierRate: "",
    rateBasis: null,
    hireType: null,
  };
}

export default function GenerateQuoteModal({
  request,
  machineName,
  defaultSupplierCost,
  fleetPackage,
}: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [savedQuote, setSavedQuote] = useState<{
    id: string;
    quote_number: string;
    revision: number;
  } | null>(null);

  const [validityDays, setValidityDays] = useState(
    String(DEFAULT_VALIDITY_DAYS)
  );

  const [signatoryName, setSignatoryName] = useState("");
  const [signatoryDesignation, setSignatoryDesignation] =
    useState("Director");

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const hasSignatureRef = useRef(false);

  const [hasSignature, setHasSignature] = useState(false);
  const [showAuthorisation, setShowAuthorisation] = useState(true);

  const [lines, setLines] = useState<QuoteLine[]>(() => {
    if (fleetPackage?.length) {
      return fleetPackage.map((item) =>
        createEquipmentLine(
          item.machineName,
          item.quantity,
          defaultSupplierCost,
          item.hireType === "wet" ? "wet" : "dry",
          item.machineId || null
        )
      );
    }

    return [
      createEquipmentLine(
        machineName,
        1,
        defaultSupplierCost || request.supplier_cost || 0,
        request.hire_type === "wet" ? "wet" : "dry",
        request.machinery_id
      ),
    ];
  });

  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const updateLine = (
    id: string,
    updates: Partial<QuoteLine>
  ) => {
    setLines((current) =>
      current.map((line) =>
        line.id === id ? { ...line, ...updates } : line
      )
    );
  };

  const addEquipment = () => {
    setLines((current) => [
      ...current,
      createEquipmentLine(
        "Additional equipment",
        1,
        0,
        "dry",
        null
      ),
    ]);
  };

  const addTransport = () => {
    setLines((current) => [
      ...current,
      createChargeLine("Mobilisation / Delivery", "transport"),
    ]);
  };

  const addOtherCharge = () => {
    setLines((current) => [
      ...current,
      createChargeLine("Additional agreed charge", "other"),
    ]);
  };

  const removeLine = (id: string) => {
    setLines((current) => current.filter((line) => line.id !== id));
  };

  const calculations = useMemo(() => {
    let supplierTotal = 0;
    let equipmentSubtotal = 0;
    let logisticsTotal = 0;
    let otherCharges = 0;
    let totalMarkup = 0;

    const calculatedLines = lines.map((line) => {
      const quantity = validQuantity(line.quantity);
      const supplierRate = validAmount(line.supplierRate);

      const periods = getPeriods(
        request.start_date,
        request.end_date,
        line.rateBasis
      );

      const markupRate =
        line.itemType === "equipment" ? MARKUP_RATE : 0;

      const supplierAmount =
        supplierRate * quantity * periods;

      const markupAmount =
        supplierAmount * markupRate / 100;

      const lineTotal = supplierAmount + markupAmount;

      supplierTotal += supplierAmount;
      totalMarkup += markupAmount;

      if (line.itemType === "equipment") {
        equipmentSubtotal += lineTotal;
      } else if (line.itemType === "transport") {
        logisticsTotal += lineTotal;
      } else {
        otherCharges += lineTotal;
      }

      return {
        ...line,
        quantityNumber: quantity,
        supplierRateNumber: supplierRate,
        periods,
        markupRate,
        markupAmount,
        customerRate: supplierRate * (1 + markupRate / 100),
        supplierAmount,
        lineTotal,
      };
    });

    return {
      lines: calculatedLines,
      supplierTotal,
      equipmentSubtotal,
      logisticsTotal,
      otherCharges,
      totalMarkup,
      subtotal:
        equipmentSubtotal + logisticsTotal + otherCharges,
      vat: 0,
      total:
        equipmentSubtotal + logisticsTotal + otherCharges,
    };
  }, [lines, request.start_date, request.end_date]);

  const validationErrors = useMemo(() => {
    const errors: string[] = [];

    if (lines.length === 0) {
      errors.push("Add at least one equipment or charge line.");
    }

    for (const [index, line] of lines.entries()) {
      const quantity = validQuantity(line.quantity);
      const rate = Number(line.supplierRate);

      if (!line.description.trim()) {
        errors.push(`Line ${index + 1}: Description is required.`);
      }

      if (!quantity) {
        errors.push(`Line ${index + 1}: Quantity must be a whole number above zero.`);
      }

      if (
        !line.supplierRate.trim() ||
        !Number.isFinite(rate) ||
        rate < 0
      ) {
        errors.push(`Line ${index + 1}: Enter a valid supplier or charge rate.`);
      }

      if (line.itemType === "equipment" && !line.rateBasis) {
        errors.push(`Line ${index + 1}: Select a pricing basis.`);
      }

      if (
        line.itemType === "equipment" &&
        line.rateBasis !== "fixed" &&
        !request.end_date
      ) {
        errors.push(`Line ${index + 1}: An end date is required for daily or weekly pricing.`);
      }

      if (
        line.itemType === "equipment" &&
        line.rateBasis &&
        line.rateBasis !== "fixed" &&
        getPeriods(
          request.start_date,
          request.end_date,
          line.rateBasis
        ) < 1
      ) {
        errors.push(`Line ${index + 1}: The hire dates are invalid.`);
      }
    }

    if (!request.site_contact_name.trim()) {
      errors.push("Customer name is missing.");
    }

    if (!request.site_contact_email.trim()) {
      errors.push("Customer email is missing.");
    }

    const days = Number(validityDays);
    if (!Number.isInteger(days) || days < 1 || days > 30) {
      errors.push("Quotation validity must be between 1 and 30 days.");
    }

    return errors;
  }, [lines, request, validityDays]);

  // Signature canvas: black ink on a white background.
  useEffect(() => {
    if (!open || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");

    if (!context) return;

    context.strokeStyle = "#111827";
    context.lineWidth = 2.5;
    context.lineCap = "round";
    context.lineJoin = "round";
  }, [open]);

  function getCanvasPoint(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();

    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function startSignature(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context) return;

    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);

    const point = getCanvasPoint(event);

    drawingRef.current = true;
    context.beginPath();
    context.moveTo(point.x, point.y);
  }

  function drawSignature(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;

    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context) return;

    event.preventDefault();

    const point = getCanvasPoint(event);

    context.lineTo(point.x, point.y);
    context.stroke();

    if (!hasSignatureRef.current) {
      hasSignatureRef.current = true;
      setHasSignature(true);
    }
  }

  function stopSignature() {
    drawingRef.current = false;
  }

  function clearSignature() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context) return;

    context.clearRect(0, 0, canvas.width, canvas.height);

    hasSignatureRef.current = false;
    setHasSignature(false);
  }

  async function saveDraft() {
    setError("");

    if (validationErrors.length > 0) {
      setError(validationErrors[0]);
      return;
    }

    if (!signatoryName.trim()) {
      setError("Enter the authorised signatory's full name.");
      return;
    }

    if (!signatoryDesignation.trim()) {
      setError("Enter the signatory's designation.");
      return;
    }

    if (!hasSignature) {
      setError("The authorised signatory must provide a signature.");
      return;
    }

    setLoading(true);

    try {
      const canvas = canvasRef.current;

      if (!canvas) {
        setError("Please provide your signature.");
        return;
      }

      const signatureDataUrl = canvas.toDataURL("image/png");

      const result = await createQuotationDraft({
        hireRequestId: request.id,
        validityDays: Number(validityDays),
        signatoryName: signatoryName.trim(),
        signatoryDesignation: signatoryDesignation.trim(),
        signatureDataUrl,
        lines: lines.map((line) => ({
          description: line.description,
          itemType: line.itemType,
          quantity: validQuantity(line.quantity),
          supplierRate: validAmount(line.supplierRate),
          rateBasis: line.rateBasis,
          hireType: line.hireType,
          machineryId: line.machineryId,
        })),
      });

      if (!result.ok) {
        setError(result.error || "The quotation draft could not be saved.");
        return;
      }

      setSavedQuote({
        id: result.quotation.id,
        quote_number: result.quotation.quote_number,
        revision: result.quotation.revision,
      });
    } catch (err) {
      console.error("Quotation draft failed:", err);
      setError("An unexpected error occurred while saving the quotation.");
    } finally {
      setLoading(false);
    }
  }

  function closeModal(nextOpen: boolean) {
    if (loading) return;

    setOpen(nextOpen);

    if (!nextOpen) {
      setError("");
      setSavedQuote(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={closeModal}>
        <DialogTrigger
            className="inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-3 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
        >
            Generate Quote
        </DialogTrigger>

      <DialogContent className="max-h-[94vh] overflow-y-auto border-zinc-800 bg-zinc-950 p-5 text-zinc-100 sm:max-w-4xl sm:p-7">
        <DialogHeader className="border-b border-white/10 pb-4 text-left">
          <div className="mb-1 flex items-center gap-2">
            <span className="rounded bg-amber-400 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-zinc-950">
              Dispatch Desk
            </span>
            <span className="text-[11px] text-zinc-500">
              Request {request.id.slice(0, 8).toUpperCase()}
            </span>
          </div>

          <DialogTitle className="text-lg font-semibold text-white">
            Prepare customer quotation
          </DialogTitle>

          <DialogDescription className="text-xs text-zinc-400">
            Configure equipment, commercial rates and authorisation.
            This creates a draft, not an issued quotation.
          </DialogDescription>
        </DialogHeader>

        {savedQuote ? (
          <div className="space-y-5 py-6">
            <div className="flex items-start gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-400" />

              <div className="space-y-1">
                <p className="font-semibold text-emerald-300">
                  Quotation draft saved
                </p>
                <p className="text-sm text-zinc-300">
                  {savedQuote.quote_number}
                </p>
                <p className="text-xs text-zinc-500">
                  Revision {savedQuote.revision}. The quotation has not yet
                  been issued to the customer.
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-white/10 bg-zinc-900/50 p-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Draft financial summary
              </p>

              <div className="space-y-2 text-sm">
                <SummaryRow
                  label="Equipment hire"
                  value={money.format(calculations.equipmentSubtotal)}
                />
                <SummaryRow
                  label="Logistics"
                  value={money.format(calculations.logisticsTotal)}
                />
                <SummaryRow
                  label="Other charges"
                  value={money.format(calculations.otherCharges)}
                />

                <div className="border-t border-white/10 pt-3">
                  <SummaryRow
                    label="Total payable"
                    value={money.format(calculations.total)}
                    strong
                  />
                  <p className="mt-1 text-[10px] text-zinc-500">
                    No VAT charged. PlantGrid is currently not VAT registered.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <Link
                href={`/admin/quotations/${savedQuote.id}`}
                className="inline-flex h-10 items-center justify-center rounded-md bg-amber-400 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-amber-300"
              >
                Review quotation
              </Link>

              <Link
                href="/admin/quotations"
                className="inline-flex h-10 items-center justify-center rounded-md border border-white/10 px-4 py-2 text-sm font-medium text-zinc-300 transition hover:bg-white/5"
              >
                View quotations
              </Link>
              
              <Button
                type="button"
                variant="ghost"
                onClick={() => closeModal(false)}
                className="text-zinc-400 hover:text-white"
              >
                Close
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-6 py-2">
            {/* Customer details */}
            <section className="space-y-3">
              <SectionHeading
                title="Customer and project"
                description="Details populated from the original hire request."
              />

              <div className="grid gap-3 rounded-lg border border-white/10 bg-zinc-900/40 p-4 sm:grid-cols-2">
                <Detail label="Customer" value={request.site_contact_name} />
                <Detail label="Contact number" value={request.site_contact_phone} />
                <Detail label="Email address" value={request.site_contact_email} />
                <Detail
                  label="Hire arrangement"
                  value={(request.hire_type || "dry").toUpperCase() + " HIRE"}
                />
                <Detail
                  label="Project site"
                  value={`${request.site_address}, ${request.site_postcode}`}
                />
                <Detail
                  label="Hire period"
                  value={`${request.start_date} → ${request.end_date || "Open-ended"}`}
                />
              </div>
            </section>

            {/* Equipment and charge lines */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <SectionHeading
                  title="Equipment and charges"
                  description="Set the supplier rate and billing basis for every item."
                />

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addEquipment}
                    className="h-8 border-white/10 bg-zinc-900 text-xs"
                  >
                    <Plus className="mr-1.5 h-3 w-3" />
                    Equipment
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addTransport}
                    className="h-8 border-white/10 bg-zinc-900 text-xs"
                  >
                    <Plus className="mr-1.5 h-3 w-3" />
                    Logistics
                  </Button>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addOtherCharge}
                    className="h-8 border-white/10 bg-zinc-900 text-xs"
                  >
                    <Plus className="mr-1.5 h-3 w-3" />
                    Other
                  </Button>
                </div>
              </div>

              <div className="space-y-3">
                {calculations.lines.map((line, index) => {
                  const isCollapsed = collapsed[line.id];

                  return (
                    <div
                      key={line.id}
                      className="overflow-hidden rounded-lg border border-white/10 bg-zinc-900/40"
                    >
                      <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white">
                            {line.description || `Line ${index + 1}`}
                          </p>
                          <p className="mt-0.5 text-[10px] uppercase tracking-wider text-zinc-500">
                            {line.itemType}
                            {line.itemType === "equipment" &&
                              ` · ${line.hireType} hire`}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold tabular-nums text-zinc-300">
                            {money.format(line.lineTotal)}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              setCollapsed((current) => ({
                                ...current,
                                [line.id]: !current[line.id],
                              }))
                            }
                            className="rounded p-1 text-zinc-500 hover:text-white"
                            aria-label="Toggle line details"
                          >
                            {isCollapsed ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronUp className="h-4 w-4" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => removeLine(line.id)}
                            className="rounded p-1 text-zinc-500 hover:text-red-400"
                            aria-label="Remove line"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {!isCollapsed && (
                        <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
                          <Field label="Description" className="sm:col-span-2">
                            <Input
                              value={line.description}
                              onChange={(event) =>
                                updateLine(line.id, {
                                  description: event.target.value,
                                })
                              }
                              className="h-9 border-zinc-700 bg-zinc-950 text-xs"
                            />
                          </Field>

                          <Field label="Line type">
                            <select
                              value={line.itemType}
                              onChange={(event) => {
                                const itemType = event.target.value as ItemType;

                                updateLine(line.id, {
                                  itemType,
                                  rateBasis:
                                    itemType === "equipment" ? "daily" : null,
                                  hireType:
                                    itemType === "equipment" ? "dry" : null,
                                  machineryId:
                                    itemType === "equipment"
                                      ? line.machineryId
                                      : null,
                                });
                              }}
                              className="h-9 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 text-xs"
                            >
                              <option value="equipment">Equipment hire</option>
                              <option value="transport">Transport / logistics</option>
                              <option value="other">Other charge</option>
                            </select>
                          </Field>

                          <Field label="Quantity">
                            <Input
                              type="number"
                              min="1"
                              step="1"
                              value={line.quantity}
                              onChange={(event) =>
                                updateLine(line.id, {
                                  quantity: event.target.value,
                                })
                              }
                              className="h-9 border-zinc-700 bg-zinc-950 text-xs"
                            />
                          </Field>

                          <Field label="Supplier / agreed rate (R)">
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              value={line.supplierRate}
                              onChange={(event) =>
                                updateLine(line.id, {
                                  supplierRate: event.target.value,
                                })
                              }
                              placeholder="0.00"
                              className="h-9 border-zinc-700 bg-zinc-950 text-xs"
                            />
                          </Field>

                          {line.itemType === "equipment" && (
                            <>
                              <Field label="Pricing basis">
                                <select
                                  value={line.rateBasis ?? "daily"}
                                  onChange={(event) =>
                                    updateLine(line.id, {
                                      rateBasis: event.target.value as RateBasis,
                                    })
                                  }
                                  className="h-9 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 text-xs"
                                >
                                  <option value="daily">Daily rate</option>
                                  <option value="weekly">Weekly rate</option>
                                  <option value="fixed">Fixed hire price</option>
                                </select>
                              </Field>

                              <Field label="Hire arrangement">
                                <select
                                  value={line.hireType ?? "dry"}
                                  onChange={(event) =>
                                    updateLine(line.id, {
                                      hireType: event.target.value as HireType,
                                    })
                                  }
                                  className="h-9 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 text-xs"
                                >
                                  <option value="dry">Dry hire</option>
                                  <option value="wet">Wet hire</option>
                                </select>
                              </Field>
                            </>
                          )}

                          <div className="rounded-md bg-zinc-950/80 p-3 sm:col-span-2 lg:col-span-3">
                            <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                              <MiniMetric
                                label="Billable periods"
                                value={
                                  line.itemType === "equipment" &&
                                  line.rateBasis !== "fixed"
                                    ? String(line.periods || "—")
                                    : "1"
                                }
                              />
                              <MiniMetric
                                label="Customer rate"
                                value={money.format(line.customerRate)}
                              />
                              <MiniMetric
                                label="PlantGrid markup"
                                value={money.format(line.markupAmount)}
                              />
                              <MiniMetric
                                label="Line total"
                                value={money.format(line.lineTotal)}
                                highlight
                              />
                            </div>

                            {line.itemType === "equipment" && (
                              <p className="mt-2 text-[10px] text-zinc-500">
                                10% markup is applied to equipment hire only.
                                {line.rateBasis === "fixed"
                                  ? " Fixed rate covers the complete quoted hire period."
                                  : line.rateBasis === "weekly"
                                  ? " Partial weeks are billed as complete weeks."
                                  : " Daily pricing uses inclusive calendar days."}
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Financial summary */}
            <section className="rounded-lg border border-white/10 bg-zinc-900/50 p-4">
              <SectionHeading
                title="Quotation summary"
                description="Internal supplier costs and markup are not displayed on the customer PDF."
              />

              <div className="mt-4 space-y-2 text-sm">
                <SummaryRow
                  label="Supplier cost"
                  value={money.format(calculations.supplierTotal)}
                  muted
                />
                <SummaryRow
                  label="PlantGrid equipment markup"
                  value={money.format(calculations.totalMarkup)}
                  muted
                />
                <SummaryRow
                  label="Equipment hire"
                  value={money.format(calculations.equipmentSubtotal)}
                />
                <SummaryRow
                  label="Transport / logistics"
                  value={money.format(calculations.logisticsTotal)}
                />
                <SummaryRow
                  label="Other charges"
                  value={money.format(calculations.otherCharges)}
                />

                <div className="border-t border-white/10 pt-3">
                  <SummaryRow
                    label="Total payable"
                    value={money.format(calculations.total)}
                    strong
                  />
                </div>

                <p className="pt-1 text-[10px] text-zinc-500">
                  VAT is not charged. PlantGrid is currently not VAT registered.
                </p>
              </div>
            </section>

            {/* Quotation validity */}
            <section className="grid gap-4 sm:grid-cols-2">
              <Field label="Quotation validity (calendar days)">
                <Input
                  type="number"
                  min="1"
                  max="30"
                  value={validityDays}
                  onChange={(event) => setValidityDays(event.target.value)}
                  className="h-10 border-zinc-700 bg-zinc-900 text-sm"
                />
              </Field>

              <div className="flex items-end pb-2 text-[11px] text-zinc-500">
                Equipment availability remains subject to supplier confirmation.
              </div>
            </section>

            {/* Authorisation */}
            <section className="overflow-hidden rounded-lg border border-white/10">
              <button
                type="button"
                onClick={() => setShowAuthorisation((value) => !value)}
                className="flex w-full items-center justify-between px-4 py-3 text-left"
              >
                <div>
                  <p className="text-sm font-semibold text-white">
                    Director authorisation
                  </p>
                  <p className="mt-0.5 text-[10px] text-zinc-500">
                    Drawn signature and typed signatory details
                  </p>
                </div>
                {showAuthorisation ? (
                  <ChevronUp className="h-4 w-4 text-zinc-500" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-zinc-500" />
                )}
              </button>

              {showAuthorisation && (
                <div className="space-y-4 border-t border-white/10 p-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Full name">
                      <Input
                        value={signatoryName}
                        onChange={(event) =>
                          setSignatoryName(event.target.value)
                        }
                        placeholder="Authorised director's name"
                        className="h-9 border-zinc-700 bg-zinc-900 text-xs"
                      />
                    </Field>

                    <Field label="Designation">
                      <Input
                        value={signatoryDesignation}
                        onChange={(event) =>
                          setSignatoryDesignation(event.target.value)
                        }
                        placeholder="Director"
                        className="h-9 border-zinc-700 bg-zinc-900 text-xs"
                      />
                    </Field>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs text-zinc-400">
                        Draw signature
                      </Label>

                      <button
                        type="button"
                        onClick={clearSignature}
                        className="flex items-center gap-1 text-[10px] text-zinc-500 hover:text-white"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Clear
                      </button>
                    </div>

                    <div className="overflow-hidden rounded-md border border-zinc-700 bg-white">
                      <canvas
                        ref={canvasRef}
                        width={900}
                        height={180}
                        onPointerDown={startSignature}
                        onPointerMove={drawSignature}
                        onPointerUp={stopSignature}
                        onPointerCancel={stopSignature}
                        onPointerLeave={stopSignature}
                        className="h-28 w-full touch-none cursor-crosshair"
                      />
                    </div>

                    <p className="text-[10px] text-zinc-500">
                      Use a mouse, stylus or touchscreen to sign.
                    </p>

                    {hasSignature && (
                      <p className="flex items-center gap-1 text-[10px] text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" />
                        Signature captured in this session.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* Validation / errors */}
            {error && (
              <div className="flex items-start gap-2 rounded-md border border-red-500/30 bg-red-500/5 p-3 text-xs text-red-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            {!error && validationErrors.length > 0 && (
              <p className="text-[11px] text-zinc-500">
                Complete all required pricing and request details before saving.
              </p>
            )}

            {/* Actions */}
            <div className="flex flex-col-reverse justify-between gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center">
              <p className="text-[10px] text-zinc-500">
                Saving creates a draft. It does not issue or send the quotation.
              </p>

              <Button
                type="button"
                onClick={saveDraft}
                disabled={loading || validationErrors.length > 0 || !hasSignature}
                className="h-10 bg-amber-400 px-5 text-xs font-bold text-zinc-950 hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving draft...
                  </>
                ) : (
                  <>
                    <FileCheck2 className="mr-2 h-4 w-4" />
                    Save quotation draft
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function SectionHeading({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-white">{title}</h3>
      {description && (
        <p className="mt-0.5 text-[11px] text-zinc-500">{description}</p>
      )}
    </div>
  );
}

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <Label className="text-[11px] text-zinc-400">{label}</Label>
      {children}
    </div>
  );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[10px] uppercase tracking-wider text-zinc-500">
        {label}
      </p>
      <p className="mt-0.5 break-words text-xs text-zinc-200">
        {value || "Not provided"}
      </p>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  strong = false,
  muted = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
  muted?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span
        className={
          strong
            ? "font-semibold text-white"
            : muted
              ? "text-xs text-zinc-500"
              : "text-xs text-zinc-300"
        }
      >
        {label}
      </span>

      <span
        className={
          strong
            ? "text-base font-bold tabular-nums text-amber-400"
            : "text-xs tabular-nums text-zinc-200"
        }
      >
        {value}
      </span>
    </div>
  );
}

function MiniMetric({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div>
      <p className="text-[9px] uppercase tracking-wider text-zinc-500">
        {label}
      </p>
      <p
        className={`mt-1 text-xs font-semibold tabular-nums ${
          highlight ? "text-amber-400" : "text-zinc-200"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
