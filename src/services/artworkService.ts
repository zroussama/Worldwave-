export type ArtworkStatus = 'loaded' | 'failed';

const MAX_CACHE_SIZE = 1200;
const artworkCache = new Map<string, ArtworkStatus>();

function setCacheEntry(url: string, status: ArtworkStatus): void {
  if (artworkCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = artworkCache.keys().next().value;
    if (oldestKey !== undefined) {
      artworkCache.delete(oldestKey);
    }
  }
  artworkCache.set(url, status);
}

/**
 * Validates and normalizes candidate image URLs from Radio-Browser metadata.
 * Rejects empty strings, relative paths, non-HTTP(S) protocols, and known blank/placeholder icons.
 */
export function sanitizeArtworkUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    // Reject obvious placeholder/blank favicons
    const lowerPath = parsed.pathname.toLowerCase();
    if (lowerPath.endsWith('/blank.png') || lowerPath.endsWith('/default.png')) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function getArtworkStatus(url: string): ArtworkStatus | undefined {
  return artworkCache.get(url);
}

export function markArtworkLoaded(url: string): void {
  setCacheEntry(url, 'loaded');
}

export function markArtworkFailed(url: string): void {
  setCacheEntry(url, 'failed');
}

/**
 * Subtle gradient palettes for generated WorldWave fallback artwork.
 * Soft white glassmorphism with restrained blue, cyan, and violet accents.
 */
const ACCENT_GRADIENTS = [
  'from-white via-blue-50/90 to-violet-100/75',
  'from-white via-sky-50/90 to-blue-100/70',
  'from-white via-violet-50/85 to-indigo-100/70',
  'from-white via-cyan-50/80 to-blue-100/70',
] as const;

export function pickFallbackGradient(seedText: string): string {
  let hash = 0;
  for (let i = 0; i < seedText.length; i++) {
    hash = (hash * 31 + seedText.charCodeAt(i)) | 0;
  }
  return ACCENT_GRADIENTS[Math.abs(hash) % ACCENT_GRADIENTS.length];
}
