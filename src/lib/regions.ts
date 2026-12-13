// src/lib/regions.ts
export type RegionKey = "western-cape" | "gauteng" | "kwazulu-natal";

export interface Region {
  key: RegionKey;
  label: string;
  short: string;
  addressExample: string;
  postcodeExample: string;
}

export const DEFAULT_REGION: RegionKey = "western-cape";

export const REGIONS: Region[] = [
  {
    key: "western-cape",
    label: "Greater Cape Town & Western Cape",
    short: "Cape Town",
    addressExample: "Street, suburb, Cape Town",
    postcodeExample: "e.g. 7530",
  },
];

export function getRegion(key?: string | null): Region {
  return REGIONS.find((r) => r.key === key) ?? REGIONS[0];
}