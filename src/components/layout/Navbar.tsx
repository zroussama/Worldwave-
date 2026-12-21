import { useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', label: 'Discover' },
  { to: '/explore', label: 'Explore' },
  { to: '/countries', label: 'Countries' },
  { to: '/genres', label: 'Genres' },
  { to: '/guides', label: 'Guides' },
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
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2.5 px-3 sm:h-16 sm:gap-6 sm:px-6 lg:px-8">
        {/* Brand wordmark */}
        <NavLink
          to="/"
          className="group inline-flex shrink-0 items-center gap-2 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-blue-600 sm:gap-2.5"
        >
          <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-xl border border-[#E8EDF3] bg-white shadow-[0_6px_18px_rgba(23,27,38,0.08)] transition-transform duration-200 group-hover:scale-105 sm:h-9 sm:w-9">
            <img
              src="/worldwave-icon.jpg"
              alt="WorldWave logo"
              className="h-full w-full object-cover"
            />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-[8px] font-semibold uppercase tracking-[0.28em] text-[#8490A0] sm:text-[9px]">
              World
            </span>
            <span className="text-[14px] font-bold tracking-[0.04em] text-[#171B26] sm:text-[15px]">
              Wave
            </span>
          </span>
        </NavLink>

        {/* Desktop navigation links */}
        <nav aria-label="Main navigation" className="hidden items-center gap-5 lg:flex lg:gap-6">
          {NAV_ITEMS.filter((item) => item.to !== '/guides').map(({ to, label }) => (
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

        {/* Global station search — flexible on narrow phones, 16px font prevents iOS zoom */}
        <form
          onSubmit={handleQuickSearch}
          className="relative min-w-0 max-w-[220px] flex-1 sm:w-56 sm:flex-none lg:w-60"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8490A0]" />
          <input
            type="search"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="Search radio…"
            aria-label="Search radio stations"
            className="glass-input h-10 w-full rounded-full pl-9 pr-3 text-base placeholder:text-[#8490A0] sm:h-9 sm:text-sm"
          />
        </form>
      </div>

      {/* Tablet & Mobile horizontal pill navigation with snap scroll & generous tap targets */}
      <nav
        aria-label="Mobile navigation"
        className="no-scrollbar flex snap-x snap-mandatory items-center gap-1.5 overflow-x-auto border-t border-[#E8EDF3]/80 bg-white/86 px-3 py-2 sm:justify-center sm:px-6 lg:hidden"
      >
        {NAV_ITEMS.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `inline-flex min-h-[38px] shrink-0 snap-start items-center whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition-all sm:min-h-[34px] ${
                isActive
                  ? 'bg-blue-600 text-white shadow-[0_4px_12px_rgba(37,99,235,0.24)]'
                  : 'text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#171B26]'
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
