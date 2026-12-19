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
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-400/12 pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Countries by Continent</h1>
          <p className="mt-1 text-sm text-slate-400 tabular-nums">
            {countries.length} countries and territories organized across Africa, Europe, Asia, the Americas, and Oceania.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter country or region"
            aria-label="Filter countries"
            className="w-full rounded-full border border-slate-400/15 bg-[#0b132b]/80 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400/50 focus:bg-[#0e1836] focus:outline-none"
          />
        </div>
      </div>

      {/* Continent filter tabs */}
      {!loading && allGroups.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedContinent('All')}
            className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
              selectedContinent === 'All'
                ? 'border-cyan-400/60 bg-cyan-400/15 text-cyan-200'
                : 'border-slate-400/15 bg-slate-900/50 text-slate-300 hover:border-slate-400/35 hover:text-white'
            }`}
          >
            All Continents ({filtered.length})
          </button>
          {allGroups.map((group) => (
            <button
              key={group.continent}
              type="button"
              onClick={() => setSelectedContinent(group.continent)}
              className={`whitespace-nowrap rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors tabular-nums ${
                selectedContinent === group.continent
                  ? 'border-cyan-400/60 bg-cyan-400/15 text-cyan-200'
                  : 'border-slate-400/15 bg-slate-900/50 text-slate-300 hover:border-slate-400/35 hover:text-white'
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
          className="rounded-xl border border-rose-500/30 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl border border-slate-400/10 bg-[#0b132b]/50" />
          ))}
        </div>
      ) : visibleGroups.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-sm text-slate-400">
          No countries matched &ldquo;{search}&rdquo;.
        </div>
      ) : (
        <div className="space-y-12">
          {visibleGroups.map((group) => (
            <section key={group.continent} className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-400/10 pb-3">
                <h2 className="text-xl font-semibold tracking-tight text-white">
                  {group.continent}
                </h2>
                <p className="text-xs font-medium text-slate-400 tabular-nums">
                  {group.countries.length} countries · {group.totalStations.toLocaleString()} live stations
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {group.countries.map((country) => {
                  const { region } = getCountryRegion(country.iso3166_1);
                  return (
                    <Link
                      key={country.iso3166_1}
                      to={`/countries/${country.iso3166_1}`}
                      className="glass-card group flex items-center justify-between rounded-2xl p-4"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <CountryFlag code={country.iso3166_1} label={country.name} size="md" />
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold text-white">
                            {country.name}
                          </h3>
                          <p className="truncate text-xs text-slate-400 tabular-nums">
                            {region} · {country.stationCount.toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-cyan-300" />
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
