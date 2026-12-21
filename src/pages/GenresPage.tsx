import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, ChevronRight, Loader2, Music2 } from 'lucide-react';
import { radioBrowserService } from '../services/radioBrowserService.ts';
import { audioPlayerService } from '../services/audioPlayerService.ts';
import { useAudioPlayer } from '../hooks/useAudioPlayer.ts';
import { useFavorites } from '../hooks/useFavorites.ts';
import { GENRE_PAGES, getGenreBySlug } from '../data/seoCatalog.ts';
import { StationCard } from '../components/stations/StationCard.tsx';
import type { Station } from '../types/radio.ts';

export function GenresPage() {
  const { slug } = useParams();
  const activeGenre = slug ? getGenreBySlug(slug) : null;

  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const player = useAudioPlayer();
  const { isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    if (!activeGenre) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    radioBrowserService
      .searchStations({
        tag: activeGenre.tag,
        limit: 24,
        order: 'clickcount',
        reverse: true,
      })
      .then((res) => {
        if (!cancelled) setStations(res.stations);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to load stations.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeGenre]);

  const handlePlay = (station: Station) => {
    if (player.currentStation?.stationuuid === station.stationuuid) {
      void audioPlayerService.togglePlayPause();
      return;
    }
    void audioPlayerService.playStation(station, stations);
  };

  if (!slug) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-10 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#8490A0]">
          <Link to="/" className="hover:text-[#171B26]">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-[#171B26]">Genres</span>
        </nav>

        <header className="max-w-3xl space-y-2 border-b border-[#E8EDF3] pb-5 sm:pb-6">
          <h1 className="text-2xl font-bold tracking-tight text-[#171B26] sm:text-4xl">
            Live Radio Stations by Genre
          </h1>
          <p className="text-sm leading-relaxed text-[#8490A0]">
            Explore curated genre hubs powered by real-time Radio-Browser streams. Listen live from
            jazz clubs, symphony halls, underground electronic collectives, and newsrooms worldwide.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GENRE_PAGES.map((genre) => (
            <Link
              key={genre.slug}
              to={`/genres/${genre.slug}`}
              className="glass-card group flex flex-col justify-between rounded-[24px] p-6"
            >
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                  <Music2 className="h-5 w-5" />
                </span>
                <h2 className="mt-4 text-lg font-semibold text-[#171B26]">{genre.name}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#8490A0]">{genre.description}</p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
                Explore {genre.name} stations
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  if (!activeGenre) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <div className="glass-panel rounded-3xl p-12">
          <h1 className="text-2xl font-bold text-[#171B26]">Genre not found</h1>
          <p className="mt-2 text-sm text-[#8490A0]">
            Explore all available live radio genre hubs on WorldWave.
          </p>
          <Link
            to="/genres"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Browse genres
          </Link>
        </div>
      </div>
    );
  }

  const related = activeGenre.relatedSlugs
    .map((s) => GENRE_PAGES.find((g) => g.slug === s))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:space-y-8 sm:px-6 sm:py-10 lg:px-8">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#8490A0]">
        <Link to="/" className="hover:text-[#171B26]">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to="/genres" className="hover:text-[#171B26]">Genres</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-[#171B26]">{activeGenre.name}</span>
      </nav>

      <header className="max-w-3xl space-y-2 border-b border-[#E8EDF3] pb-5 sm:pb-6">
        <h1 className="text-2xl font-bold tracking-tight text-[#171B26] sm:text-4xl">
          {activeGenre.headline}
        </h1>
        <p className="text-sm leading-relaxed text-[#4B5563]">{activeGenre.intro}</p>
      </header>

      {error && (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex h-48 items-center justify-center text-sm text-[#8490A0]">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-blue-600" />
          Loading {activeGenre.name.toLowerCase()} stations…
        </div>
      ) : stations.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center text-sm text-[#8490A0]">
          No live {activeGenre.name.toLowerCase()} streams available right now.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stations.map((station) => (
            <StationCard
              key={station.stationuuid}
              station={station}
              isCurrent={player.currentStation?.stationuuid === station.stationuuid}
              isPlaying={player.status === 'playing'}
              isLoading={player.status === 'loading'}
              isFavorite={isFavorite(station.stationuuid)}
              onPlay={handlePlay}
              onToggleFavorite={toggleFavorite}
            />
          ))}
        </div>
      )}

      <section className="glass-panel rounded-3xl p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-[#171B26]">Related Genres</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {related.map((genre) => (
            <Link
              key={genre.slug}
              to={`/genres/${genre.slug}`}
              className="glass-card flex items-center justify-between rounded-2xl p-4"
            >
              <div>
                <p className="text-sm font-semibold text-[#171B26]">{genre.name}</p>
                <p className="text-xs text-[#8490A0]">Live worldwide streams</p>
              </div>
              <ArrowRight className="h-4 w-4 text-blue-600" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
