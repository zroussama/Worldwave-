import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Search } from 'lucide-react';
import { radioBrowserService } from '../services/radioBrowserService.ts';
import {
  getCountryRegion,
  groupCountriesByContinent,
  isExcludedCountry,
  type ContinentName,
} from '../data/continents.ts';
import { getFeaturedCountryByIso } from '../data/seoCatalog.ts';
import { CountryFlag } from '../components/ui/CountryFlag.tsx';
import type { CountrySummary } from '../types/radio.ts';

export function CountriesPage() {
  const [countries, setCountries] = useState<CountrySummary[]>([]);
  const [search, setSearch] = useState('');
  const [selectedContinent, setSelectedContinent] = useState<ContinentName | 'All'>('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    radioBrowserService
      .getCountries()
      .then((res) => {
        if (!cancelled) {
          setCountries(res.filter((c) => !isExcludedCountry(c.iso3166_1, c.name)));
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load countries.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return countries.filter((c) => {
      if (isExcludedCountry(c.iso3166_1, c.name)) return false;
      if (!q) return true;
      const { region, continent } = getCountryRegion(c.iso3166_1);
      return (
        c.name.toLowerCase().includes(q) ||
        c.iso3166_1.toLowerCase() === q ||
        region.toLowerCase().includes(q) ||
        continent.toLowerCase().includes(q)
      );
    });
  }, [countries, search]);

  const allGroups = useMemo(() => groupCountriesByContinent(filtered), [filtered]);
  const visibleGroups = useMemo(() => {
    if (selectedContinent === 'All') return allGroups;
    return allGroups.filter((g) => g.continent === selectedContinent);
  }, [allGroups, selectedContinent]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E8EDF3] pb-5 sm:flex-row sm:items-end sm:pb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#171B26] sm:text-3xl">Countries by Continent</h1>
          <p className="mt-1 text-xs text-[#8490A0] tabular-nums sm:text-sm">
            {countries.length} countries and territories organized across Africa, Europe, Asia, the Americas, and Oceania.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8490A0]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter country or region"
            aria-label="Filter countries"
            className="glass-input w-full rounded-full py-2.5 pl-10 pr-4 text-base placeholder:text-[#8490A0] sm:text-sm"
          />
        </div>
      </div>

      {/* Continent filter tabs — single swipeable row on mobile */}
      {!loading && allGroups.length > 0 && (
        <div className="no-scrollbar -mx-4 flex flex-nowrap items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          <button
            type="button"
            onClick={() => setSelectedContinent('All')}
            className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-semibold transition-all sm:min-h-[34px] ${
              selectedContinent === 'All'
                ? 'border-[#171B26] bg-[#171B26] text-white shadow-sm'
                : 'border-[#E8EDF3] bg-[#F8FAFC] text-[#171B26] hover:border-blue-500/35 hover:bg-white'
            }`}
          >
            All Continents ({filtered.length})
          </button>
          {allGroups.map((group) => (
            <button
              key={group.continent}
              type="button"
              onClick={() => setSelectedContinent(group.continent)}
              className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-semibold transition-all tabular-nums sm:min-h-[34px] ${
                selectedContinent === group.continent
                  ? 'border-blue-600 bg-blue-600 text-white shadow-[0_6px_16px_rgba(37,99,235,0.22)]'
                  : 'border-[#E8EDF3] bg-[#F8FAFC] text-[#171B26] hover:border-blue-500/35 hover:bg-white'
              }`}
            >
              {group.continent} ({group.countries.length})
            </button>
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

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-[20px] border border-[#E8EDF3] bg-[#F8FAFC]" />
          ))}
        </div>
      ) : visibleGroups.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center text-sm text-[#8490A0]">
          No countries matched &ldquo;{search}&rdquo;.
        </div>
      ) : (
        <div className="space-y-12">
          {visibleGroups.map((group) => (
            <section key={group.continent} className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E8EDF3] pb-3">
                <h2 className="text-xl font-semibold tracking-tight text-[#171B26]">
                  {group.continent}
                </h2>
                <p className="text-xs font-medium text-[#8490A0] tabular-nums">
                  {group.countries.length} countries · {group.totalStations.toLocaleString()} live stations
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {group.countries.map((country) => {
                  const { region } = getCountryRegion(country.iso3166_1);
                  const slugOrCode = getFeaturedCountryByIso(country.iso3166_1)?.slug ?? country.iso3166_1;
                  return (
                    <Link
                      key={country.iso3166_1}
                      to={`/countries/${slugOrCode}`}
                      className="glass-card group flex items-center justify-between rounded-[20px] p-4"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <CountryFlag code={country.iso3166_1} label={country.name} size="md" />
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold text-[#171B26]">
                            {country.name}
                          </h3>
                          <p className="truncate text-xs text-[#8490A0] tabular-nums">
                            {region} · {country.stationCount.toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#8490A0]/60 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600" />
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
