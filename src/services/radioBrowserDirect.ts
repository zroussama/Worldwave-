import { isExcludedCountry } from '../data/continents.ts';
import type {
  CountrySummary,
  GeoStationMarker,
  LanguageSummary,
  Station,
  TagSummary,
} from '../types/radio.ts';
import type { SearchStationsOptions, SearchStationsResult } from './radioBrowserService.ts';

/**
 * Public HTTPS Radio-Browser mirrors that support browser CORS (`Access-Control-Allow-Origin: *`).
 * Used automatically when the app is deployed on static hosting (Netlify, Vercel, GitHub Pages,
 * or native Capacitor Android) without a separate Express backend attached at `/api`.
 */
const PUBLIC_MIRRORS = [
  'https://de1.api.radio-browser.info',
  'https://nl1.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
  'https://fr1.api.radio-browser.info',
] as const;

const REQUEST_TIMEOUT_MS = 12_000;

interface RawRadioBrowserStation {
  stationuuid: string;
  name?: string;
  url?: string;
  url_resolved?: string;
  homepage?: string;
  favicon?: string;
  tags?: string;
  country?: string;
  countrycode?: string;
  state?: string;
  language?: string;
  votes?: number;
  codec?: string;
  bitrate?: number;
  hls?: number;
  lastcheckok?: number;
  ssl_error?: number;
  lastcheckoktime_iso8601?: string | null;
  clickcount?: number;
  clicktrend?: number;
  geo_lat?: number | null;
  geo_long?: number | null;
}

function sanitizeHttpUrl(raw: string | null | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

function isValidCoordinate(lat: number | null | undefined, lng: number | null | undefined): boolean {
  if (typeof lat !== 'number' || typeof lng !== 'number') return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return false;
  if (lat === 0 && lng === 0) return false;
  return true;
}

function normalizeStation(raw: RawRadioBrowserStation): Station {
  const hasCoordinates = isValidCoordinate(raw.geo_lat, raw.geo_long);
  const tags = raw.tags
    ? raw.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 8)
    : [];

  const safeUrl = sanitizeHttpUrl(raw.url);
  const safeUrlResolved = sanitizeHttpUrl(raw.url_resolved) || safeUrl;

  return {
    stationuuid: raw.stationuuid,
    name: (raw.name || '').trim() || 'Untitled Station',
    url: safeUrl,
    urlResolved: safeUrlResolved,
    homepage: sanitizeHttpUrl(raw.homepage),
    favicon: sanitizeHttpUrl(raw.favicon),
    tags,
    country: (raw.country || '').trim() || 'Unknown',
    countryCode: (raw.countrycode || '').trim().toUpperCase(),
    state: (raw.state || '').trim(),
    language: (raw.language || '').trim(),
    votes: Number(raw.votes ?? 0),
    codec: (raw.codec || 'UNKNOWN').trim().toUpperCase(),
    bitrate: Number(raw.bitrate ?? 0),
    isHls: raw.hls === 1,
    isOnline: raw.lastcheckok === 1,
    sslError: raw.ssl_error === 1,
    lastCheckOkTime: raw.lastcheckoktime_iso8601 ?? null,
    clickCount: Number(raw.clickcount ?? 0),
    clickTrend: Number(raw.clicktrend ?? 0),
    geoLat: hasCoordinates ? (raw.geo_lat as number) : null,
    geoLong: hasCoordinates ? (raw.geo_long as number) : null,
    hasCoordinates,
  };
}

let preferredMirrorIndex = Math.floor(Math.random() * PUBLIC_MIRRORS.length);

async function fetchFromPublicMirrors<T>(path: string): Promise<T> {
  let lastError: unknown = null;

  for (let attempt = 0; attempt < PUBLIC_MIRRORS.length; attempt++) {
    const idx = (preferredMirrorIndex + attempt) % PUBLIC_MIRRORS.length;
    const baseUrl = PUBLIC_MIRRORS[idx];
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(`${baseUrl}${path}`, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      window.clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} from radio directory`);
      }

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.toLowerCase().includes('json')) {
        throw new Error('Radio directory returned a non-JSON response');
      }

      const data = (await response.json()) as T;
      preferredMirrorIndex = idx;
      return data;
    } catch (err) {
      window.clearTimeout(timeout);
      lastError = err;
    }
  }

  throw new Error(
    lastError instanceof Error
      ? `Unable to reach radio directory: ${lastError.message}`
      : 'Unable to reach radio directory right now.',
  );
}

export const radioBrowserDirect = {
  async getCountries(): Promise<CountrySummary[]> {
    const raw = await fetchFromPublicMirrors<
      Array<{ name: string; iso_3166_1: string; stationcount: number }>
    >('/json/countries?order=stationcount&reverse=true');

    const byCode = new Map<string, CountrySummary>();
    for (const item of raw) {
      const code = (item.iso_3166_1 || '').trim().toUpperCase();
      const name = (item.name || code).trim();
      if (!code || item.stationcount <= 0 || isExcludedCountry(code, name)) continue;
      const existing = byCode.get(code);
      if (!existing || item.stationcount > existing.stationCount) {
        byCode.set(code, {
          name,
          iso3166_1: code,
          stationCount: Number(item.stationcount),
        });
      }
    }

    return Array.from(byCode.values()).sort((a, b) => b.stationCount - a.stationCount);
  },

  async getLanguages(limit = 60): Promise<LanguageSummary[]> {
    const raw = await fetchFromPublicMirrors<
      Array<{ name: string; iso_639: string; stationcount: number }>
    >(`/json/languages?order=stationcount&reverse=true&limit=${limit}`);

    return raw
      .filter((l) => l.name && l.stationcount > 0)
      .map((l) => ({
        name: l.name.trim(),
        iso639: l.iso_639 || '',
        stationCount: Number(l.stationcount),
      }));
  },

  async getTags(limit = 40): Promise<TagSummary[]> {
    const raw = await fetchFromPublicMirrors<Array<{ name: string; stationcount: number }>>(
      `/json/tags?order=stationcount&reverse=true&hidebroken=true&limit=${limit}`,
    );

    return raw
      .filter((t) => t.name && t.stationcount > 5)
      .map((t) => ({
        name: t.name.trim(),
        stationCount: Number(t.stationcount),
      }));
  },

  async getTrendingStations(limit = 24): Promise<Station[]> {
    const raw = await fetchFromPublicMirrors<RawRadioBrowserStation[]>(
      `/json/stations/search?order=clickcount&reverse=true&hidebroken=true&limit=${limit + 10}`,
    );

    return raw
      .map(normalizeStation)
      .filter((s) => Boolean(s.urlResolved) && !isExcludedCountry(s.countryCode, s.country))
      .slice(0, limit);
  },

  async getGeoMarkers(limit = 3500): Promise<GeoStationMarker[]> {
    const raw = await fetchFromPublicMirrors<RawRadioBrowserStation[]>(
      `/json/stations/search?has_geo_info=true&hidebroken=true&order=clickcount&reverse=true&limit=${limit}`,
    );

    const markers: GeoStationMarker[] = [];
    for (const s of raw) {
      if (!isValidCoordinate(s.geo_lat, s.geo_long)) continue;
      const normalized = normalizeStation(s);
      if (!normalized.urlResolved || isExcludedCountry(normalized.countryCode, normalized.country)) {
        continue;
      }
      markers.push({
        stationuuid: normalized.stationuuid,
        name: normalized.name,
        country: normalized.country,
        countryCode: normalized.countryCode,
        tags: normalized.tags,
        favicon: normalized.favicon,
        codec: normalized.codec,
        bitrate: normalized.bitrate,
        isHls: normalized.isHls,
        isOnline: normalized.isOnline,
        urlResolved: normalized.urlResolved,
        url: normalized.url,
        clickCount: normalized.clickCount,
        geoLat: s.geo_lat as number,
        geoLong: s.geo_long as number,
      });
    }
    return markers;
  },

  async searchStations(options: SearchStationsOptions): Promise<SearchStationsResult> {
    const query = new URLSearchParams();
    const limit = Math.min(Math.max(options.limit ?? 30, 1), 100);
    const offset = Math.max(options.offset ?? 0, 0);

    if (isExcludedCountry(options.countrycode, options.country)) {
      return { stations: [], offset, limit, hasMore: false };
    }

    if (options.name) query.set('name', options.name);
    if (options.country) query.set('country', options.country);
    if (options.countrycode) query.set('countrycode', options.countrycode.toUpperCase());
    if (options.language) query.set('language', options.language);
    if (options.tag) query.set('tag', options.tag);
    if (options.has_geo_info !== undefined) query.set('has_geo_info', String(options.has_geo_info));

    query.set('order', options.order ?? 'clickcount');
    query.set('reverse', String(options.reverse ?? true));
    query.set('hidebroken', String(options.hidebroken ?? true));
    query.set('offset', String(offset));
    query.set('limit', String(limit + 1));

    const raw = await fetchFromPublicMirrors<RawRadioBrowserStation[]>(
      `/json/stations/search?${query.toString()}`,
    );

    const hasMore = raw.length > limit;
    const sliced = hasMore ? raw.slice(0, limit) : raw;

    return {
      stations: sliced
        .map(normalizeStation)
        .filter((s) => Boolean(s.urlResolved) && !isExcludedCountry(s.countryCode, s.country)),
      offset,
      limit,
      hasMore,
    };
  },

  async getStationByUuid(uuid: string): Promise<Station> {
    const raw = await fetchFromPublicMirrors<RawRadioBrowserStation[]>(
      `/json/stations/byuuid/${encodeURIComponent(uuid)}`,
    );
    if (!raw || raw.length === 0) {
      throw new Error('Station not found');
    }
    const normalized = normalizeStation(raw[0]);
    if (isExcludedCountry(normalized.countryCode, normalized.country)) {
      throw new Error('Station not found');
    }
    return normalized;
  },

  async registerClick(uuid: string): Promise<{ ok: boolean }> {
    try {
      await fetchFromPublicMirrors<unknown>(`/json/url/${encodeURIComponent(uuid)}`);
      return { ok: true };
    } catch {
      return { ok: false };
    }
  },
};
