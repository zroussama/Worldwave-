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
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="border-b border-[#E8EDF3] pb-5 sm:pb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#171B26] sm:text-3xl">Favorites</h1>
        <p className="mt-1 text-xs text-[#8490A0] sm:text-sm">
          Your saved radio stations, persisted locally in this browser.
        </p>
      </div>

      {favorites.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center">
          <Heart className="mx-auto h-8 w-8 text-[#8490A0]/45" />
          <h2 className="mt-3 text-base font-semibold text-[#171B26]">No favorite stations yet</h2>
          <p className="mt-1 text-sm text-[#8490A0]">
            Save stations while exploring Discover or the interactive Earth to keep them here.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex rounded-full bg-[#171B26] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-600"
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
