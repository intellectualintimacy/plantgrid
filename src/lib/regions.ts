// src/lib/regions.ts
export type RegionKey = "kwazulu-natal" | "gauteng" | "western-cape";

export interface Region {
  key: RegionKey;
  label: string;
  short: string;
  hub?: string;
  addressExample?: string;
  postcodeExample?: string;
}

export const REGIONS: Region[] = [
  {
    key: "kwazulu-natal",
    label: "KwaZulu-Natal",
    short: "KZN",
    hub: "Durban · Pinetown · Pietermaritzburg",
    addressExample: "e.g. 14 Mahogany Road, Pinetown",
    postcodeExample: "3610",
  }
];

export const DEFAULT_REGION: RegionKey = "kwazulu-natal";

export function getRegion(key: string | null | undefined): Region {
  if (!key) return REGIONS[0];
  return REGIONS.find((r) => r.key === key) ?? REGIONS[0];
}