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
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:space-y-14 sm:px-6 sm:py-12 lg:px-8">
      {/* Luxury White Hero */}
      <section className="space-y-6 border-b border-[#E8EDF3] pb-8 sm:space-y-8 sm:pb-12">
        <div className="flex flex-col justify-between gap-6 sm:gap-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <h1 className="text-balance text-3xl font-bold tracking-tight text-[#171B26] sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
              A living planet{' '}
              <span className="bg-gradient-to-r from-blue-600 via-cyan-600 to-violet-600 bg-clip-text text-transparent">
                of sound.
              </span>
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#8490A0] sm:mt-4 sm:text-base">
              One planet. Thousands of voices. Stream live public radio stations from every continent, explore broadcasts on an interactive dotted radio globe, and save the stations that move you.
            </p>
          </div>

          <Link
            to="/explore"
            className="inline-flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-full bg-[#171B26] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(23,27,38,0.16)] transition-all hover:scale-[1.02] hover:bg-blue-600 hover:shadow-[0_14px_34px_rgba(37,99,235,0.28)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:w-auto"
          >
            <Globe2 className="h-4 w-4" />
            Explore Radio Globe
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Multi-parameter Glass Search Controls */}
        <div className="grid gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-6">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8490A0]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search stations (e.g. FIP, BBC, Jazz24, NHK)..."
              aria-label="Search stations by name"
              className="glass-input w-full rounded-2xl py-3 pl-11 pr-4 text-base placeholder:text-[#8490A0] sm:text-sm"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
              aria-label="Filter by genre"
              className="glass-input w-full rounded-2xl px-3.5 py-3 text-base text-[#171B26] sm:text-sm"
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
              className="glass-input w-full rounded-2xl px-3.5 py-3 text-base text-[#171B26] sm:text-sm"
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

        {/* Genre Filter Controls — swipeable single row on mobile */}
        {tags.length > 0 && (
          <div className="no-scrollbar -mx-4 flex flex-nowrap items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            {tags.slice(0, 10).map((tag) => {
              const active = selectedTag === tag.name;
              return (
                <button
                  key={tag.name}
                  type="button"
                  onClick={() => setSelectedTag(active ? '' : tag.name)}
                  className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-all ${
                    active
                      ? 'border-blue-600 bg-blue-600 text-white shadow-[0_6px_16px_rgba(37,99,235,0.24)]'
                      : 'border-[#E8EDF3] bg-[#F8FAFC] text-[#171B26] hover:border-blue-500/30 hover:bg-white'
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
                className="inline-flex min-h-[38px] shrink-0 items-center whitespace-nowrap px-2 text-xs font-semibold text-blue-600 hover:underline"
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
          className="rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Search Results */}
      {hasActiveFilter ? (
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight text-[#171B26]">
              <span>Search results</span>
              {isSearching && <Loader2 className="h-4 w-4 animate-spin text-blue-600" />}
            </h2>
            <span className="text-xs font-medium text-[#8490A0] tabular-nums">
              {searchResults.length} stations loaded
            </span>
          </div>

          {!isSearching && searchResults.length === 0 ? (
            <div className="glass-panel rounded-3xl p-10 text-center text-sm text-[#8490A0]">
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
                className="rounded-full border border-[#E8EDF3] bg-white px-6 py-2.5 text-sm font-semibold text-[#171B26] shadow-sm transition-all hover:border-blue-500/35 hover:shadow-md disabled:opacity-50"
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
                <h2 className="text-xl font-semibold tracking-tight text-[#171B26]">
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
              <h2 className="text-xl font-semibold tracking-tight text-[#171B26]">
                Trending stations
              </h2>
              <span className="text-xs font-medium text-[#8490A0]">Most listened globally</span>
            </div>

            {loadingInitial ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-40 animate-pulse rounded-[20px] border border-[#E8EDF3] bg-[#F8FAFC]"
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-semibold tracking-tight text-[#171B26]">
                Popular countries
              </h2>
              <Link to="/countries" className="text-sm font-medium text-blue-600 hover:underline">
                Browse by continent
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
              {countries.map((country) => {
                const { region } = getCountryRegion(country.iso3166_1);
                return (
                  <Link
                    key={country.iso3166_1}
                    to={`/countries/${country.iso3166_1}`}
                    className="glass-card rounded-[20px] p-3.5 sm:p-4"
                  >
                    <CountryFlag code={country.iso3166_1} label={country.name} size="md" />
                    <p className="mt-3 truncate text-sm font-semibold text-[#171B26]">
                      {country.name}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#8490A0] tabular-nums">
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
