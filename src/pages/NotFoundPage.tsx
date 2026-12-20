import { Link } from 'react-router-dom';
import { Globe2, Home, Radio } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6 lg:px-8">
      <div className="glass-panel rounded-[28px] p-10 sm:p-14">
        <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Radio className="h-7 w-7" />
        </span>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-[#8490A0]">
          Error 404
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#171B26]">
          Signal not found
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#8490A0]">
          That frequency or page doesn&rsquo;t exist on WorldWave. Return home or spin the 3D Earth
          to discover thousands of live broadcasts.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_22px_rgba(37,99,235,0.28)] hover:bg-blue-700"
          >
            <Home className="h-4 w-4" />
            Discover Radio
          </Link>
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 rounded-full border border-[#E8EDF3] bg-white px-5 py-2.5 text-sm font-semibold text-[#171B26] hover:border-blue-500/35"
          >
            <Globe2 className="h-4 w-4" />
            Open 3D Globe
          </Link>
        </div>
      </div>
    </div>
  );
}
