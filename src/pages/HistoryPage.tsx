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
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-col items-start justify-between gap-3 border-b border-[#E8EDF3] pb-5 sm:flex-row sm:items-end sm:gap-4 sm:pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#171B26] sm:text-3xl">History</h1>
          <p className="mt-1 text-xs text-[#8490A0] sm:text-sm">
            Stations recorded only after actual audio playback begins.
          </p>
        </div>

        {entries.length > 0 && (
          <button
            type="button"
            onClick={clearHistory}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E8EDF3] bg-white px-4 py-2 text-xs font-semibold text-[#171B26] shadow-sm transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear history
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="glass-panel rounded-3xl p-8 text-center sm:p-12">
          <History className="mx-auto h-8 w-8 text-[#8490A0]/45" />
          <h2 className="mt-3 text-base font-semibold text-[#171B26]">No listening history yet</h2>
          <p className="mt-1 text-sm text-[#8490A0]">
            Start playing a live broadcast from Discover or the interactive globe.
          </p>
          <Link
            to="/explore"
            className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#171B26] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-600"
          >
            Explore Radio Globe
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
