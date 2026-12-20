function validateHttpsUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

const configuredApkUrl = validateHttpsUrl(
  process.env.ANDROID_APK_URL ?? process.env.VITE_ANDROID_APK_URL,
);
const configuredVersionCode = Number(
  process.env.ANDROID_APK_VERSION_CODE ?? process.env.VITE_ANDROID_APK_VERSION_CODE,
);

export const serverConfig = {
  port: Number(process.env.PORT ?? 3000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  apiVersion: '1.0.0',
  userAgent:
    process.env.RADIO_BROWSER_USER_AGENT ?? 'WorldWave/1.0.0 (+https://worldwavefm.netlify.app)',
  requestTimeoutMs: Math.min(Math.max(Number(process.env.UPSTREAM_TIMEOUT_MS ?? 9000), 2000), 25000),
  streamTimeoutMs: Math.min(Math.max(Number(process.env.STREAM_TIMEOUT_MS ?? 15000), 4000), 30000),
  maxRedirectHops: 5,
  android: {
    appName: 'WorldWave',
    packageId: 'com.worldwave.radio',
    versionName:
      (process.env.ANDROID_APK_VERSION ?? process.env.VITE_ANDROID_APK_VERSION)?.trim() || '1.0.0',
    versionCode:
      Number.isFinite(configuredVersionCode) && configuredVersionCode > 0
        ? Math.floor(configuredVersionCode)
        : 1,
    minAndroidVersion: 'Android 8.0+',
    apkDownloadUrl: configuredApkUrl,
    apkSha256:
      (process.env.ANDROID_APK_SHA256 ?? process.env.VITE_ANDROID_APK_SHA256)?.trim() || null,
  },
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
