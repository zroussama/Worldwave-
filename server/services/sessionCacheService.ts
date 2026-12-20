import crypto from 'node:crypto';
import type { Request } from 'express';

export interface ConnectionSessionData {
  lastCountryCode: string | null;
  recentCountries: string[];
  recentQueries: string[];
  updatedAt: string;
  hits: number;
}

interface SessionEntry {
  data: ConnectionSessionData;
  expiresAt: number;
}

const SESSION_TTL_MS = 30 * 60_000;
const MAX_SESSIONS = 500;
const MAX_RECENT_ITEMS = 8;

// Ephemeral per-process salt so raw IP addresses are never stored, logged, or reconstructible
const HASH_SALT = crypto.randomBytes(24).toString('hex');

class SessionCacheService {
  private readonly store = new Map<string, SessionEntry>();

  private hashConnection(req: Request): string {
    const forwarded = req.headers['x-forwarded-for'];
    const rawIp =
      typeof forwarded === 'string'
        ? forwarded.split(',')[0].trim()
        : req.ip || req.socket.remoteAddress || 'unknown';
    return crypto
      .createHash('sha256')
      .update(`${HASH_SALT}:${rawIp}`)
      .digest('hex')
      .slice(0, 24);
  }

  private getOrCreate(key: string): { entry: SessionEntry; cacheHit: boolean } {
    const now = Date.now();
    const existing = this.store.get(key);
    if (existing && existing.expiresAt > now) {
      // Refresh LRU ordering and TTL
      this.store.delete(key);
      existing.expiresAt = now + SESSION_TTL_MS;
      existing.data.hits += 1;
      this.store.set(key, existing);
      return { entry: existing, cacheHit: true };
    }

    if (existing) {
      this.store.delete(key);
    }

    if (this.store.size >= MAX_SESSIONS) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    const fresh: SessionEntry = {
      data: {
        lastCountryCode: null,
        recentCountries: [],
        recentQueries: [],
        updatedAt: new Date(now).toISOString(),
        hits: 1,
      },
      expiresAt: now + SESSION_TTL_MS,
    };
    this.store.set(key, fresh);
    return { entry: fresh, cacheHit: false };
  }

  get(req: Request): { session: ConnectionSessionData; cacheStatus: 'warm' | 'cold' } {
    const key = this.hashConnection(req);
    const { entry, cacheHit } = this.getOrCreate(key);
    return {
      session: {
        lastCountryCode: entry.data.lastCountryCode,
        recentCountries: [...entry.data.recentCountries],
        recentQueries: [...entry.data.recentQueries],
        updatedAt: entry.data.updatedAt,
        hits: entry.data.hits,
      },
      cacheStatus: cacheHit ? 'warm' : 'cold',
    };
  }

  recordCountry(req: Request, countryCode: string): ConnectionSessionData {
    const upper = countryCode.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(upper) || upper === 'IL') {
      return this.get(req).session;
    }
    const key = this.hashConnection(req);
    const { entry } = this.getOrCreate(key);
    entry.data.lastCountryCode = upper;
    entry.data.recentCountries = [
      upper,
      ...entry.data.recentCountries.filter((c) => c !== upper),
    ].slice(0, MAX_RECENT_ITEMS);
    entry.data.updatedAt = new Date().toISOString();
    return { ...entry.data };
  }

  recordQuery(req: Request, query: string): ConnectionSessionData {
    const cleaned = query.trim().slice(0, 80);
    if (!cleaned || /\bisrael\b/i.test(cleaned)) {
      return this.get(req).session;
    }
    const key = this.hashConnection(req);
    const { entry } = this.getOrCreate(key);
    entry.data.recentQueries = [
      cleaned,
      ...entry.data.recentQueries.filter((q) => q.toLowerCase() !== cleaned.toLowerCase()),
    ].slice(0, MAX_RECENT_ITEMS);
    entry.data.updatedAt = new Date().toISOString();
    return { ...entry.data };
  }

  stats(): { activeSessions: number; maxSessions: number; ttlMs: number } {
    const now = Date.now();
    for (const [k, v] of this.store.entries()) {
      if (v.expiresAt <= now) {
        this.store.delete(k);
      }
    }
    return {
      activeSessions: this.store.size,
      maxSessions: MAX_SESSIONS,
      ttlMs: SESSION_TTL_MS,
    };
  }
}

export const sessionCacheService = new SessionCacheService();
