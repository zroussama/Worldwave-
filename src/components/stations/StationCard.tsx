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
      className={`group flex flex-col justify-between rounded-[20px] border p-4 backdrop-blur-xl transition-all duration-200 ${
        isCurrent
          ? 'border-blue-500/35 bg-white/95 shadow-[0_14px_38px_rgba(37,99,235,0.12),0_2px_6px_rgba(23,27,38,0.04)]'
          : 'border-[#E8EDF3] bg-white/82 shadow-[0_6px_24px_rgba(23,27,38,0.04)] hover:-translate-y-0.5 hover:border-blue-500/22 hover:bg-white/96 hover:shadow-[0_16px_40px_rgba(23,27,38,0.08)]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3.5">
          <StationLogo
            src={station.favicon}
            name={station.name}
            countryCode={station.countryCode}
            country={station.country}
            size="md"
          />
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-[#171B26]" title={station.name}>
              {station.name}
            </h3>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-[#8490A0]">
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
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
            isFavorite
              ? 'bg-blue-50 text-blue-600'
              : 'text-[#8490A0] hover:bg-[#F1F5F9] hover:text-[#171B26]'
          }`}
        >
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>

      <p className="mt-4 truncate text-xs text-[#8490A0] tabular-nums">
        {metaParts.length > 0 ? metaParts.join(' · ') : 'Public internet radio'}
      </p>

      <div className="mt-3.5 flex items-center justify-between border-t border-[#E8EDF3]/85 pt-3">
        <span className="flex items-center gap-1.5 text-xs font-medium text-[#8490A0]">
          {station.isOnline && (
            <span className="h-1.5 w-1.5 rounded-full bg-blue-600 shadow-[0_0_8px_rgba(37,99,235,0.45)]" />
          )}
          {station.isOnline ? 'Live' : 'Unchecked'}
        </span>

        <button
          type="button"
          onClick={() => onPlay(station)}
          className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition-all active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
            isCurrent && isPlaying
              ? 'bg-blue-600 text-white shadow-[0_6px_18px_rgba(37,99,235,0.3)] hover:bg-blue-700'
              : 'bg-[#171B26] text-white hover:bg-blue-600'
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
