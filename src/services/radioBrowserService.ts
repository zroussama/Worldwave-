import { cacheService } from './cacheService.ts';
import { radioBrowserDirect } from './radioBrowserDirect.ts';
import { isExcludedCountry } from '../data/continents.ts';
import type {
  CountrySummary,
  GeoStationMarker,
  LanguageSummary,
  Station,
  TagSummary,
} from '../types/radio.ts';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/+$/, '');
const LOCAL_SESSION_KEY = 'ww_local_session_v1';
const BACKEND_RETRY_COOLDOWN_MS = 2 * 60_000;

let backendUnavailableUntil = 0;

class BackendUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BackendUnavailableError';
  }
}

function isJsonResponse(response: Response): boolean {
  const contentType = response.headers.get('content-type') || '';
  return contentType.toLowerCase().includes('json');
}

function shouldUseDirectFallback(): boolean {
  return Date.now() < backendUnavailableUntil;
}

function markBackendUnavailable(): void {
  backendUnavailableUntil = Date.now() + BACKEND_RETRY_COOLDOWN_MS;
}

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch (err) {
    throw new BackendUnavailableError(
      err instanceof Error ? err.message : 'Unable to reach API server.',
    );
  }

  const contentTypeIsJson = isJsonResponse(response);

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    if (contentTypeIsJson) {
      try {
        const errBody = (await response.json()) as { error?: string };
        if (errBody.error) message = errBody.error;
      } catch {
        // Keep default error message
      }
      if (response.status >= 500 || response.status === 404) {
        throw new BackendUnavailableError(message);
      }
      throw new Error(message);
    }
    // Non-JSON error pages (HTML 404/502/SPA fallback) indicate backend API is missing on this host
    throw new BackendUnavailableError(message);
  }

  if (!contentTypeIsJson) {
    // e.g. Static hosts (Netlify/Vercel/Android) rewrite `/api/*` to `/index.html` (`<!doctype html>`)
    throw new BackendUnavailableError('API endpoint returned HTML instead of JSON.');
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new BackendUnavailableError('API endpoint returned invalid JSON.');
  }
}

async function withBackendFallback<T>(
  apiCall: () => Promise<T>,
  directCall: () => Promise<T>,
): Promise<T> {
  if (shouldUseDirectFallback()) {
    return directCall();
  }

  try {
    const result = await apiCall();
    backendUnavailableUntil = 0;
    return result;
  } catch (err) {
    if (err instanceof BackendUnavailableError) {
      markBackendUnavailable();
      return directCall();
    }
    throw err;
  }
}

export interface SearchStationsOptions {
  name?: string;
  country?: string;
  countrycode?: string;
  language?: string;
  tag?: string;
  order?: 'clickcount' | 'votes' | 'name' | 'bitrate' | 'clicktrend' | 'lastcheckoktime';
  reverse?: boolean;
  offset?: number;
  limit?: number;
  hidebroken?: boolean;
  has_geo_info?: boolean;
}

export interface SearchStationsResult {
  stations: Station[];
  offset: number;
  limit: number;
  hasMore: boolean;
}

export interface SessionCacheState {
  session: {
    lastCountryCode: string | null;
    recentCountries: string[];
    recentQueries: string[];
    updatedAt: string;
    hits: number;
  };
  cacheStatus: 'warm' | 'cold';
}

function readLocalSession(): SessionCacheState {
  const empty: SessionCacheState = {
    session: {
      lastCountryCode: null,
      recentCountries: [],
      recentQueries: [],
      updatedAt: new Date().toISOString(),
      hits: 0,
    },
    cacheStatus: 'cold',
  };

  try {
    const raw = localStorage.getItem(LOCAL_SESSION_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as SessionCacheState['session'];
    if (!parsed || typeof parsed !== 'object') return empty;
    return {
      session: {
        lastCountryCode: parsed.lastCountryCode ?? null,
        recentCountries: Array.isArray(parsed.recentCountries) ? parsed.recentCountries : [],
        recentQueries: Array.isArray(parsed.recentQueries) ? parsed.recentQueries : [],
        updatedAt: parsed.updatedAt ?? new Date().toISOString(),
        hits: Number(parsed.hits ?? 0) + 1,
      },
      cacheStatus: 'warm',
    };
  } catch {
    return empty;
  }
}

function writeLocalSession(patch: { lastCountryCode?: string; recentQuery?: string }): SessionCacheState {
  const current = readLocalSession().session;
  const nextCountry = patch.lastCountryCode?.trim().toUpperCase() || null;
  const nextQuery = patch.recentQuery?.trim() || null;

  const recentCountries =
    nextCountry && !isExcludedCountry(nextCountry)
      ? [nextCountry, ...current.recentCountries.filter((c) => c !== nextCountry)].slice(0, 6)
      : current.recentCountries;

  const recentQueries = nextQuery
    ? [nextQuery, ...current.recentQueries.filter((q) => q !== nextQuery)].slice(0, 8)
    : current.recentQueries;

  const updated: SessionCacheState = {
    session: {
      lastCountryCode:
        nextCountry && !isExcludedCountry(nextCountry) ? nextCountry : current.lastCountryCode,
      recentCountries,
      recentQueries,
      updatedAt: new Date().toISOString(),
      hits: current.hits,
    },
    cacheStatus: 'warm',
  };

  try {
    localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(updated.session));
  } catch {
    // Ignore storage errors
  }

  return updated;
}

export const radioBrowserService = {
  getCountries(): Promise<CountrySummary[]> {
    return cacheService.dedupePersistent('countries', 30 * 60_000, () =>
      withBackendFallback(
        async () => {
          const res = await fetchJson<{ countries: CountrySummary[] }>('/countries');
          return res.countries.filter((c) => !isExcludedCountry(c.iso3166_1, c.name));
        },
        () => radioBrowserDirect.getCountries(),
      ),
    );
  },

  getLanguages(limit = 60): Promise<LanguageSummary[]> {
    return cacheService.dedupePersistent(`languages:${limit}`, 30 * 60_000, () =>
      withBackendFallback(
        async () => {
          const res = await fetchJson<{ languages: LanguageSummary[] }>(`/languages?limit=${limit}`);
          return res.languages;
        },
        () => radioBrowserDirect.getLanguages(limit),
      ),
    );
  },

  getTags(limit = 40): Promise<TagSummary[]> {
    return cacheService.dedupePersistent(`tags:${limit}`, 30 * 60_000, () =>
      withBackendFallback(
        async () => {
          const res = await fetchJson<{ tags: TagSummary[] }>(`/tags?limit=${limit}`);
          return res.tags;
        },
        () => radioBrowserDirect.getTags(limit),
      ),
    );
  },

  getTrendingStations(limit = 24): Promise<Station[]> {
    return cacheService.dedupePersistent(`trending:${limit}`, 5 * 60_000, () =>
      withBackendFallback(
        async () => {
          const res = await fetchJson<{ stations: Station[] }>(`/stations/trending?limit=${limit}`);
          return res.stations.filter((s) => !isExcludedCountry(s.countryCode, s.country));
        },
        () => radioBrowserDirect.getTrendingStations(limit),
      ),
    );
  },

  getGeoMarkers(limit = 3500): Promise<GeoStationMarker[]> {
    return cacheService.dedupePersistent(`geo:${limit}`, 10 * 60_000, () =>
      withBackendFallback(
        async () => {
          const res = await fetchJson<{ markers: GeoStationMarker[] }>(`/stations/geo?limit=${limit}`);
          return res.markers.filter((m) => !isExcludedCountry(m.countryCode, m.country));
        },
        () => radioBrowserDirect.getGeoMarkers(limit),
      ),
    );
  },

  searchStations(options: SearchStationsOptions): Promise<SearchStationsResult> {
    const params = new URLSearchParams();
    if (options.name) params.set('name', options.name);
    if (options.country) params.set('country', options.country);
    if (options.countrycode) params.set('countrycode', options.countrycode);
    if (options.language) params.set('language', options.language);
    if (options.tag) params.set('tag', options.tag);
    if (options.order) params.set('order', options.order);
    if (options.reverse !== undefined) params.set('reverse', String(options.reverse));
    if (options.offset !== undefined) params.set('offset', String(options.offset));
    if (options.limit !== undefined) params.set('limit', String(options.limit));
    if (options.hidebroken !== undefined) params.set('hidebroken', String(options.hidebroken));
    if (options.has_geo_info !== undefined) params.set('has_geo_info', String(options.has_geo_info));

    const qs = params.toString();
    return cacheService.dedupePersistent(`search:${qs}`, 3 * 60_000, () =>
      withBackendFallback(
        async () => {
          const res = await fetchJson<SearchStationsResult>(`/stations/search?${qs}`);
          return {
            ...res,
            stations: res.stations.filter((s) => !isExcludedCountry(s.countryCode, s.country)),
          };
        },
        () => radioBrowserDirect.searchStations(options),
      ),
    );
  },

  async getSimilarStations(station: Station, limit = 10): Promise<Station[]> {
    const cacheKey = `similar:${station.stationuuid}:${limit}`;
    return cacheService.dedupe(cacheKey, 5 * 60_000, async () => {
      const primaryTag = station.tags.find((t) => t.trim().length > 1) ?? '';
      const collected = new Map<string, Station>();

      const addMatches = (list: Station[]) => {
        for (const s of list) {
          if (s.stationuuid === station.stationuuid) continue;
          if (isExcludedCountry(s.countryCode, s.country)) continue;
          if (!collected.has(s.stationuuid)) {
            collected.set(s.stationuuid, s);
          }
          if (collected.size >= limit) break;
        }
      };

      const promises: Promise<SearchStationsResult>[] = [];
      if (primaryTag) {
        promises.push(
          this.searchStations({
            tag: primaryTag,
            limit: limit + 4,
            order: 'clickcount',
            reverse: true,
          }),
        );
      }
      if (station.countryCode && !isExcludedCountry(station.countryCode, station.country)) {
        promises.push(
          this.searchStations({
            countrycode: station.countryCode,
            limit: limit + 4,
            order: 'clickcount',
            reverse: true,
          }),
        );
      }

      if (promises.length > 0) {
        const results = await Promise.allSettled(promises);
        for (const r of results) {
          if (r.status === 'fulfilled') addMatches(r.value.stations);
        }
      }

      if (collected.size < Math.min(limit, 5)) {
        const trending = await this.getTrendingStations(limit + 6);
        addMatches(trending);
      }

      return Array.from(collected.values()).slice(0, limit);
    });
  },

  getStationByUuid(uuid: string): Promise<Station> {
    return cacheService.dedupe(`station:${uuid}`, 5 * 60_000, () =>
      withBackendFallback(
        async () => {
          const res = await fetchJson<{ station: Station }>(`/stations/${encodeURIComponent(uuid)}`);
          return res.station;
        },
        () => radioBrowserDirect.getStationByUuid(uuid),
      ),
    );
  },

  registerStationClick(uuid: string): Promise<{ ok: boolean }> {
    return withBackendFallback(
      () =>
        fetchJson<{ ok: boolean }>(`/stations/${encodeURIComponent(uuid)}/click`, {
          method: 'POST',
        }),
      () => radioBrowserDirect.registerClick(uuid),
    );
  },

  getSessionCache(): Promise<SessionCacheState> {
    return withBackendFallback(
      () => fetchJson<SessionCacheState>('/session/cache'),
      async () => readLocalSession(),
    );
  },

  updateSessionCache(patch: {
    lastCountryCode?: string;
    recentQuery?: string;
  }): Promise<SessionCacheState> {
    return withBackendFallback(
      () =>
        fetchJson<SessionCacheState>('/session/cache', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        }),
      async () => writeLocalSession(patch),
    );
  },
};
