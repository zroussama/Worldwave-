import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Search } from 'lucide-react';
import { radioBrowserService } from '../services/radioBrowserService.ts';
import { audioPlayerService } from '../services/audioPlayerService.ts';
import { useAudioPlayer } from '../hooks/useAudioPlayer.ts';
import { useFavorites } from '../hooks/useFavorites.ts';
import { useDebounce } from '../hooks/useDebounce.ts';
import { getCountryRegion, isExcludedCountry } from '../data/continents.ts';
import { StationCard } from '../components/stations/StationCard.tsx';
import { CountryFlag } from '../components/ui/CountryFlag.tsx';
import type { CountrySummary, Station } from '../types/radio.ts';

export function CountryDetailPage() {
  const { code = '' } = useParams();
  const isoCode = code.toUpperCase();
  const excluded = isExcludedCountry(isoCode);

  const [countryInfo, setCountryInfo] = useState<CountrySummary | null>(null);
  const [stations, setStations] = useState<Station[]>([]);
  const [nameFilter, setNameFilter] = useState('');
  const debouncedFilter = useDebounce(nameFilter, 300);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(!excluded);
  const [error, setError] = useState<string | null>(null);

  const player = useAudioPlayer();
  const { isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    if (excluded) return;
    radioBrowserService
      .getCountries()
      .then((list) => {
        const match = list.find((c) => c.iso3166_1 === isoCode) ?? null;
        setCountryInfo(match);
      })
      .catch(() => {
        // Fallback header displays ISO code
      });
  }, [isoCode, excluded]);

  useEffect(() => {
    if (excluded) {
      setStations([]);
      setHasMore(false);
      setLoading(false);
      return;
    }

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
  }, [isoCode, debouncedFilter, excluded]);

  const loadMore = async () => {
    if (excluded || loading || !hasMore) return;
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

  if (excluded) {
    return (
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-16 text-center sm:px-6 lg:px-8">
        <div className="glass-panel rounded-3xl p-12">
          <h1 className="text-2xl font-bold text-[#171B26]">Directory unavailable</h1>
          <p className="mt-2 text-sm text-[#8490A0]">
            This country is not available in the WorldWave broadcast directory.
          </p>
          <Link
            to="/countries"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#171B26] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-600"
          >
            <ArrowLeft className="h-4 w-4" />
            Browse countries
          </Link>
        </div>
      </div>
    );
  }

  const { region } = getCountryRegion(isoCode);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/countries"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8490A0] transition-colors hover:text-[#171B26]"
      >
        <ArrowLeft className="h-4 w-4" />
        All countries
      </Link>

      <div className="flex flex-col justify-between gap-4 border-b border-[#E8EDF3] pb-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <CountryFlag code={isoCode} label={countryInfo?.name ?? isoCode} size="lg" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-[#171B26]">
              {countryInfo?.name ?? isoCode}
            </h1>
            <p className="mt-0.5 text-sm text-[#8490A0] tabular-nums">
              {region}
              {countryInfo ? ` · ${countryInfo.stationCount.toLocaleString()} live stations` : ' · Broadcast directory'}
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8490A0]" />
          <input
            type="search"
            value={nameFilter}
            onChange={(e) => setNameFilter(e.target.value)}
            placeholder="Filter stations in this country"
            aria-label="Filter stations in this country"
            className="glass-input w-full rounded-full py-2.5 pl-10 pr-4 text-sm placeholder:text-[#8490A0]"
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading && stations.length === 0 ? (
        <div className="flex h-48 items-center justify-center text-sm text-[#8490A0]">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-blue-600" />
          Loading stations…
        </div>
      ) : stations.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center text-sm text-[#8490A0]">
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
            className="rounded-full border border-[#E8EDF3] bg-white px-6 py-2.5 text-sm font-semibold text-[#171B26] shadow-sm transition-all hover:border-blue-500/35 hover:shadow-md"
          >
            {loading ? 'Loading…' : 'Load more stations'}
          </button>
        </div>
      )}
    </div>
  );
}
