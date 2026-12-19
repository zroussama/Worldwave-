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
    <header className="sticky top-0 z-40 border-b border-slate-400/12 bg-[#050814]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Brand wordmark */}
        <NavLink
          to="/"
          className="group inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap text-base font-semibold tracking-tight text-white focus-visible:outline-2 focus-visible:outline-blue-400"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 shadow-[0_0_20px_rgba(59,130,246,0.35)] transition-transform duration-200 group-hover:scale-105">
            <Globe2 className="h-4 w-4 text-white" />
          </span>
          <span className="bg-gradient-to-r from-white via-slate-100 to-blue-200 bg-clip-text text-transparent">
            WorldWave
          </span>
        </NavLink>

        {/* Navigation links */}
        <nav aria-label="Main navigation" className="hidden items-center gap-7 md:flex">
          {NAV_ITEMS.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `relative shrink-0 whitespace-nowrap py-5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-blue-400 ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {label}
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-blue-400 via-cyan-400 to-violet-400" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Global station search */}
        <form onSubmit={handleQuickSearch} className="relative w-44 shrink-0 sm:w-60">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="Search stations"
            aria-label="Search radio stations"
            className="w-full rounded-full border border-slate-400/15 bg-slate-900/65 py-1.5 pl-9 pr-3.5 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-blue-400/50 focus:bg-slate-900/90 focus:outline-none"
          />
        </form>
      </div>

      {/* Compact mobile nav bar */}
      <nav
        aria-label="Mobile navigation"
        className="flex items-center justify-between gap-3 overflow-x-auto border-t border-slate-400/10 bg-[#050814]/90 px-4 py-2.5 md:hidden"
      >
        {NAV_ITEMS.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `shrink-0 whitespace-nowrap text-xs font-semibold transition-colors ${
                isActive ? 'text-cyan-300' : 'text-slate-400 hover:text-slate-200'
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
