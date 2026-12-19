import { useEffect } from 'react';
import {
  AlertCircle,
  Heart,
  Loader2,
  Pause,
  Play,
  RotateCw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAudioPlayer } from '../../hooks/useAudioPlayer.ts';
import { useFavorites } from '../../hooks/useFavorites.ts';
import { audioPlayerService } from '../../services/audioPlayerService.ts';
import { StationLogo } from '../stations/StationLogo.tsx';
import { countryCodeToFlag } from '../../data/countryIsoMap.ts';

export function PersistentPlayer() {
  const player = useAudioPlayer();
  const { isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!player.currentStation) return;

      if (e.code === 'Space') {
        e.preventDefault();
        void audioPlayerService.togglePlayPause();
      } else if (e.key.toLowerCase() === 'm') {
        audioPlayerService.toggleMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [player.currentStation]);

  if (!player.currentStation) {
    return (
      <footer className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <span>Select any station to begin live streaming.</span>
          <span className="hidden text-slate-400 sm:inline">One planet. Thousands of voices.</span>
        </div>
      </footer>
    );
  }

  const station = player.currentStation;
  const fav = isFavorite(station.stationuuid);
  const hasQueueNav = player.queue.length > 1;

  const statusLabel =
    player.status === 'playing'
      ? 'Playing live'
      : player.status === 'loading'
      ? 'Connecting'
      : player.status === 'paused'
      ? 'Paused'
      : player.status === 'error'
      ? 'Unavailable'
      : '';

  const subtitleParts: string[] = [
    `${countryCodeToFlag(station.countryCode)} ${station.country}`.trim(),
  ];
  if (station.tags.length > 0) subtitleParts.push(station.tags[0]);
  if (statusLabel) subtitleParts.push(statusLabel);
  if (player.usingRelay) subtitleParts.push('Relay');

  return (
    <footer
      aria-label="Audio player"
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 bg-white shadow-[0_-8px_30px_rgba(15,23,42,0.06)]"
    >
      <div className="mx-auto flex min-h-[72px] max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
        {/* Station Info */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <StationLogo src={station.favicon} name={station.name} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">{station.name}</p>
            <p className="truncate text-xs text-slate-500">{subtitleParts.join(' · ')}</p>
            {player.status === 'error' && player.errorMessage && (
              <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] font-medium text-rose-600">
                <AlertCircle className="h-3 w-3 shrink-0" />
                <span className="truncate">{player.errorMessage}</span>
              </p>
            )}
          </div>
        </div>

        {/* Transport Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            disabled={!hasQueueNav}
            onClick={() => void audioPlayerService.previous()}
            aria-label="Previous station"
            className="hidden h-9 w-9 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30 sm:flex"
          >
            <SkipBack className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => void audioPlayerService.togglePlayPause()}
            aria-label={player.status === 'playing' ? 'Pause playback' : 'Play station'}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-600 text-white transition-transform hover:scale-105 hover:bg-blue-700 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            {player.status === 'loading' ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : player.status === 'playing' ? (
              <Pause className="h-5 w-5 fill-current" />
            ) : (
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            )}
          </button>

          <button
            type="button"
            disabled={!hasQueueNav}
            onClick={() => void audioPlayerService.next()}
            aria-label="Next station"
            className="hidden h-9 w-9 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-30 sm:flex"
          >
            <SkipForward className="h-4 w-4" />
          </button>

          {player.status === 'error' && (
            <button
              type="button"
              onClick={() => void audioPlayerService.retry()}
              aria-label="Retry stream"
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCw className="h-3.5 w-3.5" />
              Retry
            </button>
          )}
        </div>

        {/* Favorite & Volume */}
        <div className="flex shrink-0 items-center justify-end gap-2 sm:flex-1 sm:gap-3">
          <button
            type="button"
            onClick={() => toggleFavorite(station)}
            aria-label={fav ? 'Remove from favorites' : 'Save to favorites'}
            className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
              fav
                ? 'bg-blue-50 text-blue-600'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
            }`}
          >
            <Heart className={`h-4 w-4 ${fav ? 'fill-current' : ''}`} />
          </button>

          <div className="hidden items-center gap-2 sm:flex">
            <button
              type="button"
              onClick={() => audioPlayerService.toggleMute()}
              aria-label={player.muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              {player.muted || player.volume === 0 ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={player.muted ? 0 : player.volume}
              onChange={(e) => audioPlayerService.setVolume(Number(e.target.value))}
              aria-label="Volume"
              className="rw-slider w-24"
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
