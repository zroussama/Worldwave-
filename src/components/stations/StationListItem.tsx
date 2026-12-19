import { Heart, Loader2, Pause, Play } from 'lucide-react';
import { StationLogo } from './StationLogo.tsx';
import { CountryFlag } from '../ui/CountryFlag.tsx';
import type { Station } from '../../types/radio.ts';

interface StationListItemProps {
  station: Station;
  isCurrent: boolean;
  isPlaying: boolean;
  isLoading: boolean;
  isFavorite: boolean;
  subtitleExtra?: string;
  onPlay: (station: Station) => void;
  onToggleFavorite: (station: Station) => void;
}

export function StationListItem({
  station,
  isCurrent,
  isPlaying,
  isLoading,
  isFavorite,
  subtitleExtra,
  onPlay,
  onToggleFavorite,
}: StationListItemProps) {
  const details: string[] = [
    station.state ? `${station.state}, ${station.country}` : station.country,
  ];
  if (station.tags.length > 0) details.push(station.tags.slice(0, 2).join(', '));
  if (station.bitrate > 0) details.push(`${station.codec} ${station.bitrate}k`);
  if (station.hasCoordinates) details.push('Pinned');
  if (subtitleExtra) details.push(subtitleExtra);

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition-all ${
        isCurrent
          ? 'border-cyan-400/45 bg-blue-950/45 shadow-[0_0_20px_rgba(34,211,238,0.09)]'
          : 'border-slate-400/12 bg-[#0b132b]/65 hover:border-blue-400/30 hover:bg-[#101a3a]/80'
      }`}
    >
      <button
        type="button"
        onClick={() => onPlay(station)}
        className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-blue-400"
      >
        <div className="relative shrink-0">
          <StationLogo src={station.favicon} name={station.name} size="sm" />
          <span
            className={`absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border border-[#050814] shadow-sm ${
              isCurrent && isPlaying
                ? 'bg-cyan-400 text-slate-950'
                : 'bg-slate-100 text-slate-950'
            }`}
          >
            {isCurrent && isLoading ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : isCurrent && isPlaying ? (
              <Pause className="h-2.5 w-2.5 fill-current" />
            ) : (
              <Play className="ml-0.5 h-2.5 w-2.5 fill-current" />
            )}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <h4 className="truncate text-sm font-semibold text-white">{station.name}</h4>
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-400 tabular-nums">
            <CountryFlag code={station.countryCode} label={station.country} size="xs" />
            <span className="truncate">{details.join(' · ')}</span>
          </p>
        </div>
      </button>

      <button
        type="button"
        onClick={() => onToggleFavorite(station)}
        aria-label={isFavorite ? 'Remove favorite' : 'Add favorite'}
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-blue-400 ${
          isFavorite
            ? 'bg-blue-500/20 text-cyan-300'
            : 'text-slate-400 hover:bg-slate-800/80 hover:text-white'
        }`}
      >
        <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
      </button>
    </div>
  );
}
