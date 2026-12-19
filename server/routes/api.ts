import { Router } from 'express';
import { z } from 'zod';
import { radioBrowserService } from '../services/radioBrowserService.ts';
import { radioStreamService } from '../services/radioStreamService.ts';
import { cacheService } from '../services/cacheService.ts';

export const apiRouter = Router();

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

apiRouter.get('/health', async (_req, res) => {
  try {
    await radioBrowserService.discoverServers();
    res.json({
      status: 'ok',
      mirrorsDiscovered: radioBrowserService.getDiscoveredServerCount(),
      cache: cacheService.stats(),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(503).json({
      status: 'degraded',
      error: err instanceof Error ? err.message : 'Discovery failed',
    });
  }
});

apiRouter.get('/countries', async (_req, res, next) => {
  try {
    const countries = await radioBrowserService.getCountries();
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
    const result = await radioBrowserService.searchStations(parsed.data);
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
