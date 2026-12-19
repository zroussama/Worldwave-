import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Globe2, Loader2, Search } from 'lucide-react';
import { radioBrowserService } from '../services/radioBrowserService.ts';
import { audioPlayerService } from '../services/audioPlayerService.ts';
import { useAudioPlayer } from '../hooks/useAudioPlayer.ts';
import { useFavorites } from '../hooks/useFavorites.ts';
import { useHistory } from '../hooks/useHistory.ts';
import { useDebounce } from '../hooks/useDebounce.ts';
import { getCountryRegion } from '../data/continents.ts';
import { StationCard } from '../components/stations/StationCard.tsx';
import { StationListItem } from '../components/stations/StationListItem.tsx';
import { CountryFlag } from '../components/ui/CountryFlag.tsx';
import type { CountrySummary, LanguageSummary, Station, TagSummary } from '../types/radio.ts';

export function DiscoverPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';

  const [query, setQuery] = useState(initialQuery);
  const [selectedTag, setSelectedTag] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('');
  const debouncedQuery = useDebounce(query, 350);

  const [trending, setTrending] = useState<Station[]>([]);
  const [countries, setCountries] = useState<CountrySummary[]>([]);
  const [tags, setTags] = useState<TagSummary[]>([]);
  const [languages, setLanguages] = useState<LanguageSummary[]>([]);

  const [searchResults, setSearchResults] = useState<Station[]>([]);
  const [searchOffset, setSearchOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const player = useAudioPlayer();
  const { isFavorite, toggleFavorite } = useFavorites();
  const { entries: historyEntries } = useHistory();

  useEffect(() => {
    setQuery(searchParams.get('q') ?? '');
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    setLoadingInitial(true);

    Promise.all([
      radioBrowserService.getTrendingStations(12),
      radioBrowserService.getCountries(),
      radioBrowserService.getTags(18),
      radioBrowserService.getLanguages(30),
    ])
      .then(([trendingRes, countriesRes, tagsRes, langsRes]) => {
        if (cancelled) return;
        setTrending(trendingRes);
        setCountries(countriesRes.slice(0, 10));
        setTags(tagsRes);
        setLanguages(langsRes);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Unable to reach radio directory.');
      })
      .finally(() => {
        if (!cancelled) setLoadingInitial(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const hasActiveFilter = Boolean(debouncedQuery.trim() || selectedTag || selectedLanguage);

  useEffect(() => {
    if (!hasActiveFilter) {
      setSearchResults([]);
      setSearchOffset(0);
      setHasMore(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);

    radioBrowserService
      .searchStations({
        name: debouncedQuery.trim() || undefined,
        tag: selectedTag || undefined,
        language: selectedLanguage || undefined,
        offset: 0,
        limit: 24,
        order: 'clickcount',
        reverse: true,
      })
      .then((res) => {
        if (cancelled) return;
        setSearchResults(res.stations);
        setSearchOffset(res.stations.length);
        setHasMore(res.hasMore);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Search failed.');
      })
      .finally(() => {
        if (!cancelled) setIsSearching(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, selectedTag, selectedLanguage, hasActiveFilter]);

  const loadMoreSearch = async () => {
    if (isSearching || !hasMore) return;
    setIsSearching(true);
    try {
      const res = await radioBrowserService.searchStations({
        name: debouncedQuery.trim() || undefined,
        tag: selectedTag || undefined,
        language: selectedLanguage || undefined,
        offset: searchOffset,
        limit: 24,
        order: 'clickcount',
        reverse: true,
      });
      setSearchResults((prev) => [...prev, ...res.stations]);
      setSearchOffset((prev) => prev + res.stations.length);
      setHasMore(res.hasMore);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load more stations.');
    } finally {
      setIsSearching(false);
    }
  };

  const handlePlay = (station: Station, list: Station[]) => {
    if (player.currentStation?.stationuuid === station.stationuuid) {
      void audioPlayerService.togglePlayPause();
      return;
    }
    void audioPlayerService.playStation(station, list);
  };

  const clearFilters = () => {
    setQuery('');
    setSelectedTag('');
    setSelectedLanguage('');
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
      {/* Cinematic Hero */}
      <section className="relative space-y-8 border-b border-slate-400/12 pb-12">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <h1 className="text-balance text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
              A living planet{' '}
              <span className="bg-gradient-to-r from-blue-300 via-cyan-300 to-violet-300 bg-clip-text text-transparent">
                of sound.
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-400">
              One planet. Thousands of voices. Tune into live radio broadcasts across every continent, explore illuminated cities on the interactive globe, and save the stations that move you.
            </p>
          </div>

          <Link
            to="/explore"
            className="inline-flex shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-gradient-to-r from-blue-500 via-blue-400 to-cyan-400 px-6 py-3.5 text-sm font-semibold text-slate-950 shadow-[0_0_32px_rgba(56,189,248,0.32)] transition-all hover:scale-[1.02] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            <Globe2 className="h-4 w-4" />
            Explore Interactive Earth
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Multi-parameter Search Controls */}
        <div className="grid gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-6">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search stations (e.g. FIP, BBC, Jazz24, NHK)..."
              aria-label="Search stations by name"
              className="w-full rounded-xl border border-slate-400/15 bg-[#0b132b]/80 py-3 pl-11 pr-4 text-sm text-white placeholder:text-slate-500 backdrop-blur-md transition-colors focus:border-cyan-400/50 focus:bg-[#0e1836] focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
              aria-label="Filter by genre"
              className="w-full rounded-xl border border-slate-400/15 bg-[#0b132b]/80 px-3.5 py-3 text-sm text-slate-200 backdrop-blur-md transition-colors focus:border-cyan-400/50 focus:bg-[#0e1836] focus:outline-none"
            >
              <option value="" className="bg-[#091124]">All genres</option>
              {tags.map((tag) => (
                <option key={tag.name} value={tag.name} className="bg-[#091124]">
                  {tag.name} ({tag.stationCount.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              aria-label="Filter by language"
              className="w-full rounded-xl border border-slate-400/15 bg-[#0b132b]/80 px-3.5 py-3 text-sm text-slate-200 backdrop-blur-md transition-colors focus:border-cyan-400/50 focus:bg-[#0e1836] focus:outline-none"
            >
              <option value="" className="bg-[#091124]">All languages</option>
              {languages.map((lang) => (
                <option key={lang.name} value={lang.name} className="bg-[#091124]">
                  {lang.name} ({lang.stationCount.toLocaleString()})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Genre Filter Controls */}
        {tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {tags.slice(0, 10).map((tag) => {
              const active = selectedTag === tag.name;
              return (
                <button
                  key={tag.name}
                  type="button"
                  onClick={() => setSelectedTag(active ? '' : tag.name)}
                  className={`shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-cyan-400/60 bg-cyan-400/15 text-cyan-200'
                      : 'border-slate-400/12 bg-slate-900/55 text-slate-300 hover:border-slate-400/30 hover:text-white'
                  }`}
                >
                  {tag.name}
                </button>
              );
            })}
            {hasActiveFilter && (
              <button
                type="button"
                onClick={clearFilters}
                className="ml-2 whitespace-nowrap text-xs font-semibold text-cyan-300 hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>
        )}
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </div>
      )}

      {/* Search Results */}
      {hasActiveFilter ? (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-white">
              <span>Search results</span>
              {isSearching && <Loader2 className="h-4 w-4 animate-spin text-cyan-300" />}
            </h2>
            <span className="text-xs font-medium text-slate-400 tabular-nums">
              {searchResults.length} stations loaded
            </span>
          </div>

          {!isSearching && searchResults.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center text-sm text-slate-400">
              No stations matched your filters. Try clearing filters or browsing by country.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {searchResults.map((station) => (
                <StationCard
                  key={station.stationuuid}
                  station={station}
                  isCurrent={player.currentStation?.stationuuid === station.stationuuid}
                  isPlaying={player.status === 'playing'}
                  isLoading={player.status === 'loading'}
                  isFavorite={isFavorite(station.stationuuid)}
                  onPlay={(s) => handlePlay(s, searchResults)}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          )}

          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={isSearching}
                onClick={() => void loadMoreSearch()}
                className="rounded-full border border-slate-400/20 bg-slate-900/70 px-6 py-2.5 text-sm font-semibold text-slate-100 transition-colors hover:border-blue-400/50 hover:bg-slate-800/80 disabled:opacity-50"
              >
                {isSearching ? 'Loading…' : 'Load more stations'}
              </button>
            </div>
          )}
        </section>
      ) : (
        <>
          {/* Recently Played */}
          {historyEntries.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold tracking-tight text-white">
                  Recently played
                </h2>
                <Link to="/history" className="text-sm font-medium text-cyan-300 hover:underline">
                  View all
                </Link>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {historyEntries.slice(0, 3).map(({ station }) => (
                  <StationListItem
                    key={station.stationuuid}
                    station={station}
                    isCurrent={player.currentStation?.stationuuid === station.stationuuid}
                    isPlaying={player.status === 'playing'}
                    isLoading={player.status === 'loading'}
                    isFavorite={isFavorite(station.stationuuid)}
                    onPlay={(s) =>
                      handlePlay(
                        s,
                        historyEntries.map((h) => h.station),
                      )
                    }
                    onToggleFavorite={toggleFavorite}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Trending Worldwide */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold tracking-tight text-white">
                Trending stations
              </h2>
              <span className="text-xs font-medium text-slate-400">Most listened globally</span>
            </div>

            {loadingInitial ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-40 animate-pulse rounded-2xl border border-slate-400/10 bg-[#0b132b]/50"
                  />
                ))}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {trending.map((station) => (
                  <StationCard
                    key={station.stationuuid}
                    station={station}
                    isCurrent={player.currentStation?.stationuuid === station.stationuuid}
                    isPlaying={player.status === 'playing'}
                    isLoading={player.status === 'loading'}
                    isFavorite={isFavorite(station.stationuuid)}
                    onPlay={(s) => handlePlay(s, trending)}
                    onToggleFavorite={toggleFavorite}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Popular Countries */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold tracking-tight text-white">
                Popular countries
              </h2>
              <Link to="/countries" className="text-sm font-medium text-cyan-300 hover:underline">
                Browse by continent
              </Link>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-5">
              {countries.map((country) => {
                const { region } = getCountryRegion(country.iso3166_1);
                return (
                  <Link
                    key={country.iso3166_1}
                    to={`/countries/${country.iso3166_1}`}
                    className="glass-card rounded-2xl p-4"
                  >
                    <CountryFlag code={country.iso3166_1} label={country.name} size="md" />
                    <p className="mt-3 truncate text-sm font-semibold text-white">
                      {country.name}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-400 tabular-nums">
                      {region} · {country.stationCount.toLocaleString()}
                    </p>
                  </Link>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
