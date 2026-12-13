// src/components/HireModal.tsx
"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  HardHat,
  Loader2,
  Truck,
  MessageSquare,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { submitHireRequest } from "@/app/actions/hire-request";
import type { HireType, Machinery } from "@/types/database";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/* ------------------------------------------------------------------ */
/* Types & helpers                                                     */
/* ------------------------------------------------------------------ */

interface HireModalProps {
  machine: Pick<Machinery, "id" | "name">;
  defaultHireType?: HireType;
  regionKey?: string;
}

type DurationOption = "1" | "3" | "7" | "14" | "30" | "custom" | "open";

interface FormState {
  hireType: HireType;
  startDate: string;
  duration: DurationOption;
  customEndDate: string;
  siteAddress: string;
  sitePostcode: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  notes: string;
  website: string;
}

const DURATION_LABELS: Record<DurationOption, string> = {
  "1": "1 day",
  "3": "3 days",
  "7": "1 week",
  "14": "2 weeks",
  "30": "1 month",
  custom: "Choose end date",
  open: "Not sure yet / open-ended",
};

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  return toISODate(new Date(y, m - 1, d + days));
}

function resolveEndDate(form: FormState): string | null {
  if (form.duration === "open") return null;
  if (form.duration === "custom") return form.customEndDate || null;
  if (!form.startDate) return null;
  return addDays(form.startDate, Number(form.duration) - 1);
}

type FieldErrors = Partial<Record<keyof FormState, string>>;

function validate(form: FormState): FieldErrors {
  const errors: FieldErrors = {};
  const today = toISODate(new Date());

  if (!form.startDate) errors.startDate = "Choose a start date.";
  else if (form.startDate < today) errors.startDate = "Start date can't be in the past.";

  if (form.duration === "custom") {
    if (!form.customEndDate) errors.customEndDate = "Choose an end date.";
    else if (form.startDate && form.customEndDate < form.startDate)
      errors.customEndDate = "End date must be on or after start date.";
  }

  if (!form.siteAddress.trim()) errors.siteAddress = "Enter site address.";
  if (!form.sitePostcode.trim()) errors.sitePostcode = "Enter postcode / area.";
  if (!form.contactName.trim()) errors.contactName = "Enter contact name.";

  const phoneDigits = form.contactPhone.replace(/\D/g, "");
  if (phoneDigits.length < 7 || phoneDigits.length > 15)
    errors.contactPhone = "Enter a valid phone number.";

  if (!/^\S+@\S+\.\S+$/.test(form.contactEmail.trim()))
    errors.contactEmail = "Enter a valid email.";

  return errors;
}

const fieldCls =
  "h-12 text-base bg-zinc-900 border-zinc-700 text-zinc-100 placeholder:text-zinc-500 focus-visible:ring-amber-500 focus-visible:border-amber-500";
const labelCls = "text-sm font-medium text-zinc-300";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p role="alert" className="mt-1.5 text-sm text-red-400">{message}</p>;
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

export default function HireModal({ machine, defaultHireType = "dry", regionKey = "western-cape" }: HireModalProps) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>({
    hireType: defaultHireType,
    startDate: "",
    duration: "7",
    customEndDate: "",
    siteAddress: "",
    sitePostcode: "",
    contactName: "",
    contactPhone: "",
    contactEmail: "",
    notes: "",
    website: "",
  });

  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [whatsappDispatchUrl, setWhatsappDispatchUrl] = useState<string | null>(null);

  const today = toISODate(new Date());
  const resolvedEnd = resolveEndDate(form);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  function handleOpenChange(next: boolean) {
    if (submitting) return;
    setOpen(next);
    if (!next) {
      setTimeout(() => {
        setForm({
          hireType: defaultHireType,
          startDate: "",
          duration: "7",
          customEndDate: "",
          siteAddress: "",
          sitePostcode: "",
          contactName: "",
          contactPhone: "",
          contactEmail: "",
          notes: "",
          website: "",
        });
        setErrors({});
        setSubmitError(null);
        setSuccess(false);
        setWhatsappDispatchUrl(null);
      }, 200);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;

    if (form.website) {
      setSuccess(true);
      return;
    }

    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      const result = await submitHireRequest({
        customer_id: user?.id ?? null,
        machinery_id: machine.id,
        machine_name: machine.name,
        hire_type: form.hireType,
        start_date: form.startDate,
        end_date: resolvedEnd,
        site_address: form.siteAddress.trim(),
        site_postcode: form.sitePostcode.trim().toUpperCase(),
        site_contact_name: form.contactName.trim(),
        site_contact_phone: form.contactPhone.trim(),
        site_contact_email: form.contactEmail.trim().toLowerCase(),
        notes: form.notes.trim() || null,
        region: regionKey,
      });

      setWhatsappDispatchUrl(result.whatsappUrl);
      setSuccess(true);
    } catch (err) {
      console.error("Submission failed:", err);
      setSubmitError("Failed to submit request. Please check your connection.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger className="inline-flex items-center justify-center rounded-lg w-full h-11 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-mono text-xs font-bold uppercase tracking-wider shadow-lg transition-colors cursor-pointer">
        Request Equipment
      </DialogTrigger>

      <DialogContent className="w-[calc(100%-1.5rem)] sm:max-w-xl max-h-[92dvh] overflow-y-auto bg-zinc-950 border-white/10 text-zinc-100 p-5 sm:p-6">
        {success ? (
          /* ---------------------- Success Screen ---------------------- */
          <div className="flex flex-col items-center text-center py-6 sm:py-8">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-500/30">
              <CheckCircle2 className="h-9 w-9 text-emerald-400" />
            </div>

            <DialogHeader className="mt-5 items-center space-y-2">
              <DialogTitle className="text-xl sm:text-2xl font-bold font-mono uppercase text-white">
                Dispatch Request Received
              </DialogTitle>
              <DialogDescription className="text-sm text-zinc-400 max-w-sm">
                PlantGrid logistics desk has received your request and is verifying yard availability in your area.
              </DialogDescription>
            </DialogHeader>

            <div className="mt-5 w-full rounded-lg border border-white/10 bg-zinc-900/60 p-4 text-xs font-mono text-left space-y-2">
              <p className="text-zinc-500 uppercase tracking-wider">Requested Plant</p>
              <p className="font-bold text-white text-sm">{machine.name}</p>
              <p className="text-zinc-500 uppercase tracking-wider pt-2">Contact Details</p>
              <p className="text-zinc-300">{form.contactName} · {form.contactPhone}</p>
            </div>

            {/* Instant WhatsApp Connect Button */}
            {whatsappDispatchUrl && (
              <a
                href={whatsappDispatchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 w-full h-12 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all"
              >
                <MessageSquare className="h-4 w-4" />
                Chat with Dispatch on WhatsApp Now
              </a>
            )}

            <Button
              onClick={() => handleOpenChange(false)}
              variant="outline"
              className="mt-3 h-11 w-full border-zinc-700 text-zinc-400 hover:text-white font-mono text-xs uppercase"
            >
              Done
            </Button>
          </div>
        ) : (
          /* ------------------------- Form ----------------------------- */
          <>
            <DialogHeader className="space-y-1.5 text-left">
              <DialogTitle className="text-xl font-bold font-mono uppercase text-white">
                Request Equipment
              </DialogTitle>
              <DialogDescription className="text-zinc-400 font-mono text-xs">
                {machine.name} · PlantGrid Sourcing Network
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmit} noValidate className="space-y-5 mt-2">
              {/* Hire type */}
              <fieldset>
                <legend className={`${labelCls} mb-2`}>Hire type</legend>
                <div role="radiogroup" className="grid grid-cols-2 gap-3">
                  {[
                    { value: "dry", title: "Dry Hire", desc: "Machine only. You supply operator.", Icon: Truck },
                    { value: "wet", title: "Wet Hire", desc: "Machine + certified operator.", Icon: HardHat },
                  ].map(({ value, title, desc, Icon }) => {
                    const active = form.hireType === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => update("hireType", value as HireType)}
                        className={`rounded-lg border p-3 text-left transition-colors min-h-[88px] ${
                          active
                            ? "border-amber-400 bg-amber-400/10"
                            : "border-zinc-800 bg-zinc-900/60 hover:border-zinc-600"
                        }`}
                      >
                        <Icon className={`h-5 w-5 ${active ? "text-amber-400" : "text-zinc-500"}`} />
                        <p className="mt-1.5 text-sm font-semibold text-white">{title}</p>
                        <p className="text-xs text-zinc-400 leading-snug">{desc}</p>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {/* Dates */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="startDate" className={labelCls}>Start date</Label>
                  <Input
                    id="startDate"
                    type="date"
                    min={today}
                    value={form.startDate}
                    onChange={(e) => update("startDate", e.target.value)}
                    className={`${fieldCls} mt-1.5`}
                  />
                  <FieldError message={errors.startDate} />
                </div>

                <div>
                  <Label htmlFor="duration" className={labelCls}>Estimated duration</Label>
                  <Select value={form.duration} onValueChange={(v) => update("duration", v as DurationOption)}>
                    <SelectTrigger id="duration" className={`${fieldCls} mt-1.5`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-900 border-zinc-700 text-zinc-100">
                      {(Object.keys(DURATION_LABELS) as DurationOption[]).map((key) => (
                        <SelectItem key={key} value={key} className="py-2.5 text-sm">
                          {DURATION_LABELS[key]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {form.duration === "custom" && (
                <div>
                  <Label htmlFor="customEndDate" className={labelCls}>End date</Label>
                  <Input
                    id="customEndDate"
                    type="date"
                    min={form.startDate || today}
                    value={form.customEndDate}
                    onChange={(e) => update("customEndDate", e.target.value)}
                    className={`${fieldCls} mt-1.5`}
                  />
                  <FieldError message={errors.customEndDate} />
                </div>
              )}

              {/* Site details */}
              <div className="space-y-4 border-t border-zinc-800 pt-5">
                <p className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400">
                  Site Delivery Details
                </p>

                <div>
                  <Label htmlFor="siteAddress" className={labelCls}>Site Address / Suburb</Label>
                  <Input
                    id="siteAddress"
                    placeholder="e.g. 14 Long Street, Cape Town"
                    value={form.siteAddress}
                    onChange={(e) => update("siteAddress", e.target.value)}
                    className={`${fieldCls} mt-1.5`}
                  />
                  <FieldError message={errors.siteAddress} />
                </div>

                <div>
                  <Label htmlFor="sitePostcode" className={labelCls}>Postal Code / Area</Label>
                  <Input
                    id="sitePostcode"
                    placeholder="8001"
                    value={form.sitePostcode}
                    onChange={(e) => update("sitePostcode", e.target.value)}
                    className={`${fieldCls} mt-1.5 uppercase`}
                  />
                  <FieldError message={errors.sitePostcode} />
                </div>
              </div>

              {/* Contact */}
              <div className="space-y-4 border-t border-zinc-800 pt-5">
                <p className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400">
                  Site Contact Person
                </p>

                <div>
                  <Label htmlFor="contactName" className={labelCls}>Full Name</Label>
                  <Input
                    id="contactName"
                    placeholder="Johan Smith"
                    value={form.contactName}
                    onChange={(e) => update("contactName", e.target.value)}
                    className={`${fieldCls} mt-1.5`}
                  />
                  <FieldError message={errors.contactName} />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="contactPhone" className={labelCls}>Mobile Number</Label>
                    <Input
                      id="contactPhone"
                      type="tel"
                      placeholder="+27 82 000 0000"
                      value={form.contactPhone}
                      onChange={(e) => update("contactPhone", e.target.value)}
                      className={`${fieldCls} mt-1.5`}
                    />
                    <FieldError message={errors.contactPhone} />
                  </div>

                  <div>
                    <Label htmlFor="contactEmail" className={labelCls}>Email for Quote</Label>
                    <Input
                      id="contactEmail"
                      type="email"
                      placeholder="johan@contractor.co.za"
                      value={form.contactEmail}
                      onChange={(e) => update("contactEmail", e.target.value)}
                      className={`${fieldCls} mt-1.5`}
                    />
                    <FieldError message={errors.contactEmail} />
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <Label htmlFor="notes" className={labelCls}>
                  Special Requirements <span className="text-zinc-500 font-normal">(optional)</span>
                </Label>
                <textarea
                  id="notes"
                  rows={2}
                  maxLength={1000}
                  placeholder="Access restrictions, attachments needed, delivery window..."
                  value={form.notes}
                  onChange={(e) => update("notes", e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-3 text-base text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono text-sm"
                />
              </div>

              {/* Honeypot */}
              <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden>
                <input
                  type="text"
                  tabIndex={-1}
                  value={form.website}
                  onChange={(e) => update("website", e.target.value)}
                />
              </div>

              {submitError && (
                <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-900 bg-red-950/50 p-3 text-sm text-red-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <Button
                type="submit"
                disabled={submitting}
                className="h-12 w-full bg-amber-400 hover:bg-amber-300 text-zinc-950 font-mono font-bold uppercase tracking-wider text-xs"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting Site Inquiry...
                  </>
                ) : (
                  "Submit Dispatch Request"
                )}
              </Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}