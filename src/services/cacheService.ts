interface CacheItem<T> {
  data: T;
  expiresAt: number;
}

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
}

export const cacheService = new ClientCacheService();
