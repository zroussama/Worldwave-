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
      className={`flex items-center justify-between gap-3 rounded-2xl border p-3 transition-all duration-200 ${
        isCurrent
          ? 'border-blue-500/35 bg-blue-50/45 shadow-[0_8px_24px_rgba(37,99,235,0.08)]'
          : 'border-[#E8EDF3] bg-white/82 hover:border-blue-500/22 hover:bg-white hover:shadow-[0_10px_28px_rgba(23,27,38,0.06)]'
      }`}
    >
      <button
        type="button"
        onClick={() => onPlay(station)}
        className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-blue-600"
      >
        <div className="relative shrink-0">
          <StationLogo
            src={station.favicon}
            name={station.name}
            countryCode={station.countryCode}
            country={station.country}
            size="sm"
          />
          <span
            className={`absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border border-white shadow-sm ${
              isCurrent && isPlaying
                ? 'bg-blue-600 text-white'
                : 'bg-[#171B26] text-white'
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
          <h4 className="truncate text-sm font-semibold text-[#171B26]">{station.name}</h4>
          <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-[#8490A0] tabular-nums">
            <CountryFlag code={station.countryCode} label={station.country} size="xs" />
            <span className="truncate">{details.join(' · ')}</span>
          </p>
        </div>
      </button>

      <button
        type="button"
        onClick={() => onToggleFavorite(station)}
        aria-label={isFavorite ? 'Remove favorite' : 'Add favorite'}
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
          isFavorite
            ? 'bg-blue-50 text-blue-600'
            : 'text-[#8490A0] hover:bg-[#F1F5F9] hover:text-[#171B26]'
        }`}
      >
        <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
      </button>
    </div>
  );
}
