import { useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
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
    <header className="glass-nav safe-top-pad sticky top-0 z-40">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Brand wordmark */}
        <NavLink
          to="/"
          className="group inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl border border-[#E8EDF3] bg-white shadow-[0_6px_18px_rgba(23,27,38,0.08)] transition-transform duration-200 group-hover:scale-105">
            <img
              src="/worldwave-icon.jpg"
              alt="WorldWave logo"
              className="h-full w-full object-cover"
            />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-[9px] font-semibold uppercase tracking-[0.28em] text-[#8490A0]">
              World
            </span>
            <span className="text-[15px] font-bold tracking-[0.04em] text-[#171B26]">
              Wave
            </span>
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
                `relative shrink-0 whitespace-nowrap py-5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  isActive
                    ? 'text-[#171B26]'
                    : 'text-[#8490A0] hover:text-[#171B26]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {label}
                  {isActive && (
                    <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-blue-600 via-cyan-500 to-violet-500" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Global station search */}
        <form onSubmit={handleQuickSearch} className="relative w-44 shrink-0 sm:w-60">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8490A0]" />
          <input
            type="search"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="Search stations"
            aria-label="Search radio stations"
            className="glass-input w-full rounded-full py-1.5 pl-9 pr-3.5 text-sm placeholder:text-[#8490A0]"
          />
        </form>
      </div>

      {/* Compact mobile nav bar */}
      <nav
        aria-label="Mobile navigation"
        className="flex items-center justify-between gap-3 overflow-x-auto border-t border-[#E8EDF3]/80 bg-white/80 px-4 py-2.5 md:hidden"
      >
        {NAV_ITEMS.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `shrink-0 whitespace-nowrap text-xs font-semibold transition-colors ${
                isActive ? 'text-blue-600' : 'text-[#8490A0] hover:text-[#171B26]'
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
