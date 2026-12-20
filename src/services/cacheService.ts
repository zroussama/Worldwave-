interface CacheItem<T> {
  data: T;
  expiresAt: number;
}

const STORAGE_PREFIX = 'ww_cache_v1_';
const MAX_PERSISTENT_ENTRIES = 28;

class ClientCacheService {
  private readonly cache = new Map<string, CacheItem<unknown>>();
  private readonly inflight = new Map<string, Promise<unknown>>();
  private readonly maxEntries = 200;

  get<T>(key: string): T | null {
    const item = this.cache.get(key);
    if (!item) return null;
    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    return item.data as T;
  }

  set<T>(key: string, data: T, ttlMs: number): void {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxEntries) {
      const oldest = this.cache.keys().next().value;
      if (oldest !== undefined) {
        this.cache.delete(oldest);
      }
    }
    this.cache.set(key, { data, expiresAt: Date.now() + ttlMs });
  }

  getPersistent<T>(key: string): T | null {
    const memoryHit = this.get<T>(key);
    if (memoryHit !== null) return memoryHit;

    try {
      const raw = localStorage.getItem(`${STORAGE_PREFIX}${key}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as CacheItem<T>;
      if (!parsed || typeof parsed.expiresAt !== 'number' || Date.now() > parsed.expiresAt) {
        localStorage.removeItem(`${STORAGE_PREFIX}${key}`);
        return null;
      }
      this.set(key, parsed.data, parsed.expiresAt - Date.now());
      return parsed.data;
    } catch {
      return null;
    }
  }

  setPersistent<T>(key: string, data: T, ttlMs: number): void {
    this.set(key, data, ttlMs);
    try {
      const payload = JSON.stringify({ data, expiresAt: Date.now() + ttlMs });
      // Skip oversized payloads (> 900KB) so localStorage quota remains healthy
      if (payload.length > 900_000) return;

      const fullKey = `${STORAGE_PREFIX}${key}`;
      localStorage.setItem(fullKey, payload);
      this.prunePersistent();
    } catch {
      // Ignore quota / privacy mode storage errors
    }
  }

  private prunePersistent(): void {
    try {
      const keys: { key: string; expiresAt: number }[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith(STORAGE_PREFIX)) continue;
        try {
          const raw = localStorage.getItem(k);
          if (!raw) continue;
          const parsed = JSON.parse(raw) as { expiresAt?: number };
          const exp = typeof parsed.expiresAt === 'number' ? parsed.expiresAt : 0;
          if (Date.now() > exp) {
            localStorage.removeItem(k);
          } else {
            keys.push({ key: k, expiresAt: exp });
          }
        } catch {
          localStorage.removeItem(k);
        }
      }
      if (keys.length > MAX_PERSISTENT_ENTRIES) {
        keys.sort((a, b) => a.expiresAt - b.expiresAt);
        const removeCount = keys.length - MAX_PERSISTENT_ENTRIES;
        for (let i = 0; i < removeCount; i++) {
          localStorage.removeItem(keys[i].key);
        }
      }
    } catch {
      // Ignore storage inspection errors
    }
  }

  async dedupe<T>(key: string, ttlMs: number, fetcher: () => Promise<T>): Promise<T> {
    const cached = this.get<T>(key);
    if (cached !== null) return cached;

    const existing = this.inflight.get(key);
    if (existing) return existing as Promise<T>;

    const promise = fetcher()
      .then((res) => {
        this.set(key, res, ttlMs);
        this.inflight.delete(key);
        return res;
      })
      .catch((err) => {
        this.inflight.delete(key);
        throw err;
      });

    this.inflight.set(key, promise);
    return promise;
  }

  async dedupePersistent<T>(key: string, ttlMs: number, fetcher: () => Promise<T>): Promise<T> {
    const cached = this.getPersistent<T>(key);
    if (cached !== null) return cached;

    const existing = this.inflight.get(key);
    if (existing) return existing as Promise<T>;

    const promise = fetcher()
      .then((res) => {
        this.setPersistent(key, res, ttlMs);
        this.inflight.delete(key);
        return res;
      })
      .catch((err) => {
        this.inflight.delete(key);
        throw err;
      });

    this.inflight.set(key, promise);
    return promise;
  }
}

export const cacheService = new ClientCacheService();
