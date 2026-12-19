import { cacheService } from './cacheService.ts';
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

export const radioBrowserService = {
  getCountries(): Promise<CountrySummary[]> {
    return cacheService.dedupe('countries', 10 * 60_000, async () => {
      const res = await fetchJson<{ countries: CountrySummary[] }>('/countries');
      return res.countries;
    });
  },

  getLanguages(limit = 60): Promise<LanguageSummary[]> {
    return cacheService.dedupe(`languages:${limit}`, 10 * 60_000, async () => {
      const res = await fetchJson<{ languages: LanguageSummary[] }>(`/languages?limit=${limit}`);
      return res.languages;
    });
  },

  getTags(limit = 40): Promise<TagSummary[]> {
    return cacheService.dedupe(`tags:${limit}`, 10 * 60_000, async () => {
      const res = await fetchJson<{ tags: TagSummary[] }>(`/tags?limit=${limit}`);
      return res.tags;
    });
  },

  getTrendingStations(limit = 24): Promise<Station[]> {
    return cacheService.dedupe(`trending:${limit}`, 3 * 60_000, async () => {
      const res = await fetchJson<{ stations: Station[] }>(`/stations/trending?limit=${limit}`);
      return res.stations;
    });
  },

  getGeoMarkers(limit = 3500): Promise<GeoStationMarker[]> {
    return cacheService.dedupe(`geo:${limit}`, 5 * 60_000, async () => {
      const res = await fetchJson<{ markers: GeoStationMarker[] }>(`/stations/geo?limit=${limit}`);
      return res.markers;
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
    return cacheService.dedupe(`search:${qs}`, 90_000, () =>
      fetchJson<SearchStationsResult>(`/stations/search?${qs}`),
    );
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
};
