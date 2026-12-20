import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowDown, Globe2, Loader2, Moon, Search, Sun, X } from 'lucide-react';
import { radioBrowserService } from '../services/radioBrowserService.ts';
import { audioPlayerService, markerToStation } from '../services/audioPlayerService.ts';
import { useAudioPlayer } from '../hooks/useAudioPlayer.ts';
import { useFavorites } from '../hooks/useFavorites.ts';
import { useDebounce } from '../hooks/useDebounce.ts';
import { getCountryRegion, isExcludedCountry } from '../data/continents.ts';
import { StationCard } from '../components/stations/StationCard.tsx';
import { CountryFlag } from '../components/ui/CountryFlag.tsx';
import type { CountrySummary, GeoStationMarker, Station } from '../types/radio.ts';

const EarthGlobe = lazy(() => import('../components/globe/EarthGlobe.tsx'));

export function ExplorePage() {
  const [searchParams] = useSearchParams();
  const initialCountryParam = searchParams.get('country')?.trim().toUpperCase() || null;
  const safeInitialCountry =
    initialCountryParam && initialCountryParam.length === 2 && !isExcludedCountry(initialCountryParam)
      ? initialCountryParam
      : null;

  const [markers, setMarkers] = useState<GeoStationMarker[]>([]);
  const [countries, setCountries] = useState<CountrySummary[]>([]);
  const [recentCountryCodes, setRecentCountryCodes] = useState<string[]>([]);
  const [countrySearch, setCountrySearch] = useState('');
  const [selectedCountryCode, setSelectedCountryCode] = useState<string | null>(safeInitialCountry);
  const [selectedCountryName, setSelectedCountryName] = useState<string | null>(null);
  const [stationNameFilter, setStationNameFilter] = useState('');
  const debouncedStationFilter = useDebounce(stationNameFilter, 250);

  const [countryStations, setCountryStations] = useState<Station[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMarkers, setLoadingMarkers] = useState(true);
  const [loadingCountryStations, setLoadingCountryStations] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dayNightMode, setDayNightMode] = useState<'realtime' | 'studio'>('studio');
  const [globeViewMode, setGlobeViewMode] = useState<'dotted' | '3d'>('3d');
  const [coordFilter, setCoordFilter] = useState<'all' | 'geocoded'>('all');

  const cardsSectionRef = useRef<HTMLElement | null>(null);

  const player = useAudioPlayer();
  const { isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      radioBrowserService.getGeoMarkers(3500),
      radioBrowserService.getCountries(),
      radioBrowserService.getSessionCache().catch(() => null),
    ])
      .then(([geoRes, countriesRes, sessionRes]) => {
        if (cancelled) return;
        setMarkers(geoRes.filter((m) => !isExcludedCountry(m.countryCode, m.country)));
        setCountries(countriesRes.filter((c) => !isExcludedCountry(c.iso3166_1, c.name)));
        if (sessionRes?.session?.recentCountries?.length) {
          setRecentCountryCodes(
            sessionRes.session.recentCountries.filter((code) => !isExcludedCountry(code)),
          );
        }
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load globe data.');
      })
      .finally(() => {
        if (!cancelled) setLoadingMarkers(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const countryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of countries) {
      map[c.iso3166_1.toUpperCase()] = c.stationCount;
    }
    return map;
  }, [countries]);

  const handleSelectCountry = (code: string, name?: string) => {
    const upper = code.toUpperCase();
    if (isExcludedCountry(upper, name)) return;
    const matched = countries.find((c) => c.iso3166_1 === upper);
    setSelectedCountryCode(upper);
    setSelectedCountryName(name || matched?.name || upper);
    setStationNameFilter('');
    setCountryStations([]);
    setOffset(0);
    setHasMore(false);
    setCoordFilter('all');

    setRecentCountryCodes((prev) => [upper, ...prev.filter((c) => c !== upper)].slice(0, 6));
    void radioBrowserService.updateSessionCache({ lastCountryCode: upper }).catch(() => {});
  };

  useEffect(() => {
    if (!selectedCountryCode) return;
    let cancelled = false;
    setLoadingCountryStations(true);

    radioBrowserService
      .searchStations({
        countrycode: selectedCountryCode,
        name: debouncedStationFilter.trim() || undefined,
        offset: 0,
        limit: 24,
        order: 'clickcount',
        reverse: true,
      })
      .then((res) => {
        if (cancelled) return;
        setCountryStations(res.stations);
        setOffset(res.stations.length);
        setHasMore(res.hasMore);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load country stations.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingCountryStations(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedCountryCode, debouncedStationFilter]);

  const loadMoreCountryStations = async () => {
    if (!selectedCountryCode || loadingCountryStations || !hasMore) return;
    setLoadingCountryStations(true);
    try {
      const res = await radioBrowserService.searchStations({
        countrycode: selectedCountryCode,
        name: debouncedStationFilter.trim() || undefined,
        offset,
        limit: 24,
        order: 'clickcount',
        reverse: true,
      });
      setCountryStations((prev) => [...prev, ...res.stations]);
      setOffset((prev) => prev + res.stations.length);
      setHasMore(res.hasMore);
    } finally {
      setLoadingCountryStations(false);
    }
  };

  const recentCountries = useMemo(() => {
    return recentCountryCodes
      .map((code) => countries.find((c) => c.iso3166_1 === code))
      .filter((c): c is CountrySummary => Boolean(c));
  }, [recentCountryCodes, countries]);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return countries.slice(0, 18);
    return countries
      .filter((c) => c.name.toLowerCase().includes(q) || c.iso3166_1.toLowerCase() === q)
      .slice(0, 18);
  }, [countries, countrySearch]);

  const displayedStations = useMemo(() => {
    if (coordFilter === 'geocoded') {
      return countryStations.filter((s) => s.hasCoordinates);
    }
    return countryStations;
  }, [countryStations, coordFilter]);

  const handleSelectMarker = (marker: GeoStationMarker) => {
    const station = markerToStation(marker);
    if (marker.countryCode && marker.countryCode !== selectedCountryCode) {
      handleSelectCountry(marker.countryCode, marker.country);
    }
    void audioPlayerService.playStation(station, [station]);
  };

  const handlePlayStation = (station: Station) => {
    if (player.currentStation?.stationuuid === station.stationuuid) {
      void audioPlayerService.togglePlayPause();
      return;
    }
    void audioPlayerService.playStation(station, displayedStations);
  };

  const selectedRegion = selectedCountryCode ? getCountryRegion(selectedCountryCode).region : '';
  const selectedTotalCount = selectedCountryCode ? countryCounts[selectedCountryCode] : undefined;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:flex-wrap sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#171B26] sm:text-3xl">
            Explore Interactive Earth
          </h1>
          <p className="mt-1 text-xs text-[#8490A0] tabular-nums sm:text-sm">
            {loadingMarkers
              ? 'Mapping live broadcast coordinates…'
              : `${markers.length.toLocaleString()} live stations pinned across ${countries.length} countries`}
          </p>
        </div>

        {/* View & lighting controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-1 items-center gap-1 rounded-2xl border border-[#E8EDF3] bg-[#F8FAFC] p-1 shadow-sm sm:flex-none">
            <button
              type="button"
              onClick={() => setGlobeViewMode('3d')}
              className={`flex-1 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-all sm:flex-none sm:px-3.5 sm:py-1.5 ${
                globeViewMode === '3d'
                  ? 'bg-white text-[#171B26] shadow-sm'
                  : 'text-[#8490A0] hover:text-[#171B26]'
              }`}
            >
              3D Earth
            </button>
            <button
              type="button"
              onClick={() => setGlobeViewMode('dotted')}
              className={`flex-1 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-all sm:flex-none sm:px-3.5 sm:py-1.5 ${
                globeViewMode === 'dotted'
                  ? 'bg-white text-[#171B26] shadow-sm'
                  : 'text-[#8490A0] hover:text-[#171B26]'
              }`}
            >
              Dotted Globe
            </button>
          </div>

          <div className="flex flex-1 items-center gap-1 rounded-2xl border border-[#E8EDF3] bg-[#F8FAFC] p-1 shadow-sm sm:flex-none">
            <button
              type="button"
              onClick={() => setDayNightMode('studio')}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-all sm:flex-none sm:px-3.5 sm:py-1.5 ${
                dayNightMode === 'studio'
                  ? 'bg-white text-[#171B26] shadow-sm'
                  : 'text-[#8490A0] hover:text-[#171B26]'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              Daylight
            </button>
            <button
              type="button"
              onClick={() => setDayNightMode('realtime')}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-all sm:flex-none sm:px-3.5 sm:py-1.5 ${
                dayNightMode === 'realtime'
                  ? 'bg-white text-[#171B26] shadow-sm'
                  : 'text-[#8490A0] hover:text-[#171B26]'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              Day/Night
            </button>
          </div>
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

      <div className="grid items-stretch gap-5 lg:grid-cols-12">
        {/* Globe Viewport floating on white — comfortable height on mobile */}
        <div className="h-[380px] sm:h-[520px] lg:col-span-8 lg:h-[640px]">
          <Suspense
            fallback={
              <div className="flex h-full w-full flex-col items-center justify-center rounded-[28px] border border-[#E8EDF3] bg-[#F8FAFC] text-sm text-[#8490A0]">
                <Loader2 className="mb-2 h-6 w-6 animate-spin text-blue-600" />
                Loading interactive Earth…
              </div>
            }
          >
            <EarthGlobe
              markers={markers}
              countryCounts={countryCounts}
              selectedCountryCode={selectedCountryCode}
              activeStationUuid={player.currentStation?.stationuuid ?? null}
              dayNightMode={dayNightMode}
              viewMode={globeViewMode}
              onSelectCountry={handleSelectCountry}
              onSelectStation={handleSelectMarker}
            />
          </Suspense>
        </div>

        {/* White Glass Country Picker & Station Card Inspector */}
        <aside className="glass-panel flex h-[520px] flex-col rounded-[28px] p-4 lg:col-span-4 lg:h-[640px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8490A0]" />
            <input
              type="search"
              value={countrySearch}
              onChange={(e) => setCountrySearch(e.target.value)}
              placeholder="Find a country..."
              aria-label="Search country on globe"
              className="glass-input w-full rounded-2xl py-2.5 pl-10 pr-3 text-sm placeholder:text-[#8490A0]"
            />
          </div>

          {!selectedCountryCode ? (
            <div className="mt-4 flex-1 overflow-y-auto pr-1">
              {recentCountries.length > 0 && !countrySearch.trim() && (
                <div className="mb-4">
                  <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-[#8490A0]">
                    Recently visited
                  </p>
                  <div className="flex flex-wrap gap-1.5 px-1">
                    {recentCountries.map((country) => (
                      <button
                        key={country.iso3166_1}
                        type="button"
                        onClick={() => handleSelectCountry(country.iso3166_1, country.name)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#E8EDF3] bg-white px-2.5 py-1 text-xs font-medium text-[#171B26] shadow-xs transition-all hover:border-blue-500/35 hover:shadow-sm"
                      >
                        <CountryFlag code={country.iso3166_1} label={country.name} size="xs" />
                        <span>{country.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-[#8490A0]">
                {countrySearch.trim() ? 'Matching countries' : 'Active broadcast nations'}
              </p>
              <div className="space-y-1">
                {filteredCountries.map((country) => {
                  const { region } = getCountryRegion(country.iso3166_1);
                  return (
                    <button
                      key={country.iso3166_1}
                      type="button"
                      onClick={() => handleSelectCountry(country.iso3166_1, country.name)}
                      className="flex w-full items-center justify-between rounded-2xl px-2.5 py-2.5 text-left transition-colors hover:bg-[#F1F5F9]/80"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <CountryFlag code={country.iso3166_1} label={country.name} size="sm" />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-[#171B26]">
                            {country.name}
                          </span>
                          <span className="block truncate text-[11px] text-[#8490A0]">{region}</span>
                        </span>
                      </span>
                      <span className="shrink-0 text-xs font-medium text-blue-600 tabular-nums">
                        {country.stationCount.toLocaleString()}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mt-4 flex min-h-0 flex-1 flex-col">
              <div className="flex items-start justify-between border-b border-[#E8EDF3] pb-3">
                <div className="min-w-0">
                  <h2 className="flex items-center gap-2.5 truncate text-base font-bold text-[#171B26]">
                    <CountryFlag
                      code={selectedCountryCode}
                      label={selectedCountryName ?? selectedCountryCode}
                      size="md"
                    />
                    <span className="truncate">{selectedCountryName}</span>
                  </h2>
                  <p className="mt-1 text-xs text-[#8490A0] tabular-nums">
                    {selectedRegion}
                    {typeof selectedTotalCount === 'number'
                      ? ` · ${selectedTotalCount.toLocaleString()} live stations`
                      : ' · Live radio'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCountryCode(null);
                    setSelectedCountryName(null);
                  }}
                  aria-label="Clear selected country"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#8490A0] hover:bg-[#F1F5F9] hover:text-[#171B26]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="my-3 flex items-center gap-2">
                <div className="flex flex-1 items-center gap-1 rounded-xl border border-[#E8EDF3] bg-[#F8FAFC] p-1">
                  <button
                    type="button"
                    onClick={() => setCoordFilter('all')}
                    className={`flex-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-semibold transition-all tabular-nums ${
                      coordFilter === 'all'
                        ? 'bg-white text-[#171B26] shadow-sm'
                        : 'text-[#8490A0] hover:text-[#171B26]'
                    }`}
                  >
                    All ({countryStations.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setCoordFilter('geocoded')}
                    className={`flex-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-semibold transition-all ${
                      coordFilter === 'geocoded'
                        ? 'bg-white text-[#171B26] shadow-sm'
                        : 'text-[#8490A0] hover:text-[#171B26]'
                    }`}
                  >
                    Pinned
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    cardsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  }
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#E8EDF3] bg-white px-2.5 py-2 text-xs font-semibold text-blue-600 shadow-xs transition-colors hover:border-blue-500/35"
                >
                  <span>Grid</span>
                  <ArrowDown className="h-3 w-3" />
                </button>
              </div>

              {/* Country Stations rendered as rich StationCards */}
              <div className="flex-1 space-y-3 overflow-y-auto pr-1">
                {loadingCountryStations && countryStations.length === 0 ? (
                  <div className="flex h-40 items-center justify-center text-sm text-[#8490A0]">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin text-blue-600" />
                    Loading station cards…
                  </div>
                ) : displayedStations.length === 0 ? (
                  <div className="rounded-2xl border border-[#E8EDF3] bg-[#F8FAFC] p-6 text-center text-xs text-[#8490A0]">
                    <Globe2 className="mx-auto mb-2 h-5 w-5 text-[#8490A0]" />
                    No stations matched this filter.
                  </div>
                ) : (
                  displayedStations.map((station) => (
                    <StationCard
                      key={station.stationuuid}
                      station={station}
                      isCurrent={player.currentStation?.stationuuid === station.stationuuid}
                      isPlaying={player.status === 'playing'}
                      isLoading={player.status === 'loading'}
                      isFavorite={isFavorite(station.stationuuid)}
                      onPlay={handlePlayStation}
                      onToggleFavorite={toggleFavorite}
                    />
                  ))
                )}

                {hasMore && (
                  <button
                    type="button"
                    disabled={loadingCountryStations}
                    onClick={() => void loadMoreCountryStations()}
                    className="mt-1 w-full rounded-xl border border-[#E8EDF3] bg-white py-2.5 text-xs font-semibold text-[#171B26] shadow-sm hover:border-blue-500/35 hover:shadow-md disabled:opacity-50"
                  >
                    {loadingCountryStations ? 'Loading…' : 'Load more stations'}
                  </button>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Expanded Full-Width White Glass Station Cards Grid when a country is selected */}
      {selectedCountryCode && (
        <section
          ref={cardsSectionRef}
          className="ww-page-enter space-y-6 rounded-[28px] border border-[#E8EDF3] bg-white/75 p-5 shadow-[0_12px_40px_rgba(23,27,38,0.04)] backdrop-blur-xl sm:p-7"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-[#E8EDF3] pb-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <CountryFlag
                code={selectedCountryCode}
                label={selectedCountryName ?? selectedCountryCode}
                size="lg"
              />
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-[#171B26]">
                  {selectedCountryName} Radio Stations
                </h2>
                <p className="mt-0.5 text-sm text-[#8490A0] tabular-nums">
                  {selectedRegion}
                  {typeof selectedTotalCount === 'number'
                    ? ` · ${selectedTotalCount.toLocaleString()} live directory broadcasts`
                    : ' · Live broadcasts'}
                </p>
              </div>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8490A0]" />
              <input
                type="search"
                value={stationNameFilter}
                onChange={(e) => setStationNameFilter(e.target.value)}
                placeholder={`Search in ${selectedCountryName ?? selectedCountryCode}...`}
                aria-label="Filter stations in selected country"
                className="glass-input w-full rounded-full py-2.5 pl-10 pr-4 text-sm placeholder:text-[#8490A0]"
              />
            </div>
          </div>

          {loadingCountryStations && displayedStations.length === 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-40 animate-pulse rounded-[20px] border border-[#E8EDF3] bg-[#F8FAFC]"
                />
              ))}
            </div>
          ) : displayedStations.length === 0 ? (
            <div className="rounded-2xl border border-[#E8EDF3] bg-[#F8FAFC] p-10 text-center text-sm text-[#8490A0]">
              No stations matched your filter in {selectedCountryName}.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {displayedStations.map((station) => (
                <StationCard
                  key={station.stationuuid}
                  station={station}
                  isCurrent={player.currentStation?.stationuuid === station.stationuuid}
                  isPlaying={player.status === 'playing'}
                  isLoading={player.status === 'loading'}
                  isFavorite={isFavorite(station.stationuuid)}
                  onPlay={handlePlayStation}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          )}

          {hasMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={loadingCountryStations}
                onClick={() => void loadMoreCountryStations()}
                className="rounded-full border border-[#E8EDF3] bg-white px-6 py-2.5 text-sm font-semibold text-[#171B26] shadow-sm transition-all hover:border-blue-500/35 hover:shadow-md disabled:opacity-50"
              >
                {loadingCountryStations ? 'Loading…' : 'Load more stations'}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
