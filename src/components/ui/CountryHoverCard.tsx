import { ArrowRight } from 'lucide-react';
import { getCountryRegion } from '../../data/continents.ts';
import { CountryFlag } from './CountryFlag.tsx';

export interface CountryHoverCardProps {
  code: string;
  name: string;
  stationCount?: number;
  className?: string;
}

export function CountryHoverCard({
  code,
  name,
  stationCount,
  className = '',
}: CountryHoverCardProps) {
  const { region } = getCountryRegion(code);
  const hasCount = typeof stationCount === 'number' && stationCount > 0;

  return (
    <div
      className={`w-[244px] rounded-2xl border border-white/85 bg-white/90 p-4 text-left shadow-[0_18px_48px_rgba(23,27,38,0.12),0_2px_8px_rgba(23,27,38,0.05)] ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 shrink-0 overflow-hidden rounded-[3px] shadow-sm">
          <CountryFlag code={code} label={name} size="md" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-semibold leading-tight text-[#171B26]">{name}</p>
          <p className="mt-0.5 truncate text-xs text-[#8490A0]">
            {region} · Live radio
          </p>
        </div>
      </div>

      <div className="mt-3.5 border-t border-[#E8EDF3] pt-3">
        <div className="flex items-center gap-1.5">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="ww-live-pulse absolute inline-flex h-full w-full rounded-full bg-blue-500 opacity-65" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-600" />
          </span>
          <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-blue-600">
            Live
          </span>
        </div>

        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-2xl font-bold leading-none tracking-tight text-[#171B26] tabular-nums">
            {hasCount ? stationCount.toLocaleString() : '—'}
          </span>
          <span className="text-xs text-[#8490A0]">
            Available radio stations
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-blue-600">
        <span>Explore broadcasts</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </div>
    </div>
  );
}
