import type { HistoryEntry, Station } from '../types/radio.ts';

const STORAGE_KEY = 'rw3d_history_v1';
const MAX_HISTORY = 50;

type Listener = (entries: HistoryEntry[]) => void;

class HistoryService {
  private entries: HistoryEntry[] = [];
  private listeners = new Set<Listener>();

  constructor() {
    this.entries = this.load();
  }

  private load(): HistoryEntry[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return [];
      return (parsed as HistoryEntry[]).filter((e) => {
        const code = (e.station?.countryCode || '').trim().toUpperCase();
        return code !== 'IL' && !/\bisrael\b/i.test(e.station?.country || '');
      });
    } catch {
      return [];
    }
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.entries));
    } catch {
      // Ignore quota errors
    }
  }

  private notify(): void {
    const snapshot = [...this.entries];
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  getAll(): HistoryEntry[] {
    return [...this.entries];
  }

  recordPlay(station: Station): void {
    const filtered = this.entries.filter((e) => e.station.stationuuid !== station.stationuuid);
    this.entries = [{ station, playedAt: new Date().toISOString() }, ...filtered].slice(
      0,
      MAX_HISTORY,
    );
    this.save();
    this.notify();
  }

  clear(): void {
    this.entries = [];
    this.save();
    this.notify();
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener([...this.entries]);
    return () => {
      this.listeners.delete(listener);
    };
  }
}

export const historyService = new HistoryService();
