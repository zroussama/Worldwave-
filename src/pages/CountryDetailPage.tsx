import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Globe2, Loader2, Search } from 'lucide-react';
import { radioBrowserService } from '../services/radioBrowserService.ts';
import { audioPlayerService } from '../services/audioPlayerService.ts';
import { useAudioPlayer } from '../hooks/useAudioPlayer.ts';
import { useFavorites } from '../hooks/useFavorites.ts';
import { useDebounce } from '../hooks/useDebounce.ts';
import { getCountryRegion, isExcludedCountry } from '../data/continents.ts';
import { FEATURED_COUNTRIES, resolveCountryParam } from '../data/seoCatalog.ts';
import { StationCard } from '../components/stations/StationCard.tsx';
import { CountryFlag } from '../components/ui/CountryFlag.tsx';
import type { CountrySummary, Station } from '../types/radio.ts';

export function CountryDetailPage() {
  const { code = '' } = useParams();
  const { isoCode, featured } = useMemo(() => resolveCountryParam(code), [code]);
  const excluded = isExcludedCountry(isoCode, featured?.name);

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
        // Fallback header displays featured/ISO name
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

  // Derive real languages & genres strictly from fetched Radio-Browser stations
  const discoveredLanguages = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of stations) {
      if (!s.language) continue;
      for (const raw of s.language.split(',')) {
        const clean = raw.trim();
        if (clean) counts.set(clean, (counts.get(clean) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name]) => name);
  }, [stations]);

  const discoveredTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of stations) {
      for (const t of s.tags.slice(0, 4)) {
        const clean = t.trim().toLowerCase();
        if (clean) counts.set(clean, (counts.get(clean) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name]) => name);
  }, [stations]);

  const relatedCountries = useMemo(() => {
    if (!featured) return FEATURED_COUNTRIES.slice(0, 4);
    return featured.relatedSlugs
      .map((slug) => FEATURED_COUNTRIES.find((c) => c.slug === slug))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
  }, [featured]);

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
  const displayName = countryInfo?.name ?? featured?.name ?? isoCode;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Accessible Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#8490A0]">
        <Link to="/" className="hover:text-[#171B26]">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to="/countries" className="hover:text-[#171B26]">Countries</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-[#171B26]">{displayName}</span>
      </nav>

      {/* Country Hero Header */}
      <div className="flex flex-col justify-between gap-5 border-b border-[#E8EDF3] pb-6 sm:gap-6 sm:pb-7 lg:flex-row lg:items-end">
        <div className="max-w-3xl space-y-3">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <CountryFlag code={isoCode} label={displayName} size="lg" />
            <div className="min-w-0">
              <h1 className="text-2xl font-bold tracking-tight text-[#171B26] sm:text-4xl">
                Radio Stations in {displayName}
              </h1>
              <p className="mt-1 text-sm text-[#8490A0] tabular-nums">
                {featured?.regionLabel ?? region}
                {countryInfo
                  ? ` · ${countryInfo.stationCount.toLocaleString()} live stations in directory`
                  : ' · Live broadcast directory'}
              </p>
            </div>
          </div>

          {featured && (
            <p className="text-sm leading-relaxed text-[#4B5563]">
              {featured.intro}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Link
              to={`/explore?country=${encodeURIComponent(isoCode)}`}
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-[0_6px_18px_rgba(37,99,235,0.28)] transition-all hover:bg-blue-700 sm:min-h-0 sm:w-auto sm:py-2"
            >
              <Globe2 className="h-3.5 w-3.5" />
              View on Radio Globe
            </Link>
            {discoveredLanguages.map((lang) => (
              <Link
                key={lang}
                to={`/?q=${encodeURIComponent(lang)}`}
                className="inline-flex min-h-[36px] items-center rounded-full border border-[#E8EDF3] bg-[#F8FAFC] px-3 py-1.5 text-[11px] font-medium text-[#171B26] hover:border-blue-500/35 hover:bg-white sm:min-h-0"
              >
                {lang}
              </Link>
            ))}
          </div>
        </div>

        <div className="relative w-full shrink-0 lg:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8490A0]" />
          <input
            type="search"
            value={nameFilter}
            onChange={(e) => setNameFilter(e.target.value)}
            placeholder={`Search ${displayName} stations`}
            aria-label={`Filter stations in ${displayName}`}
            className="glass-input w-full rounded-full py-2.5 pl-10 pr-4 text-base placeholder:text-[#8490A0] sm:text-sm"
          />
        </div>
      </div>

      {/* Real Genre Tags from fetched stations */}
      {discoveredTags.length > 0 && (
        <div className="no-scrollbar -mx-4 flex flex-nowrap items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          <span className="shrink-0 text-xs font-semibold uppercase tracking-wider text-[#8490A0]">
            Genres:
          </span>
          {discoveredTags.map((tag) => (
            <Link
              key={tag}
              to={`/?q=${encodeURIComponent(tag)}`}
              className="inline-flex min-h-[34px] shrink-0 items-center whitespace-nowrap rounded-xl border border-[#E8EDF3] bg-white/85 px-3 py-1 text-xs font-medium text-[#171B26] transition-colors hover:border-blue-500/35 hover:text-blue-600 sm:min-h-0"
            >
              {tag}
            </Link>
          ))}
        </div>
      )}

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
          No stations matched your query in {displayName}.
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

      {/* Related Countries for Strong Internal Linking */}
      <section className="glass-panel rounded-3xl p-6 sm:p-8">
        <h2 className="text-lg font-semibold tracking-tight text-[#171B26]">
          Explore Related Countries
        </h2>
        <p className="mt-1 text-xs text-[#8490A0]">
          Continue discovering live international broadcasts across neighboring regions.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {relatedCountries.map((country) => (
            <Link
              key={country.slug}
              to={`/countries/${country.slug}`}
              className="glass-card flex items-center gap-3 rounded-2xl p-3.5"
            >
              <CountryFlag code={country.isoCode} label={country.name} size="md" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#171B26]">{country.name}</p>
                <p className="truncate text-xs text-[#8490A0]">{country.regionLabel}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
