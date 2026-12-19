import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Globe2, Loader2, Search } from 'lucide-react';
import { radioBrowserService } from '../services/radioBrowserService.ts';
import { audioPlayerService } from '../services/audioPlayerService.ts';
import { useAudioPlayer } from '../hooks/useAudioPlayer.ts';
import { useFavorites } from '../hooks/useFavorites.ts';
import { useHistory } from '../hooks/useHistory.ts';
import { useDebounce } from '../hooks/useDebounce.ts';
import { StationCard } from '../components/stations/StationCard.tsx';
import { StationListItem } from '../components/stations/StationListItem.tsx';
import { countryCodeToFlag } from '../data/countryIsoMap.ts';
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
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 lg:px-8">
      {/* Editorial Hero & Directory Filters */}
      <section className="space-y-8 border-b border-slate-100 pb-10">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <h1 className="text-balance text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              One planet. Thousands of voices.
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-600">
              Stream live public radio stations from every continent, explore broadcasts on an interactive 3D Earth, and filter by country, language, or genre.
            </p>
          </div>

          <Link
            to="/explore"
            className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Globe2 className="h-4 w-4" />
            Explore 3D Earth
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
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
              aria-label="Filter by genre"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none"
            >
              <option value="">All genres</option>
              {tags.map((tag) => (
                <option key={tag.name} value={tag.name}>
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
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm text-slate-700 focus:border-blue-500 focus:bg-white focus:outline-none"
            >
              <option value="">All languages</option>
              {languages.map((lang) => (
                <option key={lang.name} value={lang.name}>
                  {lang.name} ({lang.stationCount.toLocaleString()})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Interactive Genre Filter Buttons */}
        {tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {tags.slice(0, 10).map((tag) => {
              const active = selectedTag === tag.name;
              return (
                <button
                  key={tag.name}
                  type="button"
                  onClick={() => setSelectedTag(active ? '' : tag.name)}
                  className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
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
                className="ml-2 whitespace-nowrap text-xs font-semibold text-blue-600 hover:underline"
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
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Active Search Results */}
      {hasActiveFilter ? (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-slate-900">
              <span>Search results</span>
              {isSearching && <Loader2 className="h-4 w-4 animate-spin text-blue-600" />}
            </h2>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {searchResults.length} stations loaded
            </span>
          </div>

          {!isSearching && searchResults.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-600">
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
                className="rounded-full border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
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
                <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                  Recently played
                </h2>
                <Link to="/history" className="text-sm font-medium text-blue-600 hover:underline">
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
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                Trending stations
              </h2>
              <span className="text-xs font-medium text-slate-500">Most listened globally</span>
            </div>

            {loadingInitial ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-40 animate-pulse rounded-2xl border border-slate-100 bg-slate-50"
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
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                Popular countries
              </h2>
              <Link to="/countries" className="text-sm font-medium text-blue-600 hover:underline">
                All countries
              </Link>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-5">
              {countries.map((country) => (
                <Link
                  key={country.iso3166_1}
                  to={`/countries/${country.iso3166_1}`}
                  className="rounded-2xl border border-slate-200/90 bg-white p-4 transition-colors hover:border-blue-400"
                >
                  <div className="text-xl leading-none">{countryCodeToFlag(country.iso3166_1)}</div>
                  <p className="mt-2.5 truncate text-sm font-semibold text-slate-900">
                    {country.name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                    {country.stationCount.toLocaleString()} stations
                  </p>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
