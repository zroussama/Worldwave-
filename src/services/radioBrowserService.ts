import { cacheService } from './cacheService.ts';
import { isExcludedCountry } from '../data/continents.ts';
import type {
  CountrySummary,
  GeoStationMarker,
  LanguageSummary,
  Station,
  TagSummary,
} from '../types/radio.ts';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errBody = (await response.json()) as { error?: string };
      if (errBody.error) message = errBody.error;
    } catch {
      // Keep default error message
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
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

export const radioBrowserService = {
  getCountries(): Promise<CountrySummary[]> {
    return cacheService.dedupePersistent('countries', 30 * 60_000, async () => {
      const res = await fetchJson<{ countries: CountrySummary[] }>('/countries');
      return res.countries.filter((c) => !isExcludedCountry(c.iso3166_1, c.name));
    });
  },

  getLanguages(limit = 60): Promise<LanguageSummary[]> {
    return cacheService.dedupePersistent(`languages:${limit}`, 30 * 60_000, async () => {
      const res = await fetchJson<{ languages: LanguageSummary[] }>(`/languages?limit=${limit}`);
      return res.languages;
    });
  },

  getTags(limit = 40): Promise<TagSummary[]> {
    return cacheService.dedupePersistent(`tags:${limit}`, 30 * 60_000, async () => {
      const res = await fetchJson<{ tags: TagSummary[] }>(`/tags?limit=${limit}`);
      return res.tags;
    });
  },

  getTrendingStations(limit = 24): Promise<Station[]> {
    return cacheService.dedupePersistent(`trending:${limit}`, 5 * 60_000, async () => {
      const res = await fetchJson<{ stations: Station[] }>(`/stations/trending?limit=${limit}`);
      return res.stations.filter((s) => !isExcludedCountry(s.countryCode, s.country));
    });
  },

  getGeoMarkers(limit = 3500): Promise<GeoStationMarker[]> {
    return cacheService.dedupePersistent(`geo:${limit}`, 10 * 60_000, async () => {
      const res = await fetchJson<{ markers: GeoStationMarker[] }>(`/stations/geo?limit=${limit}`);
      return res.markers.filter((m) => !isExcludedCountry(m.countryCode, m.country));
    });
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
    return cacheService.dedupePersistent(`search:${qs}`, 3 * 60_000, async () => {
      const res = await fetchJson<SearchStationsResult>(`/stations/search?${qs}`);
      return {
        ...res,
        stations: res.stations.filter((s) => !isExcludedCountry(s.countryCode, s.country)),
      };
    });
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
    return cacheService.dedupe(`station:${uuid}`, 5 * 60_000, async () => {
      const res = await fetchJson<{ station: Station }>(`/stations/${encodeURIComponent(uuid)}`);
      return res.station;
    });
  },

  registerStationClick(uuid: string): Promise<{ ok: boolean }> {
    return fetchJson<{ ok: boolean }>(`/stations/${encodeURIComponent(uuid)}/click`, {
      method: 'POST',
    });
  },

  getSessionCache(): Promise<SessionCacheState> {
    return fetchJson<SessionCacheState>('/session/cache');
  },

  updateSessionCache(patch: {
    lastCountryCode?: string;
    recentQuery?: string;
  }): Promise<SessionCacheState> {
    return fetchJson<SessionCacheState>('/session/cache', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
  },
};
