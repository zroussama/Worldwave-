import dns from 'node:dns/promises';
import { serverConfig } from '../config.ts';
import { cacheService } from './cacheService.ts';
import type {
  CountrySummary,
  GeoStationMarker,
  LanguageSummary,
  RadioBrowserStationRaw,
  Station,
  StationSearchParams,
  TagSummary,
} from '../types.ts';

interface DiscoveredMirror {
  baseUrl: string;
  cooldownUntil: number;
}

const SERVER_CACHE_KEY = 'rb:mirrors';

function isExcludedCountry(code?: string | null, name?: string | null): boolean {
  const normalizedCode = (code || '').trim().toUpperCase();
  if (normalizedCode === 'IL') return true;
  if (name && /\bisrael\b/i.test(name)) return true;
  return false;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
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

function isValidCoordinate(lat: number | null, lng: number | null): boolean {
  if (typeof lat !== 'number' || typeof lng !== 'number') return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return false;
  if (lat === 0 && lng === 0) return false;
  return true;
}

function normalizeStation(raw: RadioBrowserStationRaw): Station {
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
    geoLat: hasCoordinates ? raw.geo_lat : null,
    geoLong: hasCoordinates ? raw.geo_long : null,
    hasCoordinates,
  };
}

export class RadioBrowserService {
  private mirrors: DiscoveredMirror[] = [];

  /**
   * Follows documented Radio-Browser server discovery:
   * 1. DNS SRV lookup of _api._tcp.radio-browser.info
   * 2. Fallback to DNS A lookup of all.api.radio-browser.info + reverse DNS
   * 3. Randomize mirror list to balance community load
   */
  async discoverServers(forceRefresh = false): Promise<DiscoveredMirror[]> {
    if (!forceRefresh) {
      const cached = cacheService.get<DiscoveredMirror[]>(SERVER_CACHE_KEY);
      if (cached && cached.length > 0) {
        this.mirrors = cached;
        return cached;
      }
    }

    const hostnames = new Set<string>();

    try {
      const srvRecords = await dns.resolveSrv('_api._tcp.radio-browser.info');
      for (const rec of srvRecords) {
        const cleaned = rec.name.replace(/\.$/, '').toLowerCase();
        if (cleaned.endsWith('.radio-browser.info')) {
          hostnames.add(cleaned);
        }
      }
    } catch {
      // Proceed to A-record fallback
    }

    if (hostnames.size === 0) {
      try {
        const ips = await dns.resolve4('all.api.radio-browser.info');
        await Promise.all(
          ips.map(async (ip) => {
            try {
              const ptrs = await dns.reverse(ip);
              for (const host of ptrs) {
                const cleaned = host.replace(/\.$/, '').toLowerCase();
                if (cleaned.endsWith('.radio-browser.info')) {
                  hostnames.add(cleaned);
                }
              }
            } catch {
              // Ignore single PTR failure
            }
          }),
        );
      } catch {
        // Proceed to round-robin alias fallback
      }
    }

    if (hostnames.size === 0) {
      hostnames.add('all.api.radio-browser.info');
    }

    const discovered = shuffle(Array.from(hostnames)).map((host) => ({
      baseUrl: `https://${host}`,
      cooldownUntil: 0,
    }));

    this.mirrors = discovered;
    cacheService.set(SERVER_CACHE_KEY, discovered, serverConfig.cacheTtl.serversMs);
    return discovered;
  }

  private async requestJson<T>(path: string, method: 'GET' | 'POST' = 'GET'): Promise<T> {
    const mirrors = await this.discoverServers();
    const now = Date.now();
    const healthyFirst = [
      ...mirrors.filter((m) => m.cooldownUntil <= now),
      ...mirrors.filter((m) => m.cooldownUntil > now),
    ];

    let lastError: unknown = null;

    for (const mirror of healthyFirst) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), serverConfig.requestTimeoutMs);

      try {
        const response = await fetch(`${mirror.baseUrl}${path}`, {
          method,
          signal: controller.signal,
          headers: {
            'User-Agent': serverConfig.userAgent,
            Accept: 'application/json',
          },
        });

        clearTimeout(timeout);

        if (!response.ok) {
          throw new Error(`HTTP ${response.status} from ${mirror.baseUrl}`);
        }

        return (await response.json()) as T;
      } catch (err) {
        clearTimeout(timeout);
        mirror.cooldownUntil = Date.now() + 60_000;
        lastError = err;
      }
    }

    const refreshed = await this.discoverServers(true);
    for (const mirror of refreshed) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), serverConfig.requestTimeoutMs);
      try {
        const response = await fetch(`${mirror.baseUrl}${path}`, {
          method,
          signal: controller.signal,
          headers: {
            'User-Agent': serverConfig.userAgent,
            Accept: 'application/json',
          },
        });
        clearTimeout(timeout);
        if (response.ok) {
          return (await response.json()) as T;
        }
      } catch (err) {
        clearTimeout(timeout);
        lastError = err;
      }
    }

    throw new Error(
      `Radio-Browser directory unavailable across discovered servers: ${
        lastError instanceof Error ? lastError.message : 'Unknown error'
      }`,
    );
  }

  async getCountries(): Promise<CountrySummary[]> {
    return cacheService.getOrSet('rb:countries', serverConfig.cacheTtl.countriesMs, async () => {
      const raw = await this.requestJson<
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
    });
  }

  async getLanguages(limit = 80): Promise<LanguageSummary[]> {
    return cacheService.getOrSet(
      `rb:languages:${limit}`,
      serverConfig.cacheTtl.languagesMs,
      async () => {
        const raw = await this.requestJson<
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
    );
  }

  async getTags(limit = 60): Promise<TagSummary[]> {
    return cacheService.getOrSet(`rb:tags:${limit}`, serverConfig.cacheTtl.tagsMs, async () => {
      const raw = await this.requestJson<Array<{ name: string; stationcount: number }>>(
        `/json/tags?order=stationcount&reverse=true&hidebroken=true&limit=${limit}`,
      );
      return raw
        .filter((t) => t.name && t.stationcount > 5)
        .map((t) => ({
          name: t.name.trim(),
          stationCount: Number(t.stationcount),
        }));
    });
  }

  async getTrendingStations(limit = 24): Promise<Station[]> {
    return cacheService.getOrSet(
      `rb:trending:${limit}`,
      serverConfig.cacheTtl.trendingMs,
      async () => {
        const raw = await this.requestJson<RadioBrowserStationRaw[]>(
          `/json/stations/search?order=clickcount&reverse=true&hidebroken=true&limit=${limit + 10}`,
        );
        return raw
          .map(normalizeStation)
          .filter((s) => Boolean(s.urlResolved) && !isExcludedCountry(s.countryCode, s.country))
          .slice(0, limit);
      },
    );
  }

  async searchStations(params: StationSearchParams): Promise<{
    stations: Station[];
    offset: number;
    limit: number;
    hasMore: boolean;
  }> {
    const query = new URLSearchParams();
    const limit = Math.min(Math.max(params.limit ?? 30, 1), 100);
    const offset = Math.max(params.offset ?? 0, 0);

    if (isExcludedCountry(params.countrycode, params.country)) {
      return { stations: [], offset, limit, hasMore: false };
    }

    if (params.name) query.set('name', params.name);
    if (params.country) query.set('country', params.country);
    if (params.countrycode) query.set('countrycode', params.countrycode.toUpperCase());
    if (params.language) query.set('language', params.language);
    if (params.tag) query.set('tag', params.tag);
    if (params.has_geo_info !== undefined) query.set('has_geo_info', String(params.has_geo_info));

    query.set('order', params.order ?? 'clickcount');
    query.set('reverse', String(params.reverse ?? true));
    query.set('hidebroken', String(params.hidebroken ?? true));
    query.set('offset', String(offset));
    query.set('limit', String(limit + 1));

    const cacheKey = `rb:search:${query.toString()}`;
    return cacheService.getOrSet(cacheKey, serverConfig.cacheTtl.searchMs, async () => {
      const raw = await this.requestJson<RadioBrowserStationRaw[]>(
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
    });
  }

  async getGeoMarkers(limit = 3500): Promise<GeoStationMarker[]> {
    return cacheService.getOrSet(`rb:geo:${limit}`, serverConfig.cacheTtl.geoMarkersMs, async () => {
      const raw = await this.requestJson<RadioBrowserStationRaw[]>(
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
    });
  }

  async getStationByUuid(uuid: string): Promise<Station | null> {
    return cacheService.getOrSet(`rb:station:${uuid}`, serverConfig.cacheTtl.stationMs, async () => {
      const raw = await this.requestJson<RadioBrowserStationRaw[]>(
        `/json/stations/byuuid/${encodeURIComponent(uuid)}`,
      );
      if (!raw || raw.length === 0) return null;
      const normalized = normalizeStation(raw[0]);
      if (isExcludedCountry(normalized.countryCode, normalized.country)) return null;
      return normalized;
    });
  }

  async registerClick(uuid: string): Promise<{ ok: boolean; message?: string }> {
    return this.requestJson<{ ok: boolean; message?: string }>(
      `/json/url/${encodeURIComponent(uuid)}`,
      'GET',
    );
  }

  getDiscoveredServerCount(): number {
    return this.mirrors.length;
  }
}

export const radioBrowserService = new RadioBrowserService();
