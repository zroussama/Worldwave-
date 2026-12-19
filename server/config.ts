export const serverConfig = {
  port: Number(process.env.PORT ?? 3000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  userAgent:
    process.env.RADIO_BROWSER_USER_AGENT ?? 'RadioWorld3D/1.0.0 (+https://radioworld3d.app)',
  requestTimeoutMs: Math.min(Math.max(Number(process.env.UPSTREAM_TIMEOUT_MS ?? 9000), 2000), 25000),
  streamTimeoutMs: Math.min(Math.max(Number(process.env.STREAM_TIMEOUT_MS ?? 15000), 4000), 30000),
  maxRedirectHops: 5,
  cacheTtl: {
    serversMs: 15 * 60 * 1000,
    countriesMs: 30 * 60 * 1000,
    languagesMs: 30 * 60 * 1000,
    tagsMs: 20 * 60 * 1000,
    trendingMs: 5 * 60 * 1000,
    geoMarkersMs: 10 * 60 * 1000,
    searchMs: 2 * 60 * 1000,
    stationMs: 5 * 60 * 1000,
  },
} as const;
