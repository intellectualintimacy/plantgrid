
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
import {
  Plus,
  Loader2,
  Upload,
  X,
  Check,
} from "lucide-react";

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface EquipmentField {
  key:
    | "weight"
    | "engine_power"
    | "dig_depth"
    | "bucket_capacity"
    | "lift_capacity"
    | "max_lift_height"
    | "operating_hours"
    | "attachments"
    | "additional_features";
  label: string;
  placeholder: string;
  unit?: string;
  type: "number" | "text";
}

const EQUIPMENT_FIELDS: Record<string, EquipmentField[]> = {
  "mini-excavators": [
    {
      key: "weight",
      label: "Operating Weight",
      placeholder: "e.g. 3.5",
      unit: "tonnes",
      type: "number",
    },
    {
      key: "dig_depth",
      label: "Maximum Digging Depth",
      placeholder: "e.g. 3.2",
      unit: "metres",
      type: "number",
    },
    {
      key: "bucket_capacity",
      label: "Bucket Capacity",
      placeholder: "e.g. 0.12",
      unit: "m³",
      type: "number",
    },
    {
      key: "operating_hours",
      label: "Operating Hours",
      placeholder: "e.g. 2400",
      type: "number",
    },
    {
      key: "attachments",
      label: "Attachments",
      placeholder: "e.g. Hydraulic breaker, auger, trenching bucket",
      type: "text",
    },
  ],

  "tracked-excavators": [
    {
      key: "weight",
      label: "Operating Weight",
      placeholder: "e.g. 20",
      unit: "tonnes",
      type: "number",
    },
    {
      key: "engine_power",
      label: "Engine Power",
      placeholder: "e.g. 110",
      unit: "kW",
      type: "number",
    },
    {
      key: "dig_depth",
      label: "Maximum Digging Depth",
      placeholder: "e.g. 6.0",
      unit: "metres",
      type: "number",
    },
    {
      key: "bucket_capacity",
      label: "Bucket Capacity",
      placeholder: "e.g. 0.9",
      unit: "m³",
      type: "number",
    },
    {
      key: "operating_hours",
      label: "Operating Hours",
      placeholder: "e.g. 4250",
      type: "number",
    },
    {
      key: "attachments",
      label: "Attachments",
      placeholder: "e.g. Standard bucket, hammer piping, quick hitch",
      type: "text",
    },
  ],

  telehandlers: [
    {
      key: "weight",
      label: "Operating Weight",
      placeholder: "e.g. 9",
      unit: "tonnes",
      type: "number",
    },
    {
      key: "engine_power",
      label: "Engine Power",
      placeholder: "e.g. 75",
      unit: "kW",
      type: "number",
    },
    {
      key: "lift_capacity",
      label: "Maximum Lift Capacity",
      placeholder: "e.g. 4000",
      unit: "kg",
      type: "number",
    },
    {
      key: "max_lift_height",
      label: "Maximum Lift Height",
      placeholder: "e.g. 17",
      unit: "metres",
      type: "number",
    },
    {
      key: "operating_hours",
      label: "Operating Hours",
      placeholder: "e.g. 3200",
      type: "number",
    },
    {
      key: "attachments",
      label: "Attachments",
      placeholder: "e.g. Forks, bucket, work platform",
      type: "text",
    },
  ],

  "site-dumpers": [
    {
      key: "weight",
      label: "Operating Weight",
      placeholder: "e.g. 2.5",
      unit: "tonnes",
      type: "number",
    },
    {
      key: "engine_power",
      label: "Engine Power",
      placeholder: "e.g. 35",
      unit: "kW",
      type: "number",
    },
    {
      key: "operating_hours",
      label: "Operating Hours",
      placeholder: "e.g. 1800",
      type: "number",
    },
    {
      key: "additional_features",
      label: "Additional Features",
      placeholder: "e.g. Swivel skip, four-wheel drive, ROPS",
      type: "text",
    },
  ],
};

const REGIONS = [
  { value: "kwazulu-natal", label: "KwaZulu-Natal" },
  { value: "gauteng", label: "Gauteng" },
  { value: "western-cape", label: "Western Cape" },
] as const;

type Region = (typeof REGIONS)[number]["value"];

function optionalNumber(value: string): string {
  return value.trim();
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

  const [categoryId, setCategoryId] = useState(
    categories[0]?.id ?? ""
  );

  const [name, setName] = useState("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [unitNo, setUnitNo] = useState("");

  const [condition, setCondition] = useState("good");
  const [operatingHours, setOperatingHours] = useState("");

  const [weight, setWeight] = useState("");
  const [enginePower, setEnginePower] = useState("");
  const [digDepth, setDigDepth] = useState("");
  const [bucketCapacity, setBucketCapacity] = useState("");
  const [liftCapacity, setLiftCapacity] = useState("");
  const [maxLiftHeight, setMaxLiftHeight] = useState("");

  const [description, setDescription] = useState("");
  const [attachments, setAttachments] = useState("");
  const [additionalFeatures, setAdditionalFeatures] = useState("");

  const [hireTypes, setHireTypes] = useState<string[]>(["dry"]);
  const [operatorAvailable, setOperatorAvailable] = useState(false);
  const [fuelArrangement, setFuelArrangement] = useState("agreed");

  const [wholesaleDaily, setWholesaleDaily] = useState("");
  const [wholesaleWeekly, setWholesaleWeekly] = useState("");
  const [mobilizationHours, setMobilizationHours] = useState("24");

  const [depotLocation, setDepotLocation] = useState("");
  const [regions, setRegions] = useState<Region[]>([
    "kwazulu-natal",
  ]);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedEquipmentType = useMemo(
    () => categories.find((category) => category.id === categoryId),
    [categories, categoryId]
  );

  const equipmentFields = selectedEquipmentType
    ? EQUIPMENT_FIELDS[selectedEquipmentType.slug] ?? []
    : [];

  const wholesaleDailyNum = Number(wholesaleDaily) || 0;
  const wholesaleWeeklyNum = Number(wholesaleWeekly) || 0;

  const publicDailyEst = Math.round(wholesaleDailyNum * 1.1);
  const publicWeeklyEst = Math.round(
    (wholesaleWeeklyNum || wholesaleDailyNum * 3.5) * 1.1
  );

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function resetForm() {
    setCategoryId(categories[0]?.id ?? "");
    setName("");
    setMake("");
    setModel("");
    setYear("");
    setUnitNo("");
    setCondition("good");
    setOperatingHours("");

    setWeight("");
    setEnginePower("");
    setDigDepth("");
    setBucketCapacity("");
    setLiftCapacity("");
    setMaxLiftHeight("");

    setDescription("");
    setAttachments("");
    setAdditionalFeatures("");

    setHireTypes(["dry"]);
    setOperatorAvailable(false);
    setFuelArrangement("agreed");

    setWholesaleDaily("");
    setWholesaleWeekly("");
    setMobilizationHours("24");

    setDepotLocation("");
    setRegions(["kwazulu-natal"]);

    setSelectedFile(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
  }

  function handleOpenChange(next: boolean) {
    if (loading) return;

    setOpen(next);
    setError(null);

    if (!next) {
      setTimeout(() => resetForm(), 150);
    }
  }

  function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Upload a JPG, PNG or WebP photograph.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Machine photographs must be 5MB or smaller.");
      event.target.value = "";
      return;
    }

    setError(null);
    setSelectedFile(file);

    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
  }

  function handleRemoveFile() {
    setSelectedFile(null);

    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function toggleHireType(type: "dry" | "wet") {
    setHireTypes((current) =>
      current.includes(type)
        ? current.filter((item) => item !== type)
        : [...current, type]
    );
  }

  function toggleRegion(region: Region) {
    setRegions((current) =>
      current.includes(region)
        ? current.filter((item) => item !== region)
        : [...current, region]
    );
  }

  function appendIfPresent(
    formData: FormData,
    key: string,
    value: string
  ) {
    if (value.trim()) formData.append(key, value.trim());
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading) return;

    if (!supplierId) {
      setError("Your supplier account could not be verified.");
      return;
    }

    if (!categoryId) {
      setError("Choose an equipment category.");
      return;
    }

    if (!name.trim()) {
      setError("Enter the equipment model and name.");
      return;
    }

    if (!wholesaleDailyNum || wholesaleDailyNum <= 0) {
      setError("Enter a valid daily payout rate.");
      return;
    }

    if (hireTypes.length === 0) {
      setError("Select at least one hire arrangement.");
      return;
    }

    if (regions.length === 0) {
      setError("Select at least one operating region.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();

      formData.append("category_id", categoryId);
      formData.append("name", name.trim());

      appendIfPresent(formData, "make", make);
      appendIfPresent(formData, "model", model);
      appendIfPresent(formData, "year", year);
      appendIfPresent(formData, "plant_unit_number", unitNo);

      formData.append("condition", condition);
      appendIfPresent(formData, "operating_hours", operatingHours);

      appendIfPresent(formData, "weight", weight);
      appendIfPresent(formData, "engine_power", enginePower);
      appendIfPresent(formData, "dig_depth", digDepth);
      appendIfPresent(formData, "bucket_capacity", bucketCapacity);
      appendIfPresent(formData, "lift_capacity", liftCapacity);
      appendIfPresent(formData, "max_lift_height", maxLiftHeight);

      appendIfPresent(formData, "description", description);
      appendIfPresent(formData, "attachments", attachments);
      appendIfPresent(
        formData,
        "additional_features",
        additionalFeatures
      );

      hireTypes.forEach((type) =>
        formData.append("hire_types", type)
      );

      formData.append(
        "operator_available",
        String(operatorAvailable)
      );

      formData.append("fuel_arrangement", fuelArrangement);

      formData.append(
        "wholesale_daily_rate",
        String(wholesaleDailyNum)
      );

      formData.append(
        "wholesale_weekly_rate",
        String(wholesaleWeeklyNum)
      );

      formData.append(
        "mobilization_hours",
        mobilizationHours
      );

      appendIfPresent(formData, "depot_location", depotLocation);

      regions.forEach((region) =>
        formData.append("regions", region)
      );

      if (selectedFile) {
        formData.append("imageFile", selectedFile);
      }

      const result = await addPartnerMachine(formData);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      setOpen(false);
      resetForm();
    } catch (submissionError) {
      console.error("Machine registration failed:", submissionError);
      setError(
        "The machine could not be added. Please verify your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  function renderEquipmentField(field: EquipmentField) {
    const values: Record<EquipmentField["key"], string> = {
      weight,
      engine_power: enginePower,
      dig_depth: digDepth,
      bucket_capacity: bucketCapacity,
      lift_capacity: liftCapacity,
      max_lift_height: maxLiftHeight,
      operating_hours: operatingHours,
      attachments,
      additional_features: additionalFeatures,
    };

    const setters: Record<
      EquipmentField["key"],
      (value: string) => void
    > = {
      weight: setWeight,
      engine_power: setEnginePower,
      dig_depth: setDigDepth,
      bucket_capacity: setBucketCapacity,
      lift_capacity: setLiftCapacity,
      max_lift_height: setMaxLiftHeight,
      operating_hours: setOperatingHours,
      attachments: setAttachments,
      additional_features: setAdditionalFeatures,
    };

    return (
      <div key={field.key}>
        <Label className="text-xs font-mono uppercase text-zinc-400">
          {field.label}
          {field.unit ? ` (${field.unit})` : ""}
        </Label>

        <Input
          type={field.type === "number" ? "number" : "text"}
          min={field.type === "number" ? "0" : undefined}
          step={field.type === "number" ? "any" : undefined}
          placeholder={field.placeholder}
          value={values[field.key]}
          onChange={(event) =>
            setters[field.key](event.target.value)
          }
          className="mt-1.5 h-11 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-sm"
        />
      </div>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger className="inline-flex items-center justify-center gap-2 rounded-lg h-11 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-mono text-xs font-bold uppercase tracking-wider px-5 shadow-lg transition-colors cursor-pointer">
        <Plus className="h-4 w-4" />
        Add Machine to Network
      </DialogTrigger>

      <DialogContent className="sm:max-w-2xl bg-zinc-950 border-white/10 text-zinc-100 max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-mono text-lg font-bold text-white uppercase">
            Deploy Equipment to PlantGrid Network
          </DialogTitle>

          <DialogDescription className="font-mono text-xs text-zinc-400">
            Provide accurate machine details, availability,
            technical specifications and your wholesale payout rates.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 mt-3">
          <section className="space-y-3">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-amber-400">
              Equipment Identification
            </h3>

            <div>
              <Label className="text-xs font-mono uppercase text-zinc-400">
                Plant Category
              </Label>

              <select
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                required
                className="mt-1.5 w-full h-11 bg-zinc-900 border border-zinc-700 rounded-md font-mono text-xs text-zinc-100 px-3 focus:outline-none focus:border-amber-400"
              >
                <option value="" disabled>
                  Select equipment category
                </option>

                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Equipment Name
                </Label>
                <Input
                  placeholder="e.g. CAT 320D Excavator"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  maxLength={160}
                  className="mt-1.5 h-11 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-sm"
                />
              </div>

              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Yard Fleet Number
                </Label>
                <Input
                  placeholder="e.g. EX-09"
                  value={unitNo}
                  onChange={(event) => setUnitNo(event.target.value)}
                  maxLength={40}
                  className="mt-1.5 h-11 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-sm"
                />
              </div>

              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Manufacturer
                </Label>
                <Input
                  placeholder="e.g. Caterpillar"
                  value={make}
                  onChange={(event) => setMake(event.target.value)}
                  className="mt-1.5 h-11 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-sm"
                />
              </div>

              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Model
                </Label>
                <Input
                  placeholder="e.g. 320D"
                  value={model}
                  onChange={(event) => setModel(event.target.value)}
                  className="mt-1.5 h-11 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-sm"
                />
              </div>

              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Year of Manufacture
                </Label>
                <Input
                  type="number"
                  min="1950"
                  max="2100"
                  placeholder="e.g. 2022"
                  value={year}
                  onChange={(event) => setYear(event.target.value)}
                  className="mt-1.5 h-11 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-sm"
                />
              </div>

              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Machine Condition
                </Label>
                <select
                  value={condition}
                  onChange={(event) => setCondition(event.target.value)}
                  className="mt-1.5 w-full h-11 bg-zinc-900 border border-zinc-700 rounded-md font-mono text-xs text-zinc-100 px-3"
                >
                  <option value="new">New</option>
                  <option value="excellent">Excellent</option>
                  <option value="good">Good</option>
                  <option value="fair">Fair</option>
                  <option value="refurbished">Refurbished</option>
                </select>
              </div>
            </div>
          </section>

          {equipmentFields.length > 0 && (
            <section className="space-y-3">
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-amber-400">
                Technical Specifications
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {equipmentFields.map(renderEquipmentField)}
              </div>
            </section>
          )}

          <section className="space-y-3">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-amber-400">
              Machine Description
            </h3>

            <div>
              <Label className="text-xs font-mono uppercase text-zinc-400">
                Description and Operating Details
              </Label>
              <textarea
                rows={4}
                maxLength={2000}
                placeholder="Describe the machine's condition, capabilities, attachments, operating environment and any important limitations."
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                className="mt-1.5 w-full rounded-md border border-zinc-700 bg-zinc-900 p-3 text-xs text-zinc-100 font-mono placeholder:text-zinc-600 focus:outline-none focus:ring-1 focus:ring-amber-400 leading-relaxed"
              />
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-amber-400">
              Hire Arrangements
            </h3>

            <div>
              <Label className="text-xs font-mono uppercase text-zinc-400">
                Available Hire Types
              </Label>

              <div className="mt-2 grid grid-cols-2 gap-3">
                {(["dry", "wet"] as const).map((type) => (
                  <label
                    key={type}
                    className="flex items-center gap-2 rounded-md border border-zinc-700 bg-zinc-900 p-3 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={hireTypes.includes(type)}
                      onChange={() => toggleHireType(type)}
                      className="accent-amber-400"
                    />
                    <span className="font-mono text-xs uppercase text-zinc-200">
                      {type} hire
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-3 rounded-md border border-zinc-700 bg-zinc-900 p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={operatorAvailable}
                onChange={(event) =>
                  setOperatorAvailable(event.target.checked)
                }
                className="accent-amber-400"
              />
              <span className="font-mono text-xs text-zinc-300">
                Operator available from supplier
              </span>
            </label>

            <div>
              <Label className="text-xs font-mono uppercase text-zinc-400">
                Fuel Arrangement
              </Label>
              <select
                value={fuelArrangement}
                onChange={(event) =>
                  setFuelArrangement(event.target.value)
                }
                className="mt-1.5 w-full h-11 bg-zinc-900 border border-zinc-700 rounded-md font-mono text-xs text-zinc-100 px-3"
              >
                <option value="agreed">To be agreed per booking</option>
                <option value="supplier">Supplier provides fuel</option>
                <option value="contractor">Contractor provides fuel</option>
              </select>
            </div>
          </section>

          <section className="rounded-lg border border-amber-400/20 bg-amber-400/5 p-4 space-y-3">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-amber-400">
              Your Wholesale Payout Rates (Ex VAT)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-[11px] font-mono text-zinc-400">
                  Daily Payout (R)
                </Label>
                <Input
                  type="number"
                  min="1"
                  step="0.01"
                  placeholder="e.g. 2500"
                  value={wholesaleDaily}
                  onChange={(event) =>
                    setWholesaleDaily(event.target.value)
                  }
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
                  min="0"
                  step="0.01"
                  placeholder="e.g. 8500"
                  value={wholesaleWeekly}
                  onChange={(event) =>
                    setWholesaleWeekly(event.target.value)
                  }
                  className="mt-1 h-11 bg-zinc-950 border-zinc-700 text-zinc-100 font-mono text-sm"
                />
              </div>
            </div>

            <div className="border-t border-amber-400/10 pt-3 space-y-2 font-mono text-[11px]">
              <div className="flex justify-between gap-3 text-zinc-400">
                <span>Estimated contractor daily rate</span>
                <span className="text-amber-300 font-bold">
                  R {publicDailyEst.toLocaleString("en-ZA")}
                </span>
              </div>

              <div className="flex justify-between gap-3 text-zinc-400">
                <span>Estimated contractor weekly rate</span>
                <span className="text-amber-300 font-bold">
                  R {publicWeeklyEst.toLocaleString("en-ZA")}
                </span>
              </div>

              <p className="text-[10px] text-zinc-500 leading-relaxed">
                Estimates include PlantGrid&apos;s current 10% equipment
                markup. Final customer quotations may account for
                confirmed hire terms and logistics separately.
              </p>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-amber-400">
              Availability and Location
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Mobilisation Lead Time (Hours)
                </Label>
                <Input
                  type="number"
                  min="1"
                  max="720"
                  value={mobilizationHours}
                  onChange={(event) =>
                    setMobilizationHours(event.target.value)
                  }
                  required
                  className="mt-1.5 h-11 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-sm"
                />
              </div>

              <div>
                <Label className="text-xs font-mono uppercase text-zinc-400">
                  Depot Location
                </Label>
                <Input
                  placeholder="e.g. Pinetown, KwaZulu-Natal"
                  value={depotLocation}
                  onChange={(event) =>
                    setDepotLocation(event.target.value)
                  }
                  className="mt-1.5 h-11 bg-zinc-900 border-zinc-700 text-zinc-100 font-mono text-sm"
                />
              </div>
            </div>

            <div>
              <Label className="text-xs font-mono uppercase text-zinc-400">
                Operating Regions
              </Label>

              <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
                {REGIONS.map((region) => (
                  <label
                    key={region.value}
                    className="flex items-center gap-2 rounded-md border border-zinc-700 bg-zinc-900 p-3 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={regions.includes(region.value)}
                      onChange={() => toggleRegion(region.value)}
                      className="accent-amber-400"
                    />
                    <span className="font-mono text-[11px] text-zinc-300">
                      {region.label}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-amber-400">
              Equipment Photograph
            </h3>

            {previewUrl ? (
              <div className="relative rounded-lg border border-amber-400/40 bg-zinc-900 p-2 flex items-center gap-3">
                <div className="relative h-16 w-24 rounded overflow-hidden bg-black shrink-0">
                  <Image
                    src={previewUrl}
                    alt="Equipment preview"
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0 font-mono text-xs">
                  <p className="text-white truncate font-medium">
                    {selectedFile?.name}
                  </p>
                  <p className="text-[10px] text-zinc-500">
                    {Math.round((selectedFile?.size ?? 0) / 1024)} KB
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleRemoveFile}
                  className="h-8 w-8 rounded flex items-center justify-center text-zinc-400 hover:text-red-400 hover:bg-zinc-800"
                  aria-label="Remove photograph"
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
                  Select a machine photograph
                </p>

                <p className="font-mono text-[10px] text-zinc-500 mt-1">
                  JPG, PNG or WebP, maximum 5MB. Optional.
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </div>
            )}
          </section>

          {error && (
            <p
              role="alert"
              className="rounded border border-red-900 bg-red-950/50 p-3 font-mono text-xs text-red-300"
            >
              {error}
            </p>
          )}

          <Button
            type="submit"
            disabled={loading || categories.length === 0}
            className="w-full h-12 bg-amber-400 hover:bg-amber-300 text-zinc-950 font-mono font-bold uppercase tracking-wider text-xs"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Registering Equipment...
              </>
            ) : (
              <>
                <Check className="h-4 w-4 mr-2" />
                Deploy to PlantGrid Fleet
              </>
            )}
          </Button>

          {categories.length === 0 && (
            <p className="text-xs text-red-400 font-mono text-center">
              No equipment categories are currently configured.
              Contact PlantGrid support.
            </p>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
