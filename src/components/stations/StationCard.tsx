import { Heart, Loader2, Pause, Play } from 'lucide-react';
import { StationLogo } from './StationLogo.tsx';
import { countryCodeToFlag } from '../../data/countryIsoMap.ts';
import type { Station } from '../../types/radio.ts';

interface StationCardProps {
  station: Station;
  isCurrent: boolean;
  isPlaying: boolean;
  isLoading: boolean;
  isFavorite: boolean;
  onPlay: (station: Station) => void;
  onToggleFavorite: (station: Station) => void;
}

export function StationCard({
  station,
  isCurrent,
  isPlaying,
  isLoading,
  isFavorite,
  onPlay,
  onToggleFavorite,
}: StationCardProps) {
  const metaParts: string[] = [];
  if (station.tags.length > 0) metaParts.push(station.tags.slice(0, 2).join(', '));
  if (station.bitrate > 0) {
    metaParts.push(`${station.codec} ${station.bitrate}k`);
  } else if (station.codec && station.codec !== 'UNKNOWN') {
    metaParts.push(station.codec);
  }
  if (station.hasCoordinates) metaParts.push('Pinned');

  return (
    <article
      className={`group flex flex-col justify-between rounded-2xl border p-4 transition-colors duration-150 ${
        isCurrent
          ? 'border-blue-500/50 bg-blue-50/30'
          : 'border-slate-200/90 bg-white hover:border-slate-300'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <StationLogo src={station.favicon} name={station.name} size="md" />
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-slate-900" title={station.name}>
              {station.name}
            </h3>
            <p className="mt-0.5 truncate text-xs text-slate-500">
              {countryCodeToFlag(station.countryCode)}{' '}
              <span>{station.country}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleFavorite(station)}
          aria-label={
            isFavorite
              ? `Remove ${station.name} from favorites`
              : `Save ${station.name} to favorites`
          }
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
            isFavorite
              ? 'bg-blue-50 text-blue-600'
              : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
          }`}
        >
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Clean unboxed typographic metadata */}
      <p className="mt-4 truncate text-xs text-slate-500 tabular-nums">
        {metaParts.length > 0 ? metaParts.join(' · ') : 'Public internet radio'}
      </p>

      <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="text-xs font-medium text-slate-500">
          {station.isOnline ? 'Directory check OK' : 'Unchecked stream'}
        </span>

        <button
          type="button"
          onClick={() => onPlay(station)}
          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
            isCurrent && isPlaying
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'bg-slate-900 text-white hover:bg-blue-600'
          }`}
        >
          {isCurrent && isLoading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Connecting
            </>
          ) : isCurrent && isPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5 fill-current" />
              Playing
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" />
              Listen
            </>
          )}
        </button>
      </div>
    </article>
  );
}
