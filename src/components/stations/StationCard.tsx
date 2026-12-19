import { Heart, Loader2, Pause, Play } from 'lucide-react';
import { StationLogo } from './StationLogo.tsx';
import { CountryFlag } from '../ui/CountryFlag.tsx';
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

  const locationLabel = station.state
    ? `${station.state}, ${station.country}`
    : station.country;

  return (
    <article
      className={`group flex flex-col justify-between rounded-2xl border p-4 backdrop-blur-md transition-all duration-200 ${
        isCurrent
          ? 'border-cyan-400/45 bg-blue-950/45 shadow-[0_0_28px_rgba(34,211,238,0.12)]'
          : 'border-slate-400/12 bg-[#0b132b]/70 hover:border-blue-400/35 hover:bg-[#101a3a]/80 hover:shadow-[0_12px_32px_rgba(0,0,0,0.35)]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <StationLogo src={station.favicon} name={station.name} size="md" />
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-white" title={station.name}>
              {station.name}
            </h3>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-400">
              <CountryFlag code={station.countryCode} label={station.country} size="xs" />
              <span className="truncate">{locationLabel}</span>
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
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-blue-400 ${
            isFavorite
              ? 'bg-blue-500/20 text-cyan-300'
              : 'text-slate-400 hover:bg-slate-800/80 hover:text-white'
          }`}
        >
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>

      <p className="mt-4 truncate text-xs text-slate-400 tabular-nums">
        {metaParts.length > 0 ? metaParts.join(' · ') : 'Public internet radio'}
      </p>

      <div className="mt-3.5 flex items-center justify-between border-t border-slate-400/10 pt-3">
        <span className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
          {station.isOnline && (
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
          )}
          {station.isOnline ? 'Live' : 'Unchecked'}
        </span>

        <button
          type="button"
          onClick={() => onPlay(station)}
          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 ${
            isCurrent && isPlaying
              ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.35)] hover:brightness-110'
              : 'bg-slate-100 text-slate-950 hover:bg-white'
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
