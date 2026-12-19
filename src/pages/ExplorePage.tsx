import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Globe2, Loader2, Moon, Search, Sun, X } from 'lucide-react';
import { radioBrowserService } from '../services/radioBrowserService.ts';
import { audioPlayerService, markerToStation } from '../services/audioPlayerService.ts';
import { useAudioPlayer } from '../hooks/useAudioPlayer.ts';
import { useFavorites } from '../hooks/useFavorites.ts';
import { getCountryRegion, isExcludedCountry } from '../data/continents.ts';
import { StationListItem } from '../components/stations/StationListItem.tsx';
import { CountryFlag } from '../components/ui/CountryFlag.tsx';
import type { CountrySummary, GeoStationMarker, Station } from '../types/radio.ts';

const EarthGlobe = lazy(() => import('../components/globe/EarthGlobe.tsx'));

export function ExplorePage() {
  const [markers, setMarkers] = useState<GeoStationMarker[]>([]);
  const [countries, setCountries] = useState<CountrySummary[]>([]);
  const [countrySearch, setCountrySearch] = useState('');
  const [selectedCountryCode, setSelectedCountryCode] = useState<string | null>(null);
  const [selectedCountryName, setSelectedCountryName] = useState<string | null>(null);

  const [countryStations, setCountryStations] = useState<Station[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMarkers, setLoadingMarkers] = useState(true);
  const [loadingCountryStations, setLoadingCountryStations] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dayNightMode, setDayNightMode] = useState<'realtime' | 'studio'>('realtime');
  const [globeViewMode, setGlobeViewMode] = useState<'dotted' | '3d'>('3d');
  const [coordFilter, setCoordFilter] = useState<'all' | 'geocoded'>('all');

  const player = useAudioPlayer();
  const { isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    let cancelled = false;
    Promise.all([radioBrowserService.getGeoMarkers(3500), radioBrowserService.getCountries()])
      .then(([geoRes, countriesRes]) => {
        if (cancelled) return;
        setMarkers(geoRes.filter((m) => !isExcludedCountry(m.countryCode, m.country)));
        setCountries(countriesRes.filter((c) => !isExcludedCountry(c.iso3166_1, c.name)));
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
    setCountryStations([]);
    setOffset(0);
    setHasMore(false);
    setCoordFilter('all');
  };

  useEffect(() => {
    if (!selectedCountryCode) return;
    let cancelled = false;
    setLoadingCountryStations(true);

    radioBrowserService
      .searchStations({
        countrycode: selectedCountryCode,
        offset: 0,
        limit: 30,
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
  }, [selectedCountryCode]);

  const loadMoreCountryStations = async () => {
    if (!selectedCountryCode || loadingCountryStations || !hasMore) return;
    setLoadingCountryStations(true);
    try {
      const res = await radioBrowserService.searchStations({
        countrycode: selectedCountryCode,
        offset,
        limit: 30,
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Explore Interactive Earth</h1>
          <p className="text-sm text-slate-400 tabular-nums">
            {loadingMarkers
              ? 'Mapping live broadcast coordinates…'
              : `${markers.length.toLocaleString()} live stations pinned across ${countries.length} countries`}
          </p>
        </div>

        {/* View & lighting controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-slate-400/15 bg-[#0b132b]/80 p-1">
            <button
              type="button"
              onClick={() => setGlobeViewMode('3d')}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                globeViewMode === '3d'
                  ? 'bg-blue-500/25 text-cyan-200 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              3D Earth
            </button>
            <button
              type="button"
              onClick={() => setGlobeViewMode('dotted')}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                globeViewMode === 'dotted'
                  ? 'bg-blue-500/25 text-cyan-200 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Dotted Globe
            </button>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-slate-400/15 bg-[#0b132b]/80 p-1">
            <button
              type="button"
              onClick={() => setDayNightMode('realtime')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                dayNightMode === 'realtime'
                  ? 'bg-blue-500/25 text-cyan-200 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              Night Lights
            </button>
            <button
              type="button"
              onClick={() => setDayNightMode('studio')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                dayNightMode === 'studio'
                  ? 'bg-blue-500/25 text-cyan-200 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              Studio
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-500/30 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </div>
      )}

      <div className="grid items-stretch gap-5 lg:grid-cols-12">
        {/* Globe Viewport */}
        <div className="h-[520px] lg:col-span-8 lg:h-[660px]">
          <Suspense
            fallback={
              <div className="flex h-full w-full flex-col items-center justify-center rounded-3xl border border-slate-400/14 bg-[#050918] text-sm text-slate-400">
                <Loader2 className="mb-2 h-6 w-6 animate-spin text-cyan-400" />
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

        {/* Midnight Glass Country & Station Inspector */}
        <aside className="glass-panel flex h-[520px] flex-col rounded-3xl p-4 lg:col-span-4 lg:h-[660px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={countrySearch}
              onChange={(e) => setCountrySearch(e.target.value)}
              placeholder="Find a country..."
              aria-label="Search country on globe"
              className="w-full rounded-xl border border-slate-400/15 bg-slate-900/65 py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400/50 focus:bg-slate-900 focus:outline-none"
            />
          </div>

          {!selectedCountryCode ? (
            <div className="mt-4 flex-1 overflow-y-auto pr-1">
              <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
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
                      className="flex w-full items-center justify-between rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-slate-800/60"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <CountryFlag code={country.iso3166_1} label={country.name} size="sm" />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-slate-100">
                            {country.name}
                          </span>
                          <span className="block truncate text-[11px] text-slate-500">{region}</span>
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-cyan-300/85 tabular-nums">
                        {country.stationCount.toLocaleString()}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="mt-4 flex min-h-0 flex-1 flex-col">
              <div className="flex items-start justify-between border-b border-slate-400/12 pb-3">
                <div className="min-w-0">
                  <h2 className="flex items-center gap-2.5 truncate text-base font-bold text-white">
                    <CountryFlag
                      code={selectedCountryCode}
                      label={selectedCountryName ?? selectedCountryCode}
                      size="md"
                    />
                    <span className="truncate">{selectedCountryName}</span>
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    {selectedRegion} · Live radio directory
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCountryCode(null);
                    setSelectedCountryName(null);
                  }}
                  aria-label="Clear selected country"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-800/80 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="my-3 flex items-center gap-1 rounded-xl border border-slate-400/12 bg-slate-900/60 p-1">
                <button
                  type="button"
                  onClick={() => setCoordFilter('all')}
                  className={`flex-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors tabular-nums ${
                    coordFilter === 'all'
                      ? 'bg-blue-500/25 text-cyan-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  All ({countryStations.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCoordFilter('geocoded')}
                  className={`flex-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    coordFilter === 'geocoded'
                      ? 'bg-blue-500/25 text-cyan-200'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Pinned only
                </button>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                {loadingCountryStations && countryStations.length === 0 ? (
                  <div className="flex h-40 items-center justify-center text-sm text-slate-400">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin text-cyan-400" />
                    Loading stations…
                  </div>
                ) : displayedStations.length === 0 ? (
                  <div className="rounded-2xl border border-slate-400/10 bg-slate-900/40 p-6 text-center text-xs text-slate-400">
                    <Globe2 className="mx-auto mb-2 h-5 w-5 text-slate-500" />
                    No stations matched this filter.
                  </div>
                ) : (
                  displayedStations.map((station) => (
                    <StationListItem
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
                    className="mt-2 w-full rounded-xl border border-slate-400/15 bg-slate-900/50 py-2.5 text-xs font-semibold text-slate-200 hover:border-blue-400/40 hover:bg-slate-800/70 disabled:opacity-50"
                  >
                    {loadingCountryStations ? 'Loading…' : 'Load more stations'}
                  </button>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
