import { Heart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useFavorites } from '../hooks/useFavorites.ts';
import { useAudioPlayer } from '../hooks/useAudioPlayer.ts';
import { audioPlayerService } from '../services/audioPlayerService.ts';
import { StationCard } from '../components/stations/StationCard.tsx';
import type { Station } from '../types/radio.ts';

export function FavoritesPage() {
  const { favorites, isFavorite, toggleFavorite } = useFavorites();
  const player = useAudioPlayer();

  const handlePlay = (station: Station) => {
    if (player.currentStation?.stationuuid === station.stationuuid) {
      void audioPlayerService.togglePlayPause();
      return;
    }
    void audioPlayerService.playStation(station, favorites);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-400/12 pb-6">
        <h1 className="text-3xl font-bold tracking-tight text-white">Favorites</h1>
        <p className="mt-1 text-sm text-slate-400">
          Your saved radio stations, persisted locally in this browser.
        </p>
      </div>

      {favorites.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center">
          <Heart className="mx-auto h-8 w-8 text-slate-600" />
          <h2 className="mt-3 text-base font-semibold text-white">No favorite stations yet</h2>
          <p className="mt-1 text-sm text-slate-400">
            Save stations while exploring Discover or the interactive Earth to keep them here.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:brightness-110"
          >
            Discover stations
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {favorites.map((station) => (
            <StationCard
              key={station.stationuuid}
              station={station}
              isCurrent={player.currentStation?.stationuuid === station.stationuuid}
              isPlaying={player.status === 'playing'}
              isLoading={player.status === 'loading'}
              isFavorite={isFavorite(station.stationuuid)}
              onPlay={handlePlay}
              onToggleFavorite={toggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
}
