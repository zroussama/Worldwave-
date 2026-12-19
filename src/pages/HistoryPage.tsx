import { History, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useHistory } from '../hooks/useHistory.ts';
import { useAudioPlayer } from '../hooks/useAudioPlayer.ts';
import { useFavorites } from '../hooks/useFavorites.ts';
import { audioPlayerService } from '../services/audioPlayerService.ts';
import { StationListItem } from '../components/stations/StationListItem.tsx';
import type { Station } from '../types/radio.ts';

export function HistoryPage() {
  const { entries, clearHistory } = useHistory();
  const player = useAudioPlayer();
  const { isFavorite, toggleFavorite } = useFavorites();

  const handlePlay = (station: Station) => {
    if (player.currentStation?.stationuuid === station.stationuuid) {
      void audioPlayerService.togglePlayPause();
      return;
    }
    void audioPlayerService.playStation(
      station,
      entries.map((e) => e.station),
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-end justify-between gap-4 border-b border-slate-100 pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">History</h1>
          <p className="mt-1 text-sm text-slate-500">
            Stations recorded only after actual audio playback begins.
          </p>
        </div>

        {entries.length > 0 && (
          <button
            type="button"
            onClick={clearHistory}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear history
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="rounded-3xl border border-slate-200/80 bg-slate-50 p-12 text-center">
          <History className="mx-auto h-8 w-8 text-slate-300" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">No listening history yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Start playing a live broadcast from Discover or the 3D Earth.
          </p>
          <Link
            to="/explore"
            className="mt-5 inline-flex rounded-full bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Explore 3D Earth
          </Link>
        </div>
      ) : (
        <div className="space-y-2.5">
          {entries.map(({ station, playedAt }) => (
            <StationListItem
              key={`${station.stationuuid}-${playedAt}`}
              station={station}
              isCurrent={player.currentStation?.stationuuid === station.stationuuid}
              isPlaying={player.status === 'playing'}
              isLoading={player.status === 'loading'}
              isFavorite={isFavorite(station.stationuuid)}
              subtitleExtra={new Date(playedAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
              onPlay={handlePlay}
              onToggleFavorite={toggleFavorite}
            />
          ))}
        </div>
      )}
    </div>
  );
}
