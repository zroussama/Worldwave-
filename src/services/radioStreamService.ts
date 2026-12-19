import type { Station } from '../types/radio.ts';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';

export const radioStreamService = {
  sanitizeUrl(raw: string | null | undefined): string {
    if (!raw) return '';
    try {
      const parsed = new URL(raw.trim());
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.toString();
      }
      return '';
    } catch {
      return '';
    }
  },

  isHlsStream(station: Station, resolvedUrl: string): boolean {
    if (station.isHls) return true;
    const lower = resolvedUrl.toLowerCase();
    return lower.includes('.m3u8') || lower.includes('/hls/');
  },

  shouldPreferRelay(resolvedUrl: string): boolean {
    if (typeof window === 'undefined') return false;
    return window.location.protocol === 'https:' && resolvedUrl.startsWith('http://');
  },

  getProxyUrl(targetUrl: string): string {
    return `${API_BASE}/stream/proxy?url=${encodeURIComponent(targetUrl)}`;
  },

  resolvePlaybackUrl(station: Station, useRelay: boolean): { url: string; isHls: boolean } {
    const raw = this.sanitizeUrl(station.urlResolved) || this.sanitizeUrl(station.url);
    if (!raw) {
      return { url: '', isHls: false };
    }
    const isHls = this.isHlsStream(station, raw);
    return {
      url: useRelay ? this.getProxyUrl(raw) : raw,
      isHls,
    };
  },
};
