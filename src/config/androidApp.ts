export interface AndroidAppConfig {
  appName: string;
  packageId: string;
  versionName: string;
  versionCode: number;
  minAndroidVersion: string;
  /**
   * Direct HTTPS download URL for the signed production APK.
   * Set VITE_ANDROID_APK_URL in your deployment environment once the signed APK
   * is hosted on HTTPS. Never hardcode a fake or nonexistent URL.
   */
  apkDownloadUrl: string | null;
  /**
   * Optional SHA-256 checksum displayed for user verification when provided.
   */
  apkSha256: string | null;
}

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

const configuredUrl = validateHttpsUrl(import.meta.env.VITE_ANDROID_APK_URL as string | undefined);
const configuredVersion = (import.meta.env.VITE_ANDROID_APK_VERSION as string | undefined)?.trim();
const configuredVersionCode = Number(import.meta.env.VITE_ANDROID_APK_VERSION_CODE);
const configuredSha256 = (import.meta.env.VITE_ANDROID_APK_SHA256 as string | undefined)?.trim();

export const ANDROID_APP_CONFIG: AndroidAppConfig = {
  appName: 'WorldWave',
  packageId: 'com.worldwave.radio',
  versionName: configuredVersion || '1.0.0',
  versionCode: Number.isFinite(configuredVersionCode) && configuredVersionCode > 0 ? Math.floor(configuredVersionCode) : 1,
  minAndroidVersion: 'Android 8.0+',
  apkDownloadUrl: configuredUrl,
  apkSha256: configuredSha256 || null,
};

export function isApkDownloadReady(): boolean {
  return ANDROID_APP_CONFIG.apkDownloadUrl !== null;
}
