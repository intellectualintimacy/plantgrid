// src/components/partner/AddMachineModal.tsx
"use client";

import { useState, useRef } from "react";
import Image from "next/image";
import { addPartnerMachine } from "@/app/partner/actions";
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
import { Plus, Loader2, Upload, X } from "lucide-react";

interface Category {
  id: string;
  name: string;
}

export default function AddMachineModal({
  supplierId,
  categories,
}: {
  supplierId: string;
  categories: Category[];
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [name, setName] = useState("");
  const [unitNo, setUnitNo] = useState("");
  const [description, setDescription] = useState("");
  const [wholesaleDaily, setWholesaleDaily] = useState("");
  const [wholesaleWeekly, setWholesaleWeekly] = useState("");
  const [mobilizationHours, setMobilizationHours] = useState("24");
  const [weight, setWeight] = useState("");
  const [digDepth, setDigDepth] = useState("");

  // File upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const wholesaleDailyNum = Number(wholesaleDaily) || 0;
  const wholesaleWeeklyNum = Number(wholesaleWeekly) || 0;
  const publicDailyEst = Math.round(wholesaleDailyNum * 1.1);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  }

  function handleRemoveFile() {
    setSelectedFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleOpenChange(next: boolean) {
    if (loading) return;
    setOpen(next);
    if (!next) setError(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    if (!name.trim()) {
      setError("Enter the equipment model and name.");
      return;
    }
    if (!wholesaleDailyNum) {
      setError("Enter your daily payout rate.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("supplier_id", supplierId);
      formData.append("category_id", categoryId);
      formData.append("name", name.trim());
      formData.append("plant_unit_number", unitNo.trim());
      formData.append("description", description.trim());
      formData.append("wholesale_daily_rate", String(wholesaleDailyNum));
      formData.append("wholesale_weekly_rate", String(wholesaleWeeklyNum));
      formData.append("mobilization_hours", mobilizationHours);
      formData.append("weight", weight);
      formData.append("dig_depth", digDepth);

      if (selectedFile) {
        formData.append("imageFile", selectedFile);
      }

      await addPartnerMachine(formData);

      setOpen(false);
      setName("");
      setUnitNo("");
      setDescription("");
      setWholesaleDaily("");
      setWholesaleWeekly("");
      handleRemoveFile();
    } catch {
      setError("The machine could not be added. Please verify your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger className="inline-flex items-center justify-center gap-2 rounded-lg h-11 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-mono text-xs font-bold uppercase tracking-wider px-5 shadow-lg transition-colors cursor-pointer">
        <Plus className="h-4 w-4" /> Add Machine to Network
      </DialogTrigger>

      <DialogContent className="sm:max-w-xl bg-zinc-950 border-white/10 text-zinc-100 max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-mono text-lg font-bold text-white uppercase">
            Deploy Equipment to PlantGrid Network
          </DialogTitle>
          <DialogDescription className="font-mono text-xs text-zinc-400">
            Enter your wholesale payout rate, engineering specs, and upload a machine photo.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-3">
          {/* Plant Category */}
          <div>
            <Label className="text-xs font-mono uppercase text-zinc-400">
              Plant Category
            </Label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="mt-1.5 w-full h-11 bg-zinc-900 border border-zinc-700 rounded-md font-mono text-xs text-zinc-100 px-3 focus:outline-none focus:border-amber-400"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Machine Name & Fleet # */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <Label className="text-xs font-mono uppercase text-zinc-400">
                Equipment Model &amp; Name
              </Label>
              <Input
                placeholder="e.g. CAT 320 20-Ton Excavator"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="mt-1.5 h-11 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-sm"
              />
            </div>

            <div>
              <Label className="text-xs font-mono uppercase text-zinc-400">
                Yard Fleet #
              </Label>
              <Input
                placeholder="EX-09"
                value={unitNo}
                onChange={(e) => setUnitNo(e.target.value)}
                className="mt-1.5 h-11 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-sm"
              />
            </div>
          </div>

          {/* Detailed Description Write-up */}
          <div>
            <Label className="text-xs font-mono uppercase text-zinc-400">
              Details About The Machine (Condition, Hammer Piping, Lowbed Access, Fuel Consumption)
            </Label>
            <textarea
              rows={3}
              placeholder="e.g. 2022 low-hour model equipped with auxiliary high-pressure hammer lines, quick-hitch, and rubber pads. Ideal for optical fibre trenching and civils in Durban/Pinetown. Rollback transportable..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-zinc-700 bg-zinc-900 p-3 text-xs text-zinc-100 font-mono placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-amber-400 leading-relaxed"
            />
          </div>

          {/* Specs */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs font-mono uppercase text-zinc-400">
                Operating Weight (Tons)
              </Label>
              <Input
                type="number"
                step="0.1"
                placeholder="e.g. 13.5"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="mt-1.5 h-11 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-sm"
              />
            </div>
            <div>
              <Label className="text-xs font-mono uppercase text-zinc-400">
                Max Dig Depth (m)
              </Label>
              <Input
                type="number"
                step="0.1"
                placeholder="e.g. 6.0"
                value={digDepth}
                onChange={(e) => setDigDepth(e.target.value)}
                className="mt-1.5 h-11 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-sm"
              />
            </div>
          </div>

          {/* Wholesale Rates Box */}
          <div className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-4 space-y-3">
            <span className="font-mono text-xs font-bold uppercase text-amber-400 block">
              Your Wholesale Payout Rate (Ex VAT)
            </span>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[11px] font-mono text-zinc-400">
                  Daily Payout (R)
                </Label>
                <Input
                  type="number"
                  placeholder="2500"
                  value={wholesaleDaily}
                  onChange={(e) => setWholesaleDaily(e.target.value)}
                  required
                  className="mt-1 h-11 bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm"
                />
              </div>

              <div>
                <Label className="text-[11px] font-mono text-zinc-400">
                  Weekly Payout (R)
                </Label>
                <Input
                  type="number"
                  placeholder="8500"
                  value={wholesaleWeekly}
                  onChange={(e) => setWholesaleWeekly(e.target.value)}
                  className="mt-1 h-11 bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm"
                />
              </div>
            </div>

            {wholesaleDailyNum > 0 && (
              <div className="pt-2 border-t border-amber-400/10 flex justify-between font-mono text-[11px] text-zinc-400">
                <span>Contractor Marketplace Listing:</span>
                <span className="text-amber-300 font-bold">
                  R {publicDailyEst.toLocaleString()} /day (+10% PlantGrid margin)
                </span>
              </div>
            )}
          </div>

          {/* Interactive Machine Photo Uploader */}
          <div>
            <Label className="text-xs font-mono uppercase text-zinc-400 block mb-1.5">
              Machine Photo (From Your Device)
            </Label>

            {previewUrl ? (
              <div className="relative rounded-lg border border-amber-400/40 bg-zinc-900 p-2 flex items-center gap-3">
                <div className="relative h-14 w-20 rounded overflow-hidden bg-black shrink-0">
                  <Image
                    src={previewUrl}
                    alt="Preview"
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0 font-mono text-xs">
                  <p className="text-white truncate font-medium">
                    {selectedFile?.name}
                  </p>
                  <p className="text-[10px] text-zinc-500">
                    {Math.round((selectedFile?.size || 0) / 1024)} KB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveFile}
                  className="h-8 w-8 rounded flex items-center justify-center text-zinc-400 hover:text-red-400 hover:bg-zinc-800 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="cursor-pointer border-2 border-dashed border-zinc-700 hover:border-amber-400/60 rounded-lg p-5 text-center transition-colors bg-zinc-900/40 hover:bg-zinc-900"
              >
                <Upload className="h-6 w-6 text-amber-400 mx-auto mb-2" />
                <p className="font-mono text-xs font-semibold text-white">
                  Click to select photo from library
                </p>
                <p className="font-mono text-[10px] text-zinc-500 mt-0.5">
                  JPG, PNG, or WebP up to 5MB
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png, image/jpeg, image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            )}
          </div>

          {error && (
            <p role="alert" className="rounded border border-red-900 bg-red-950/50 p-3 font-mono text-xs text-red-300">
              {error}
            </p>
          )}

          <Button
            type="submit"
            disabled={loading}
            className="w-full h-12 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-mono font-bold uppercase tracking-wider text-xs"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Deploy to PlantGrid Fleet"
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}