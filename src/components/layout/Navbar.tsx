import { useState, type FormEvent } from 'react';
import { Globe2, Search } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', label: 'Discover' },
  { to: '/explore', label: 'Explore' },
  { to: '/countries', label: 'Countries' },
  { to: '/favorites', label: 'Favorites' },
  { to: '/history', label: 'History' },
] as const;

export function Navbar() {
  const [quickQuery, setQuickQuery] = useState('');
  const navigate = useNavigate();

  const handleQuickSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = quickQuery.trim();
    if (!trimmed) {
      navigate('/');
      return;
    }
    navigate(`/?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <NavLink
          to="/"
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-base font-bold tracking-tight text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          <Globe2 className="h-5 w-5 text-blue-600" />
          <span>RADIO WORLD 3D</span>
        </NavLink>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav aria-label="Main navigation" className="hidden items-center gap-6 md:flex">
          {NAV_ITEMS.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `shrink-0 whitespace-nowrap border-b-2 py-5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  isActive
                    ? 'border-blue-600 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Compact global station search */}
        <form onSubmit={handleQuickSearch} className="relative w-44 shrink-0 sm:w-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="Search stations"
            aria-label="Search radio stations"
            className="w-full rounded-full border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </form>
      </div>

      {/* Compact mobile nav bar */}
      <nav
        aria-label="Mobile navigation"
        className="flex items-center justify-between gap-2 overflow-x-auto border-t border-slate-100 bg-white px-4 py-2 md:hidden"
      >
        {NAV_ITEMS.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `shrink-0 whitespace-nowrap text-xs font-semibold transition-colors ${
                isActive ? 'text-blue-600' : 'text-slate-500'
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
