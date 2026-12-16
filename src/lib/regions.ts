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
    key: "kwazulu-natal",
    label: "KwaZulu-Natal",
    short: "KZN",
    hub: "Durban · Pinetown · Pietermaritzburg",
  },
];

export function getRegion(key?: string | null): Region {
  return REGIONS.find((r) => r.key === key) ?? REGIONS[0];
}