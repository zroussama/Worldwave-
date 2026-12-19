import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Globe2, Loader2, Moon, Search, Sun, X } from 'lucide-react';
import { radioBrowserService } from '../services/radioBrowserService.ts';
import { audioPlayerService, markerToStation } from '../services/audioPlayerService.ts';
import { useAudioPlayer } from '../hooks/useAudioPlayer.ts';
import { useFavorites } from '../hooks/useFavorites.ts';
import { StationListItem } from '../components/stations/StationListItem.tsx';
import { countryCodeToFlag } from '../data/countryIsoMap.ts';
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
  const [coordFilter, setCoordFilter] = useState<'all' | 'geocoded'>('all');

  const player = useAudioPlayer();
  const { isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    let cancelled = false;
    Promise.all([radioBrowserService.getGeoMarkers(3500), radioBrowserService.getCountries()])
      .then(([geoRes, countriesRes]) => {
        if (cancelled) return;
        setMarkers(geoRes);
        setCountries(countriesRes);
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

  const handleSelectCountry = (code: string, name?: string) => {
    const upper = code.toUpperCase();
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
    if (!q) return countries.slice(0, 14);
    return countries
      .filter((c) => c.name.toLowerCase().includes(q) || c.iso3166_1.toLowerCase() === q)
      .slice(0, 14);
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Explore 3D Earth</h1>
          <p className="text-sm text-slate-500 tabular-nums">
            {loadingMarkers
              ? 'Loading verified station coordinates…'
              : `${markers.length.toLocaleString()} geocoded stations mapped across the planet`}
          </p>
        </div>

        {/* Lighting mode segmented switch */}
        <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setDayNightMode('realtime')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              dayNightMode === 'realtime'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Moon className="h-3.5 w-3.5" />
            UTC Day/Night
          </button>
          <button
            type="button"
            onClick={() => setDayNightMode('studio')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              dayNightMode === 'studio'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
            Daylight
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      <div className="grid items-stretch gap-5 lg:grid-cols-12">
        {/* 3D Globe Viewport */}
        <div className="h-[500px] lg:col-span-8 lg:h-[650px]">
          <Suspense
            fallback={
              <div className="flex h-full w-full flex-col items-center justify-center rounded-3xl border border-slate-200 bg-slate-50 text-sm text-slate-500">
                <Loader2 className="mb-2 h-6 w-6 animate-spin text-blue-600" />
                Loading 3D Earth…
              </div>
            }
          >
            <EarthGlobe
              markers={markers}
              selectedCountryCode={selectedCountryCode}
              activeStationUuid={player.currentStation?.stationuuid ?? null}
              dayNightMode={dayNightMode}
              onSelectCountry={handleSelectCountry}
              onSelectStation={handleSelectMarker}
            />
          </Suspense>
        </div>

        {/* Country & Station Inspector */}
        <aside className="flex h-[500px] flex-col rounded-3xl border border-slate-200/90 bg-white p-4 lg:col-span-4 lg:h-[650px]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={countrySearch}
              onChange={(e) => setCountrySearch(e.target.value)}
              placeholder="Find a country..."
              aria-label="Search country on globe"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          {!selectedCountryCode ? (
            <div className="mt-4 flex-1 overflow-y-auto pr-1">
              <p className="mb-2 px-2 text-xs font-semibold text-slate-400">
                {countrySearch.trim() ? 'Matching countries' : 'Popular radio nations'}
              </p>
              <div className="space-y-1">
                {filteredCountries.map((country) => (
                  <button
                    key={country.iso3166_1}
                    type="button"
                    onClick={() => handleSelectCountry(country.iso3166_1, country.name)}
                    className="flex w-full items-center justify-between rounded-xl px-2.5 py-2.5 text-left transition-colors hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-2.5 truncate text-sm font-medium text-slate-800">
                      <span>{countryCodeToFlag(country.iso3166_1)}</span>
                      <span className="truncate">{country.name}</span>
                    </span>
                    <span className="shrink-0 text-xs text-slate-400 tabular-nums">
                      {country.stationCount.toLocaleString()}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-4 flex min-h-0 flex-1 flex-col">
              <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                <div className="min-w-0">
                  <h2 className="flex items-center gap-2 truncate text-base font-bold text-slate-900">
                    <span>{countryCodeToFlag(selectedCountryCode)}</span>
                    <span className="truncate">{selectedCountryName}</span>
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Includes stations with and without map coordinates.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCountryCode(null);
                    setSelectedCountryName(null);
                  }}
                  aria-label="Clear selected country"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="my-3 flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setCoordFilter('all')}
                  className={`flex-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors tabular-nums ${
                    coordFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All ({countryStations.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCoordFilter('geocoded')}
                  className={`flex-1 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    coordFilter === 'geocoded'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pinned only
                </button>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                {loadingCountryStations && countryStations.length === 0 ? (
                  <div className="flex h-40 items-center justify-center text-sm text-slate-500">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin text-blue-600" />
                    Loading stations…
                  </div>
                ) : displayedStations.length === 0 ? (
                  <div className="rounded-2xl bg-slate-50 p-6 text-center text-xs text-slate-500">
                    <Globe2 className="mx-auto mb-2 h-5 w-5 text-slate-400" />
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
                    className="mt-2 w-full rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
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
