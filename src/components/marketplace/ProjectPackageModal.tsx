// src/components/marketplace/ProjectPackageModal.tsx
"use client";

import { useState } from "react";
import { submitProjectPackageInquiry } from "@/app/actions/project-inquiry";
import type { MachineryWithCategory } from "@/types/database";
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
  Building2, 
  Plus, 
  Trash2, 
  Loader2, 
  MessageSquare, 
  CheckCircle2, 
  Layers 
} from "lucide-react";

interface PackageRow {
  machineId: string;
  quantity: number;
  hireType: "dry" | "wet";
}

export default function ProjectPackageModal({
  availableMachinery,
  currentRegionKey,
  currentRegionLabel,
}: {
  availableMachinery: MachineryWithCategory[];
  currentRegionKey: string;
  currentRegionLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [successUrl, setSuccessUrl] = useState<string | null>(null);

  // Form State
  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [siteAddress, setSiteAddress] = useState("");
  const [sitePostcode, setSitePostcode] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");

  // Multi-Machine Package Rows
  const [rows, setRows] = useState<PackageRow[]>([
    {
      machineId: availableMachinery[0]?.id || "",
      quantity: 1,
      hireType: "dry",
    },
  ]);

  function addRow() {
    setRows([
      ...rows,
      {
        machineId: availableMachinery[0]?.id || "",
        quantity: 1,
        hireType: "dry",
      },
    ]);
  }

  function removeRow(index: number) {
    if (rows.length === 1) return;
    setRows(rows.filter((_, i) => i !== index));
  }

  function updateRow(index: number, field: keyof PackageRow, value: any) {
    const updated = [...rows];
    updated[index] = { ...updated[index], [field]: value };
    setRows(updated);
  }

  const totalUnits = rows.reduce((acc, r) => acc + (Number(r.quantity) || 1), 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!contactName || !contactPhone || !contactEmail || !siteAddress || !startDate) {
      alert("Please complete all required site and contact details.");
      return;
    }

    setLoading(true);

    try {
      // Map names to rows
      const items = rows.map((r) => {
        const m = availableMachinery.find((mach) => mach.id === r.machineId);
        return {
          machineId: r.machineId,
          machineName: m?.name || "Equipment Unit",
          quantity: Number(r.quantity) || 1,
          hireType: r.hireType,
        };
      });

      const result = await submitProjectPackageInquiry({
        projectName: projectName.trim() || "Major Civil Infrastructure Project",
        projectDescription: projectDescription.trim(),
        siteAddress: siteAddress.trim(),
        sitePostcode: sitePostcode.trim(),
        region: currentRegionKey,
        startDate,
        endDate: endDate || undefined,
        contactName: contactName.trim(),
        contactPhone: contactPhone.trim(),
        contactEmail: contactEmail.trim().toLowerCase(),
        items,
      });

      setSuccessUrl(result.whatsappUrl);
    } catch {
      alert("Failed to submit project inquiry. Please check your connection.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="inline-flex items-center gap-2 rounded-lg border border-amber-400/40 bg-zinc-900/90 px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-amber-300 hover:border-amber-400 hover:bg-zinc-900 hover:text-white transition-all shadow-md cursor-pointer">
        <Layers className="h-4 w-4 text-amber-400" />
        <span>Multi-Machine Project Sourcing</span>
      </DialogTrigger>

      <DialogContent className="sm:max-w-2xl bg-zinc-950 border-white/10 text-zinc-100 max-h-[92vh] overflow-y-auto font-sans p-6">
        {successUrl ? (
          <div className="text-center py-6 space-y-4 font-mono">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 mx-auto">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <DialogTitle className="text-xl font-bold uppercase text-white">
              Project Package Dispatched
            </DialogTitle>

            <p className="text-xs text-zinc-400 max-w-md mx-auto leading-relaxed">
              PlantGrid operations desk has logged your {totalUnits}-unit project package for {currentRegionLabel}.
            </p>

            <a
              href={successUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-12 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all"
            >
              <MessageSquare className="h-4 w-4" />
              Send Direct to WhatsApp Sourcing Desk
            </a>

            <Button
              onClick={() => {
                setOpen(false);
                setSuccessUrl(null);
              }}
              variant="outline"
              className="w-full border-zinc-700 text-zinc-400 hover:text-white font-mono text-xs uppercase"
            >
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <DialogHeader className="text-left space-y-1">
              <div className="flex items-center gap-2">
                <span className="rounded bg-amber-400 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-zinc-950">
                  Bulk Civil Sourcing
                </span>
                <span className="font-mono text-xs text-zinc-400">{currentRegionLabel}</span>
              </div>
              <DialogTitle className="text-xl font-bold uppercase font-mono text-white">
                Project Fleet Package Sourcing
              </DialogTitle>
              <DialogDescription className="font-mono text-xs text-zinc-400">
                Specify multiple machine quantities and site parameters for large-scale operations.
              </DialogDescription>
            </DialogHeader>

            {/* 1. Project Overview */}
            <div className="space-y-3 rounded-xl border border-white/10 bg-zinc-900/40 p-4">
              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Project Name / Contract Ref
                </Label>
                <Input
                  placeholder="e.g. SANRAL N2 Corridor Bulk Civils / Sibaya Estate Groundworks"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="mt-1 h-10 bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-xs"
                />
              </div>

              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Scope of Work &amp; Special Requirements
                </Label>
                <textarea
                  rows={2}
                  placeholder="Describe ground conditions, required attachments (rock breakers, trenching buckets), site induction, or working hours..."
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                  className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-950 p-2.5 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-amber-400 leading-relaxed"
                />
              </div>
            </div>

            {/* 2. Equipment Package Multiplier Repeater */}
            <div className="space-y-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-mono font-bold uppercase text-amber-400">
                  Configure Machinery Package ({totalUnits} Units Total)
                </Label>
                <button
                  type="button"
                  onClick={addRow}
                  className="flex items-center gap-1 font-mono text-[11px] font-bold text-amber-400 hover:text-amber-300"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Equipment
                </button>
              </div>

              <div className="space-y-2.5 pt-1">
                {rows.map((row, index) => (
                  <div
                    key={index}
                    className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-lg border border-white/10 bg-zinc-900/90 p-3 font-mono text-xs"
                  >
                    {/* Machine Selector */}
                    <div className="flex-1">
                      <select
                        value={row.machineId}
                        onChange={(e) => updateRow(index, "machineId", e.target.value)}
                        className="w-full h-10 bg-zinc-950 border border-zinc-700 rounded px-2.5 text-xs text-zinc-200 focus:outline-none focus:border-amber-400"
                      >
                        {availableMachinery.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.category?.name || "Plant"})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Hire Type */}
                    <div className="w-full sm:w-28">
                      <select
                        value={row.hireType}
                        onChange={(e) => updateRow(index, "hireType", e.target.value)}
                        className="w-full h-10 bg-zinc-950 border border-zinc-700 rounded px-2 text-xs text-zinc-300 focus:outline-none focus:border-amber-400"
                      >
                        <option value="dry">DRY HIRE</option>
                        <option value="wet">WET HIRE</option>
                      </select>
                    </div>

                    {/* Quantity Multiplier */}
                    <div className="flex items-center gap-1.5 w-full sm:w-24">
                      <span className="text-zinc-500 text-[10px]">Qty:</span>
                      <input
                        type="number"
                        min="1"
                        max="20"
                        value={row.quantity}
                        onChange={(e) => updateRow(index, "quantity", Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full h-10 bg-zinc-950 border border-zinc-700 rounded px-2 text-center text-xs font-bold text-amber-400 focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    {/* Remove Row */}
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRow(index)}
                        className="h-10 w-10 flex items-center justify-center rounded text-zinc-500 hover:text-red-400 hover:bg-zinc-800 shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Site Logistics & Dates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Site Street Address / Suburb
                </Label>
                <Input
                  required
                  placeholder="e.g. N3 Ashburton Interchange Site Camp"
                  value={siteAddress}
                  onChange={(e) => setSiteAddress(e.target.value)}
                  className="mt-1 h-10 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-xs"
                />
              </div>

              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Postal Code / Area
                </Label>
                <Input
                  required
                  placeholder="3610"
                  value={sitePostcode}
                  onChange={(e) => setSitePostcode(e.target.value)}
                  className="mt-1 h-10 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-xs uppercase"
                />
              </div>

              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Project Mobilization Date
                </Label>
                <Input
                  required
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1 h-10 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-xs"
                />
              </div>

              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Estimated End Date (Optional)
                </Label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1 h-10 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-xs"
                />
              </div>
            </div>

            {/* 4. Contact Person */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-white/10">
              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Contracts / Site Agent
                </Label>
                <Input
                  required
                  placeholder="Mike Sithole"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="mt-1 h-10 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-xs"
                />
              </div>

              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Phone (Direct)
                </Label>
                <Input
                  required
                  type="tel"
                  placeholder="+27 82 000 0000"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="mt-1 h-10 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-xs"
                />
              </div>

              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Email
                </Label>
                <Input
                  required
                  type="email"
                  placeholder="mike@contractor.co.za"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="mt-1 h-10 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-xs"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-mono font-bold uppercase tracking-wider text-xs"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                `Submit Project Package (${totalUnits} Units)`
              )}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}