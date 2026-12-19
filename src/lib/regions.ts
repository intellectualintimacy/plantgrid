// src/lib/regions.ts
export type RegionKey = "kwazulu-natal" | "gauteng" | "western-cape";

export interface Region {
  key: RegionKey;
  label: string;
  short: string;
  hub: string;
  isActive: boolean; // Controls whether site dispatch is live
  statusLabel: string;
  addressExample: string;
  postcodeExample: string;
}

export const REGIONS: Region[] = [
  {
    key: "kwazulu-natal",
    label: "KwaZulu-Natal",
    short: "KZN",
    hub: "Durban · Pinetown · Pietermaritzburg",
    isActive: true, // ACTIVE LAUNCH HUB
    statusLabel: "Live Dispatch",
    addressExample: "e.g. 14 Mahogany Road, Pinetown",
    postcodeExample: "3610",
  },
  {
    key: "gauteng",
    label: "Johannesburg & Surrounds",
    short: "Gauteng",
    hub: "Midrand · Boksburg · Pretoria",
    isActive: false, // Inactive during controlled launch
    statusLabel: "Expanding Soon",
    addressExample: "e.g. 12 Malcolm Moodie Cres, Jet Park",
    postcodeExample: "1459",
  },
  {
    key: "western-cape",
    label: "Cape Town & Surrounds",
    short: "Western Cape",
    hub: "Cape Town · Paarden Eiland · Stikland",
    isActive: false, // Inactive during controlled launch
    statusLabel: "Expanding Soon",
    addressExample: "e.g. 8 Marine Drive, Paarden Eiland",
    postcodeExample: "7405",
  },
];

export const DEFAULT_REGION: RegionKey = "kwazulu-natal";

export function getRegion(key: string | null | undefined): Region {
  if (!key) return REGIONS[0];
  return REGIONS.find((r) => r.key === key) ?? REGIONS[0];
}