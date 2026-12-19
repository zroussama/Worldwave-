import dns from 'node:dns/promises';
import net from 'node:net';
import { Readable } from 'node:stream';
import type { Request, Response } from 'express';
import { serverConfig } from '../config.ts';

function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true; // unspecified, RFC1918, loopback
    if (a === 100 && b >= 64 && b <= 127) return true; // carrier-grade NAT
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
    if (a === 192 && b === 168) return true; // RFC1918
    if (a >= 224) return true; // multicast & reserved
    return false;
  }

  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    if (normalized === '::1' || normalized === '::' || normalized === '0:0:0:0:0:0:0:1') {
      return true;
    }
    if (normalized.startsWith('::ffff:')) {
      const mapped = normalized.slice(7);
      if (net.isIPv4(mapped)) return isPrivateOrReservedIp(mapped);
      return true;
    }
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // unique local
    if (
      normalized.startsWith('fe8') ||
      normalized.startsWith('fe9') ||
      normalized.startsWith('fea') ||
      normalized.startsWith('feb')
    ) {
      return true; // link-local
    }
    if (normalized.startsWith('ff')) return true; // multicast
    return false;
  }

  return true;
}

async function validateStreamUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid stream URL');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Unsupported URL protocol');
  }

  if (parsed.username || parsed.password) {
    throw new Error('Authenticated stream URLs are not permitted');
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!hostname || hostname === 'localhost' || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
    throw new Error('Disallowed stream host');
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error('Private or loopback addresses are blocked');
    }
    return parsed;
  }

  const records = await dns.lookup(hostname, { all: true });
  if (records.length === 0) {
    throw new Error('Unable to resolve stream host');
  }

  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('Resolved private or loopback addresses are blocked');
    }
  }

  return parsed;
}

const ALLOWED_STREAM_TYPES = [
  'audio/',
  'application/ogg',
  'application/octet-stream',
  'application/vnd.apple.mpegurl',
  'application/x-mpegurl',
  'video/mp2t',
];

export class RadioStreamService {
  private async fetchWithSafeRedirects(initialUrl: URL, signal: AbortSignal): Promise<globalThis.Response> {
    let currentUrl = initialUrl;

    for (let hop = 0; hop <= serverConfig.maxRedirectHops; hop++) {
      const response = await fetch(currentUrl.toString(), {
        method: 'GET',
        signal,
        redirect: 'manual',
        headers: {
          'User-Agent': serverConfig.userAgent,
          Accept: '*/*',
        },
      });

      const isRedirect = response.status >= 300 && response.status < 400;
      if (!isRedirect) {
        return response;
      }

      const location = response.headers.get('location');
      if (!location) {
        throw new Error('Upstream redirect missing Location header');
      }

      if (hop === serverConfig.maxRedirectHops) {
        throw new Error('Too many redirects from upstream stream');
      }

      const nextUrl = new URL(location, currentUrl);
      currentUrl = await validateStreamUrl(nextUrl.toString());
    }

    throw new Error('Exceeded maximum redirect limit');
  }

  async proxyStream(rawUrl: string, req: Request, res: Response): Promise<void> {
    const safeUrl = await validateStreamUrl(rawUrl);
    const abortController = new AbortController();
    const connectTimeout = setTimeout(() => abortController.abort(), serverConfig.streamTimeoutMs);

    req.on('close', () => {
      abortController.abort();
    });

    try {
      const upstream = await this.fetchWithSafeRedirects(safeUrl, abortController.signal);
      clearTimeout(connectTimeout);

      if (!upstream.ok || !upstream.body) {
        res.status(502).json({ error: `Upstream stream returned HTTP ${upstream.status}` });
        return;
      }

      const contentType = (upstream.headers.get('content-type') || 'audio/mpeg').toLowerCase();
      const isStreamLike = ALLOWED_STREAM_TYPES.some((prefix) => contentType.includes(prefix));
      if (!isStreamLike) {
        res.status(415).json({ error: `Upstream content type (${contentType}) is not an audio stream` });
        return;
      }

      res.status(200);
      res.setHeader('Content-Type', upstream.headers.get('content-type') || 'audio/mpeg');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-Content-Type-Options', 'nosniff');

      const icyName = upstream.headers.get('icy-name');
      if (icyName) res.setHeader('icy-name', icyName);

      const nodeStream = Readable.fromWeb(upstream.body as never);
      nodeStream.on('error', () => {
        if (!res.headersSent) {
          res.status(502).end();
        } else {
          res.end();
        }
      });

      nodeStream.pipe(res);
    } catch (error) {
      clearTimeout(connectTimeout);
      if (abortController.signal.aborted && req.destroyed) {
        return;
      }
      const message = error instanceof Error ? error.message : 'Stream relay failed';
      if (!res.headersSent) {
        res.status(502).json({ error: message });
      }
    }
  }
}

export const radioStreamService = new RadioStreamService();
