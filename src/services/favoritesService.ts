import type { Station } from '../types/radio.ts';

const STORAGE_KEY = 'rw3d_favorites_v1';

type Listener = (favorites: Station[]) => void;

class FavoritesService {
  private favorites: Station[] = [];
  private listeners = new Set<Listener>();

  constructor() {
    this.favorites = this.load();
  }

  private load(): Station[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return [];
      return (parsed as Station[]).filter((s) => {
        const code = (s.countryCode || '').trim().toUpperCase();
        return code !== 'IL' && !/\bisrael\b/i.test(s.country || '');
      });
    } catch {
      return [];
    }
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.favorites));
    } catch {
      // Ignore quota errors
    }
  }

  private notify(): void {
    const snapshot = [...this.favorites];
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  getAll(): Station[] {
    return [...this.favorites];
  }

  isFavorite(stationuuid: string): boolean {
    return this.favorites.some((s) => s.stationuuid === stationuuid);
  }

  toggle(station: Station): boolean {
    const exists = this.isFavorite(station.stationuuid);
    if (exists) {
      this.favorites = this.favorites.filter((s) => s.stationuuid !== station.stationuuid);
    } else {
      this.favorites = [station, ...this.favorites];
    }
    this.save();
    this.notify();
    return !exists;
  }

  remove(stationuuid: string): void {
    this.favorites = this.favorites.filter((s) => s.stationuuid !== stationuuid);
    this.save();
    this.notify();
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener([...this.favorites]);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

export const favoritesService = new FavoritesService();
