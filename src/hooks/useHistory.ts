import { useEffect, useState } from 'react';
import { historyService } from '../services/historyService.ts';
import type { HistoryEntry } from '../types/radio.ts';

export function useHistory() {
  const [entries, setEntries] = useState<HistoryEntry[]>(() => historyService.getAll());

  useEffect(() => {
    return historyService.subscribe(setEntries);
  }, []);

  return {
    entries,
    clearHistory: () => historyService.clear(),
  };
}
