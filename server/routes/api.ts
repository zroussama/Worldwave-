import { Router } from 'express';
import { z } from 'zod';
import { serverConfig } from '../config.ts';
import { radioBrowserService } from '../services/radioBrowserService.ts';
import { radioStreamService } from '../services/radioStreamService.ts';
import { cacheService } from '../services/cacheService.ts';
import { sessionCacheService } from '../services/sessionCacheService.ts';

export const apiRouter = Router();

const sessionUpdateSchema = z.object({
  lastCountryCode: z.string().trim().length(2).optional(),
  recentQuery: z.string().trim().min(1).max(80).optional(),
});

const reportSchema = z.object({
  category: z.enum(['stream', 'station_info', 'bug', 'suggestion']),
  message: z.string().trim().min(6).max(800),
  pagePath: z.string().trim().max(200).optional(),
  stationName: z.string().trim().max(160).optional(),
  stationUuid: z.string().trim().max(80).optional(),
});

interface StoredReport {
  id: string;
  category: string;
  message: string;
  pagePath?: string;
  stationName?: string;
  stationUuid?: string;
  createdAt: string;
}

const MAX_REPORTS = 200;
const recentReports: StoredReport[] = [];

const searchQuerySchema = z.object({
  name: z.string().trim().max(120).optional(),
  country: z.string().trim().max(120).optional(),
  countrycode: z.string().trim().length(2).optional(),
  language: z.string().trim().max(80).optional(),
  tag: z.string().trim().max(80).optional(),
  order: z
    .enum(['clickcount', 'votes', 'name', 'bitrate', 'clicktrend', 'lastcheckoktime'])
    .optional(),
  reverse: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  offset: z.coerce.number().int().min(0).max(50000).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  hidebroken: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  has_geo_info: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

const uuidSchema = z.string().uuid();

apiRouter.get('/', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.json({
    name: 'WorldWave API',
    version: serverConfig.apiVersion,
    status: 'ok',
    endpoints: {
      health: 'GET /api/health',
      meta: 'GET /api/meta',
      appVersion: 'GET /api/app/version',
      sessionCache: 'GET|POST /api/session/cache',
      countries: 'GET /api/countries',
      languages: 'GET /api/languages?limit=80',
      tags: 'GET /api/tags?limit=60',
      trendingStations: 'GET /api/stations/trending?limit=24',
      geoMarkers: 'GET /api/stations/geo?limit=3500',
      searchStations: 'GET /api/stations/search?name=&countrycode=&language=&tag=&limit=30',
      stationById: 'GET /api/stations/:uuid',
      registerClick: 'POST /api/stations/:uuid/click',
      streamProxy: 'GET /api/stream/proxy?url=...',
      reportIssue: 'POST /api/report',
      reportsSummary: 'GET /api/reports/summary',
    },
  });
});

apiRouter.get('/health', async (_req, res) => {
  try {
    await radioBrowserService.discoverServers();
    res.json({
      status: 'ok',
      version: serverConfig.apiVersion,
      mirrorsDiscovered: radioBrowserService.getDiscoveredServerCount(),
      cache: cacheService.stats(),
      sessions: sessionCacheService.stats(),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(503).json({
      status: 'degraded',
      error: err instanceof Error ? err.message : 'Discovery failed',
    });
  }
});

apiRouter.get('/meta', async (_req, res, next) => {
  try {
    const countries = await radioBrowserService.getCountries();
    res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
    res.json({
      name: 'WorldWave',
      apiVersion: serverConfig.apiVersion,
      countryCount: countries.length,
      mirrorsDiscovered: radioBrowserService.getDiscoveredServerCount(),
      uptimeSeconds: Math.round(process.uptime()),
      cache: cacheService.stats(),
      sessions: sessionCacheService.stats(),
      androidApkReady: serverConfig.android.apkDownloadUrl !== null,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/app/version', (_req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=300');
  res.json({
    platform: 'android',
    appName: serverConfig.android.appName,
    packageId: serverConfig.android.packageId,
    versionName: serverConfig.android.versionName,
    versionCode: serverConfig.android.versionCode,
    minAndroidVersion: serverConfig.android.minAndroidVersion,
    apkReady: serverConfig.android.apkDownloadUrl !== null,
    apkDownloadUrl: serverConfig.android.apkDownloadUrl,
    apkSha256: serverConfig.android.apkSha256,
    updatedAt: new Date().toISOString(),
  });
});

apiRouter.get('/session/cache', (req, res) => {
  const result = sessionCacheService.get(req);
  res.setHeader('Cache-Control', 'private, max-age=60');
  res.json(result);
});

apiRouter.post('/session/cache', (req, res) => {
  const parsed = sessionUpdateSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid session cache payload' });
    return;
  }
  let session = sessionCacheService.get(req).session;
  if (parsed.data.lastCountryCode) {
    session = sessionCacheService.recordCountry(req, parsed.data.lastCountryCode);
  }
  if (parsed.data.recentQuery) {
    session = sessionCacheService.recordQuery(req, parsed.data.recentQuery);
  }
  res.json({ session, cacheStatus: 'warm' });
});

apiRouter.get('/countries', async (_req, res, next) => {
  try {
    const countries = await radioBrowserService.getCountries();
    res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
    res.json({ countries });
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/languages', async (req, res, next) => {
  try {
    const rawLimit = Number(req.query.limit ?? 80);
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.floor(rawLimit), 1), 200) : 80;
    const languages = await radioBrowserService.getLanguages(limit);
    res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
    res.json({ languages });
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/tags', async (req, res, next) => {
  try {
    const rawLimit = Number(req.query.limit ?? 60);
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.floor(rawLimit), 1), 150) : 60;
    const tags = await radioBrowserService.getTags(limit);
    res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
    res.json({ tags });
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/stations/trending', async (req, res, next) => {
  try {
    const rawLimit = Number(req.query.limit ?? 24);
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.floor(rawLimit), 1), 60) : 24;
    const stations = await radioBrowserService.getTrendingStations(limit);
    res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=300');
    res.json({ stations });
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/stations/geo', async (req, res, next) => {
  try {
    const rawLimit = Number(req.query.limit ?? 3500);
    const limit = Number.isFinite(rawLimit)
      ? Math.min(Math.max(Math.floor(rawLimit), 100), 6000)
      : 3500;
    const markers = await radioBrowserService.getGeoMarkers(limit);
    res.setHeader('Cache-Control', 'public, max-age=180, stale-while-revalidate=600');
    res.json({ markers, count: markers.length });
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/stations/search', async (req, res, next) => {
  try {
    const parsed = searchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid search parameters',
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      });
      return;
    }
    const code = parsed.data.countrycode?.toUpperCase();
    const countryName = parsed.data.country ?? '';
    if (code === 'IL' || /\bisrael\b/i.test(countryName)) {
      res.json({
        stations: [],
        offset: parsed.data.offset ?? 0,
        limit: parsed.data.limit ?? 30,
        hasMore: false,
      });
      return;
    }
    if (code) {
      sessionCacheService.recordCountry(req, code);
    }
    if (parsed.data.name) {
      sessionCacheService.recordQuery(req, parsed.data.name);
    }
    const result = await radioBrowserService.searchStations(parsed.data);
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=180');
    res.json(result);
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/stations/:uuid', async (req, res, next) => {
  try {
    const parsed = uuidSchema.safeParse(req.params.uuid);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid station UUID' });
      return;
    }
    const station = await radioBrowserService.getStationByUuid(parsed.data);
    if (!station) {
      res.status(404).json({ error: 'Station not found' });
      return;
    }
    res.json({ station });
  } catch (err) {
    next(err);
  }
});

apiRouter.post('/stations/:uuid/click', async (req, res, next) => {
  try {
    const parsed = uuidSchema.safeParse(req.params.uuid);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid station UUID' });
      return;
    }
    const result = await radioBrowserService.registerClick(parsed.data);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

apiRouter.get('/stream/proxy', async (req, res) => {
  const url = typeof req.query.url === 'string' ? req.query.url : '';
  if (!url) {
    res.status(400).json({ error: 'Missing url query parameter' });
    return;
  }
  try {
    await radioStreamService.proxyStream(url, req, res);
  } catch (err) {
    if (!res.headersSent) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Invalid stream URL',
      });
    }
  }
});

apiRouter.post('/report', (req, res) => {
  const parsed = reportSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({
      error: 'Please enter at least 6 characters describing the issue.',
    });
    return;
  }

  const entry: StoredReport = {
    id: `ww-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    category: parsed.data.category,
    message: parsed.data.message,
    pagePath: parsed.data.pagePath,
    stationName: parsed.data.stationName,
    stationUuid: parsed.data.stationUuid,
    createdAt: new Date().toISOString(),
  };

  recentReports.unshift(entry);
  if (recentReports.length > MAX_REPORTS) {
    recentReports.length = MAX_REPORTS;
  }

  res.status(201).json({
    ok: true,
    reportId: entry.id,
    createdAt: entry.createdAt,
  });
});

apiRouter.get('/reports/summary', (_req, res) => {
  const byCategory: Record<string, number> = {
    stream: 0,
    station_info: 0,
    bug: 0,
    suggestion: 0,
  };
  for (const r of recentReports) {
    byCategory[r.category] = (byCategory[r.category] ?? 0) + 1;
  }
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    total: recentReports.length,
    maxRetained: MAX_REPORTS,
    byCategory,
    latestAt: recentReports[0]?.createdAt ?? null,
  });
});
