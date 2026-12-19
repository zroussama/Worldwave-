import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Search } from 'lucide-react';
import { radioBrowserService } from '../services/radioBrowserService.ts';
import { audioPlayerService } from '../services/audioPlayerService.ts';
import { useAudioPlayer } from '../hooks/useAudioPlayer.ts';
import { useFavorites } from '../hooks/useFavorites.ts';
import { useDebounce } from '../hooks/useDebounce.ts';
import { StationCard } from '../components/stations/StationCard.tsx';
import { countryCodeToFlag } from '../data/countryIsoMap.ts';
import type { CountrySummary, Station } from '../types/radio.ts';

export function CountryDetailPage() {
  const { code = '' } = useParams();
  const isoCode = code.toUpperCase();

  const [countryInfo, setCountryInfo] = useState<CountrySummary | null>(null);
  const [stations, setStations] = useState<Station[]>([]);
  const [nameFilter, setNameFilter] = useState('');
  const debouncedFilter = useDebounce(nameFilter, 300);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const player = useAudioPlayer();
  const { isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    radioBrowserService
      .getCountries()
      .then((list) => {
        const match = list.find((c) => c.iso3166_1 === isoCode) ?? null;
        setCountryInfo(match);
      })
      .catch(() => {
        // Fallback header displays ISO code
      });
  }, [isoCode]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    radioBrowserService
      .searchStations({
        countrycode: isoCode,
        name: debouncedFilter.trim() || undefined,
        offset: 0,
        limit: 24,
        order: 'clickcount',
        reverse: true,
      })
      .then((res) => {
        if (cancelled) return;
        setStations(res.stations);
        setOffset(res.stations.length);
        setHasMore(res.hasMore);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load stations.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isoCode, debouncedFilter]);

  const loadMore = async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    try {
      const res = await radioBrowserService.searchStations({
        countrycode: isoCode,
        name: debouncedFilter.trim() || undefined,
        offset,
        limit: 24,
        order: 'clickcount',
        reverse: true,
      });
      setStations((prev) => [...prev, ...res.stations]);
      setOffset((prev) => prev + res.stations.length);
      setHasMore(res.hasMore);
    } finally {
      setLoading(false);
    }
  };

  const handlePlay = (station: Station) => {
    if (player.currentStation?.stationuuid === station.stationuuid) {
      void audioPlayerService.togglePlayPause();
      return;
    }
    void audioPlayerService.playStation(station, stations);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/countries"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        All countries
      </Link>

      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="text-4xl leading-none">{countryCodeToFlag(isoCode)}</span>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              {countryInfo?.name ?? isoCode}
            </h1>
            <p className="text-sm text-slate-500 tabular-nums">
              {countryInfo
                ? `${countryInfo.stationCount.toLocaleString()} directory stations`
                : 'Country broadcast directory'}
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={nameFilter}
            onChange={(e) => setNameFilter(e.target.value)}
            placeholder="Filter stations in this country"
            aria-label="Filter stations in this country"
            className="w-full rounded-full border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading && stations.length === 0 ? (
        <div className="flex h-48 items-center justify-center text-sm text-slate-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-blue-600" />
          Loading stations…
        </div>
      ) : stations.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-600">
          No stations matched your query in {countryInfo?.name ?? isoCode}.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stations.map((station) => (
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

      {hasMore && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadMore()}
            className="rounded-full border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            {loading ? 'Loading…' : 'Load more stations'}
          </button>
        </div>
      )}
    </div>
  );
}
