import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Search } from 'lucide-react';
import { radioBrowserService } from '../services/radioBrowserService.ts';
import { countryCodeToFlag } from '../data/countryIsoMap.ts';
import type { CountrySummary } from '../types/radio.ts';

export function CountriesPage() {
  const [countries, setCountries] = useState<CountrySummary[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    radioBrowserService
      .getCountries()
      .then((res) => {
        if (!cancelled) setCountries(res);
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
    if (!q) return countries;
    return countries.filter(
      (c) => c.name.toLowerCase().includes(q) || c.iso3166_1.toLowerCase().includes(q),
    );
  }, [countries, search]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Countries</h1>
          <p className="mt-1 text-sm text-slate-500 tabular-nums">
            {countries.length} countries and territories with live public radio streams.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter countries"
            aria-label="Filter countries"
            className="w-full rounded-full border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-slate-50" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-600">
          No countries matched &ldquo;{search}&rdquo;.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((country) => (
            <Link
              key={country.iso3166_1}
              to={`/countries/${country.iso3166_1}`}
              className="group flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white p-4 transition-colors hover:border-blue-400"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="text-2xl leading-none">
                  {countryCodeToFlag(country.iso3166_1)}
                </span>
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold text-slate-900">{country.name}</h2>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {country.stationCount.toLocaleString()} stations
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
