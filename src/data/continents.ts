import type { CountrySummary } from '../types/radio.ts';

export type ContinentName =
  | 'Africa'
  | 'Europe'
  | 'Asia'
  | 'North America'
  | 'South America'
  | 'Oceania'
  | 'Other';

export const CONTINENT_ORDER: ContinentName[] = [
  'Africa',
  'Europe',
  'Asia',
  'North America',
  'South America',
  'Oceania',
  'Other',
];

export interface RegionInfo {
  continent: ContinentName;
  region: string;
}

export const COUNTRY_REGION_MAP: Record<string, RegionInfo> = {
  // Africa
  DZ: { continent: 'Africa', region: 'North Africa' },
  EG: { continent: 'Africa', region: 'North Africa' },
  LY: { continent: 'Africa', region: 'North Africa' },
  MA: { continent: 'Africa', region: 'North Africa' },
  SD: { continent: 'Africa', region: 'North Africa' },
  TN: { continent: 'Africa', region: 'North Africa' },
  EH: { continent: 'Africa', region: 'North Africa' },
  BJ: { continent: 'Africa', region: 'West Africa' },
  BF: { continent: 'Africa', region: 'West Africa' },
  CV: { continent: 'Africa', region: 'West Africa' },
  CI: { continent: 'Africa', region: 'West Africa' },
  GM: { continent: 'Africa', region: 'West Africa' },
  GH: { continent: 'Africa', region: 'West Africa' },
  GN: { continent: 'Africa', region: 'West Africa' },
  GW: { continent: 'Africa', region: 'West Africa' },
  LR: { continent: 'Africa', region: 'West Africa' },
  ML: { continent: 'Africa', region: 'West Africa' },
  MR: { continent: 'Africa', region: 'West Africa' },
  NE: { continent: 'Africa', region: 'West Africa' },
  NG: { continent: 'Africa', region: 'West Africa' },
  SN: { continent: 'Africa', region: 'West Africa' },
  SL: { continent: 'Africa', region: 'West Africa' },
  TG: { continent: 'Africa', region: 'West Africa' },
  BI: { continent: 'Africa', region: 'East Africa' },
  KM: { continent: 'Africa', region: 'East Africa' },
  DJ: { continent: 'Africa', region: 'East Africa' },
  ER: { continent: 'Africa', region: 'East Africa' },
  ET: { continent: 'Africa', region: 'East Africa' },
  KE: { continent: 'Africa', region: 'East Africa' },
  MG: { continent: 'Africa', region: 'East Africa' },
  MW: { continent: 'Africa', region: 'East Africa' },
  MU: { continent: 'Africa', region: 'East Africa' },
  MZ: { continent: 'Africa', region: 'East Africa' },
  RE: { continent: 'Africa', region: 'East Africa' },
  RW: { continent: 'Africa', region: 'East Africa' },
  SC: { continent: 'Africa', region: 'East Africa' },
  SO: { continent: 'Africa', region: 'East Africa' },
  SS: { continent: 'Africa', region: 'East Africa' },
  TZ: { continent: 'Africa', region: 'East Africa' },
  UG: { continent: 'Africa', region: 'East Africa' },
  ZM: { continent: 'Africa', region: 'East Africa' },
  ZW: { continent: 'Africa', region: 'East Africa' },
  AO: { continent: 'Africa', region: 'Central Africa' },
  CM: { continent: 'Africa', region: 'Central Africa' },
  CF: { continent: 'Africa', region: 'Central Africa' },
  TD: { continent: 'Africa', region: 'Central Africa' },
  CG: { continent: 'Africa', region: 'Central Africa' },
  CD: { continent: 'Africa', region: 'Central Africa' },
  GQ: { continent: 'Africa', region: 'Central Africa' },
  GA: { continent: 'Africa', region: 'Central Africa' },
  ST: { continent: 'Africa', region: 'Central Africa' },
  BW: { continent: 'Africa', region: 'Southern Africa' },
  LS: { continent: 'Africa', region: 'Southern Africa' },
  NA: { continent: 'Africa', region: 'Southern Africa' },
  ZA: { continent: 'Africa', region: 'Southern Africa' },
  SZ: { continent: 'Africa', region: 'Southern Africa' },
  YT: { continent: 'Africa', region: 'East Africa' },
  SH: { continent: 'Africa', region: 'South Atlantic' },

  // Europe
  AT: { continent: 'Europe', region: 'Western Europe' },
  BE: { continent: 'Europe', region: 'Western Europe' },
  FR: { continent: 'Europe', region: 'Western Europe' },
  DE: { continent: 'Europe', region: 'Western Europe' },
  LI: { continent: 'Europe', region: 'Western Europe' },
  LU: { continent: 'Europe', region: 'Western Europe' },
  MC: { continent: 'Europe', region: 'Western Europe' },
  NL: { continent: 'Europe', region: 'Western Europe' },
  CH: { continent: 'Europe', region: 'Western Europe' },
  DK: { continent: 'Europe', region: 'Northern Europe' },
  EE: { continent: 'Europe', region: 'Northern Europe' },
  FO: { continent: 'Europe', region: 'Northern Europe' },
  FI: { continent: 'Europe', region: 'Northern Europe' },
  AX: { continent: 'Europe', region: 'Northern Europe' },
  IS: { continent: 'Europe', region: 'Northern Europe' },
  IE: { continent: 'Europe', region: 'Northern Europe' },
  IM: { continent: 'Europe', region: 'Northern Europe' },
  JE: { continent: 'Europe', region: 'Northern Europe' },
  GG: { continent: 'Europe', region: 'Northern Europe' },
  LV: { continent: 'Europe', region: 'Northern Europe' },
  LT: { continent: 'Europe', region: 'Northern Europe' },
  NO: { continent: 'Europe', region: 'Northern Europe' },
  SJ: { continent: 'Europe', region: 'Northern Europe' },
  SE: { continent: 'Europe', region: 'Northern Europe' },
  GB: { continent: 'Europe', region: 'Northern Europe' },
  AL: { continent: 'Europe', region: 'Southern Europe' },
  AD: { continent: 'Europe', region: 'Southern Europe' },
  BA: { continent: 'Europe', region: 'Southern Europe' },
  HR: { continent: 'Europe', region: 'Southern Europe' },
  GI: { continent: 'Europe', region: 'Southern Europe' },
  GR: { continent: 'Europe', region: 'Southern Europe' },
  VA: { continent: 'Europe', region: 'Southern Europe' },
  IT: { continent: 'Europe', region: 'Southern Europe' },
  XK: { continent: 'Europe', region: 'Southern Europe' },
  MT: { continent: 'Europe', region: 'Southern Europe' },
  ME: { continent: 'Europe', region: 'Southern Europe' },
  MK: { continent: 'Europe', region: 'Southern Europe' },
  PT: { continent: 'Europe', region: 'Southern Europe' },
  SM: { continent: 'Europe', region: 'Southern Europe' },
  RS: { continent: 'Europe', region: 'Southern Europe' },
  SI: { continent: 'Europe', region: 'Southern Europe' },
  ES: { continent: 'Europe', region: 'Southern Europe' },
  BY: { continent: 'Europe', region: 'Eastern Europe' },
  BG: { continent: 'Europe', region: 'Eastern Europe' },
  CZ: { continent: 'Europe', region: 'Central Europe' },
  HU: { continent: 'Europe', region: 'Central Europe' },
  MD: { continent: 'Europe', region: 'Eastern Europe' },
  PL: { continent: 'Europe', region: 'Central Europe' },
  RO: { continent: 'Europe', region: 'Eastern Europe' },
  RU: { continent: 'Europe', region: 'Eastern Europe' },
  SK: { continent: 'Europe', region: 'Central Europe' },
  UA: { continent: 'Europe', region: 'Eastern Europe' },

  // Asia
  BH: { continent: 'Asia', region: 'Middle East' },
  CY: { continent: 'Asia', region: 'Middle East' },
  IQ: { continent: 'Asia', region: 'Middle East' },
  IR: { continent: 'Asia', region: 'Middle East' },
  JO: { continent: 'Asia', region: 'Middle East' },
  KW: { continent: 'Asia', region: 'Middle East' },
  LB: { continent: 'Asia', region: 'Middle East' },
  OM: { continent: 'Asia', region: 'Middle East' },
  PS: { continent: 'Asia', region: 'Middle East' },
  QA: { continent: 'Asia', region: 'Middle East' },
  SA: { continent: 'Asia', region: 'Middle East' },
  SY: { continent: 'Asia', region: 'Middle East' },
  TR: { continent: 'Asia', region: 'Western Asia' },
  AE: { continent: 'Asia', region: 'Middle East' },
  YE: { continent: 'Asia', region: 'Middle East' },
  AM: { continent: 'Asia', region: 'Western Asia' },
  AZ: { continent: 'Asia', region: 'Western Asia' },
  GE: { continent: 'Asia', region: 'Western Asia' },
  KZ: { continent: 'Asia', region: 'Central Asia' },
  KG: { continent: 'Asia', region: 'Central Asia' },
  TJ: { continent: 'Asia', region: 'Central Asia' },
  TM: { continent: 'Asia', region: 'Central Asia' },
  UZ: { continent: 'Asia', region: 'Central Asia' },
  AF: { continent: 'Asia', region: 'South Asia' },
  BD: { continent: 'Asia', region: 'South Asia' },
  BT: { continent: 'Asia', region: 'South Asia' },
  IN: { continent: 'Asia', region: 'South Asia' },
  MV: { continent: 'Asia', region: 'South Asia' },
  NP: { continent: 'Asia', region: 'South Asia' },
  PK: { continent: 'Asia', region: 'South Asia' },
  LK: { continent: 'Asia', region: 'South Asia' },
  CN: { continent: 'Asia', region: 'East Asia' },
  HK: { continent: 'Asia', region: 'East Asia' },
  JP: { continent: 'Asia', region: 'East Asia' },
  MO: { continent: 'Asia', region: 'East Asia' },
  MN: { continent: 'Asia', region: 'East Asia' },
  KP: { continent: 'Asia', region: 'East Asia' },
  KR: { continent: 'Asia', region: 'East Asia' },
  TW: { continent: 'Asia', region: 'East Asia' },
  BN: { continent: 'Asia', region: 'Southeast Asia' },
  KH: { continent: 'Asia', region: 'Southeast Asia' },
  ID: { continent: 'Asia', region: 'Southeast Asia' },
  LA: { continent: 'Asia', region: 'Southeast Asia' },
  MY: { continent: 'Asia', region: 'Southeast Asia' },
  MM: { continent: 'Asia', region: 'Southeast Asia' },
  PH: { continent: 'Asia', region: 'Southeast Asia' },
  SG: { continent: 'Asia', region: 'Southeast Asia' },
  TH: { continent: 'Asia', region: 'Southeast Asia' },
  TL: { continent: 'Asia', region: 'Southeast Asia' },
  VN: { continent: 'Asia', region: 'Southeast Asia' },

  // North America
  CA: { continent: 'North America', region: 'North America' },
  GL: { continent: 'North America', region: 'North America' },
  MX: { continent: 'North America', region: 'North America' },
  PM: { continent: 'North America', region: 'North America' },
  US: { continent: 'North America', region: 'North America' },
  BM: { continent: 'North America', region: 'North Atlantic' },
  BZ: { continent: 'North America', region: 'Central America' },
  CR: { continent: 'North America', region: 'Central America' },
  SV: { continent: 'North America', region: 'Central America' },
  GT: { continent: 'North America', region: 'Central America' },
  HN: { continent: 'North America', region: 'Central America' },
  NI: { continent: 'North America', region: 'Central America' },
  PA: { continent: 'North America', region: 'Central America' },
  AI: { continent: 'North America', region: 'Caribbean' },
  AG: { continent: 'North America', region: 'Caribbean' },
  AW: { continent: 'North America', region: 'Caribbean' },
  BS: { continent: 'North America', region: 'Caribbean' },
  BB: { continent: 'North America', region: 'Caribbean' },
  BQ: { continent: 'North America', region: 'Caribbean' },
  VG: { continent: 'North America', region: 'Caribbean' },
  KY: { continent: 'North America', region: 'Caribbean' },
  CU: { continent: 'North America', region: 'Caribbean' },
  CW: { continent: 'North America', region: 'Caribbean' },
  DM: { continent: 'North America', region: 'Caribbean' },
  DO: { continent: 'North America', region: 'Caribbean' },
  GD: { continent: 'North America', region: 'Caribbean' },
  GP: { continent: 'North America', region: 'Caribbean' },
  HT: { continent: 'North America', region: 'Caribbean' },
  JM: { continent: 'North America', region: 'Caribbean' },
  MQ: { continent: 'North America', region: 'Caribbean' },
  MS: { continent: 'North America', region: 'Caribbean' },
  PR: { continent: 'North America', region: 'Caribbean' },
  BL: { continent: 'North America', region: 'Caribbean' },
  KN: { continent: 'North America', region: 'Caribbean' },
  LC: { continent: 'North America', region: 'Caribbean' },
  MF: { continent: 'North America', region: 'Caribbean' },
  VC: { continent: 'North America', region: 'Caribbean' },
  SX: { continent: 'North America', region: 'Caribbean' },
  TT: { continent: 'North America', region: 'Caribbean' },
  TC: { continent: 'North America', region: 'Caribbean' },
  VI: { continent: 'North America', region: 'Caribbean' },

  // South America
  AR: { continent: 'South America', region: 'South America' },
  BO: { continent: 'South America', region: 'South America' },
  BR: { continent: 'South America', region: 'South America' },
  CL: { continent: 'South America', region: 'South America' },
  CO: { continent: 'South America', region: 'South America' },
  EC: { continent: 'South America', region: 'South America' },
  FK: { continent: 'South America', region: 'South America' },
  GF: { continent: 'South America', region: 'South America' },
  GY: { continent: 'South America', region: 'South America' },
  PY: { continent: 'South America', region: 'South America' },
  PE: { continent: 'South America', region: 'South America' },
  SR: { continent: 'South America', region: 'South America' },
  UY: { continent: 'South America', region: 'South America' },
  VE: { continent: 'South America', region: 'South America' },

  // Oceania
  AU: { continent: 'Oceania', region: 'Oceania' },
  AS: { continent: 'Oceania', region: 'Polynesia' },
  CK: { continent: 'Oceania', region: 'Polynesia' },
  FJ: { continent: 'Oceania', region: 'Melanesia' },
  PF: { continent: 'Oceania', region: 'Polynesia' },
  GU: { continent: 'Oceania', region: 'Micronesia' },
  KI: { continent: 'Oceania', region: 'Micronesia' },
  MH: { continent: 'Oceania', region: 'Micronesia' },
  FM: { continent: 'Oceania', region: 'Micronesia' },
  NR: { continent: 'Oceania', region: 'Micronesia' },
  NC: { continent: 'Oceania', region: 'Melanesia' },
  NZ: { continent: 'Oceania', region: 'Oceania' },
  NU: { continent: 'Oceania', region: 'Polynesia' },
  NF: { continent: 'Oceania', region: 'Oceania' },
  MP: { continent: 'Oceania', region: 'Micronesia' },
  PW: { continent: 'Oceania', region: 'Micronesia' },
  PG: { continent: 'Oceania', region: 'Melanesia' },
  WS: { continent: 'Oceania', region: 'Polynesia' },
  SB: { continent: 'Oceania', region: 'Melanesia' },
  TO: { continent: 'Oceania', region: 'Polynesia' },
  TV: { continent: 'Oceania', region: 'Polynesia' },
  VU: { continent: 'Oceania', region: 'Melanesia' },
  WF: { continent: 'Oceania', region: 'Polynesia' },

  // Antarctica / Territories
  AQ: { continent: 'Other', region: 'Antarctica' },
  TF: { continent: 'Other', region: 'Southern Territories' },
  IO: { continent: 'Asia', region: 'Indian Ocean' },
};

export function isExcludedCountry(code?: string | null, name?: string | null): boolean {
  const normalized = (code || '').trim().toUpperCase();
  if (normalized === 'IL') return true;
  if (name && /\bisrael\b/i.test(name)) return true;
  return false;
}

export function getCountryRegion(iso2?: string | null): RegionInfo {
  const code = (iso2 || '').trim().toUpperCase();
  if (!code) return { continent: 'Other', region: 'Global' };
  return COUNTRY_REGION_MAP[code] ?? { continent: 'Other', region: 'Global' };
}

export interface ContinentGroup {
  continent: ContinentName;
  countries: CountrySummary[];
  totalStations: number;
}

export function groupCountriesByContinent(countries: CountrySummary[]): ContinentGroup[] {
  const buckets = new Map<ContinentName, CountrySummary[]>();
  for (const name of CONTINENT_ORDER) {
    buckets.set(name, []);
  }

  for (const country of countries) {
    if (isExcludedCountry(country.iso3166_1, country.name)) continue;
    const { continent } = getCountryRegion(country.iso3166_1);
    buckets.get(continent)!.push(country);
  }

  return CONTINENT_ORDER.map((continent) => {
    const list = (buckets.get(continent) ?? []).sort((a, b) => b.stationCount - a.stationCount);
    const totalStations = list.reduce((sum, c) => sum + c.stationCount, 0);
    return { continent, countries: list, totalStations };
  }).filter((group) => group.countries.length > 0);
}
