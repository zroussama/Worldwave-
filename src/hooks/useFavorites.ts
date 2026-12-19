import { useEffect, useState } from 'react';
import { favoritesService } from '../services/favoritesService.ts';
import type { Station } from '../types/radio.ts';

export function useFavorites() {
  const [favorites, setFavorites] = useState<Station[]>(() => favoritesService.getAll());

  useEffect(() => {
    return favoritesService.subscribe(setFavorites);
  }, []);

  return {
    favorites,
    isFavorite: (uuid: string) => favorites.some((s) => s.stationuuid === uuid),
    toggleFavorite: (station: Station) => favoritesService.toggle(station),
    removeFavorite: (uuid: string) => favoritesService.remove(uuid),
  };
}
