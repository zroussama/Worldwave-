import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Heart,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAudioPlayer } from '../../hooks/useAudioPlayer.ts';
import { useFavorites } from '../../hooks/useFavorites.ts';
import { audioPlayerService } from '../../services/audioPlayerService.ts';
import { getCountryRegion } from '../../data/continents.ts';
import { StationLogo } from '../stations/StationLogo.tsx';
import { CountryFlag } from '../ui/CountryFlag.tsx';

const WAVE_BARS_COMPACT = [0.65, 1.0, 0.5, 0.85, 0.72, 0.95, 0.48];
const WAVE_BARS_FULL = [
  0.38, 0.62, 0.88, 0.54, 1.0, 0.76, 0.45, 0.92, 0.68, 0.82,
  0.52, 0.96, 0.74, 0.42, 0.86, 0.64, 0.94, 0.58, 0.78, 0.46,
];

function AudioWaveform({
  playing,
  variant = 'compact',
}: {
  playing: boolean;
  variant?: 'compact' | 'full';
}) {
  const bars = variant === 'full' ? WAVE_BARS_FULL : WAVE_BARS_COMPACT;
  const containerHeight = variant === 'full' ? 'h-12 gap-1.5' : 'h-5 gap-[3px]';
  const barWidth = variant === 'full' ? 'w-1.5' : 'w-[3px]';

  return (
    <div
      className={`flex items-center ${containerHeight}`}
      aria-hidden="true"
    >
      {bars.map((scale, i) => (
        <span
          key={i}
          className={`${barWidth} h-full rounded-full transition-opacity duration-200 ${
            playing
              ? 'ww-wave-bar bg-gradient-to-t from-blue-500 via-cyan-300 to-violet-300 opacity-95'
              : 'ww-wave-paused bg-slate-500/45 opacity-60'
          }`}
          style={{
            animationDelay: `${(i * 0.11).toFixed(2)}s`,
            animationDuration: `${(0.85 + (i % 4) * 0.16).toFixed(2)}s`,
            height: `${Math.round(scale * 100)}%`,
          }}
        />
      ))}
    </div>
  );
}

export function PersistentPlayer() {
  const player = useAudioPlayer();
  const { isFavorite, toggleFavorite } = useFavorites();
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!player.currentStation && expanded) {
      setExpanded(false);
    }
  }, [player.currentStation, expanded]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && expanded) {
        setExpanded(false);
        return;
      }

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!player.currentStation) return;

      if (e.code === 'Space') {
        e.preventDefault();
        void audioPlayerService.togglePlayPause();
      } else if (e.key.toLowerCase() === 'm') {
        audioPlayerService.toggleMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [player.currentStation, expanded]);

  // Prevent background page scroll while full-screen listening mode is open
  useEffect(() => {
    if (!expanded) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [expanded]);

  if (!player.currentStation) {
    return (
      <footer className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-400/12 bg-[#070d1f]/88 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 text-xs text-slate-400 sm:px-6 lg:px-8">
          <span>Select any station to begin live streaming.</span>
          <span className="hidden text-slate-500 sm:inline">One planet. Thousands of voices.</span>
        </div>
      </footer>
    );
  }

  const station = player.currentStation;
  const fav = isFavorite(station.stationuuid);
  const hasQueueNav = player.queue.length > 1;
  const isPlaying = player.status === 'playing';
  const { region } = getCountryRegion(station.countryCode);

  const locationText = station.state
    ? `${station.state}, ${station.country}`
    : station.country;

  const statusLabel =
    player.status === 'playing'
      ? 'Live'
      : player.status === 'loading'
      ? 'Connecting'
      : player.status === 'paused'
      ? 'Paused'
      : player.status === 'error'
      ? 'Unavailable'
      : '';

  const subtitleParts: string[] = [locationText];
  if (statusLabel) subtitleParts.push(statusLabel);
  if (player.usingRelay) subtitleParts.push('Relay');

  const metaLine: string[] = [region];
  if (station.codec && station.codec !== 'UNKNOWN') {
    metaLine.push(station.bitrate > 0 ? `${station.codec} ${station.bitrate} kbps` : station.codec);
  }
  if (station.language) metaLine.push(station.language);

  return (
    <>
      {/* Full-Screen Listening Mode */}
      {expanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Full-screen player for ${station.name}`}
          className="fixed inset-0 z-[70] flex flex-col justify-between overflow-y-auto bg-[#040712]/96 px-6 py-6 backdrop-blur-2xl sm:px-10 sm:py-8"
        >
          {/* Ambient blue / violet glow backdrop */}
          <div
            className="pointer-events-none fixed inset-0 -z-10"
            style={{
              background:
                'radial-gradient(circle at 30% 25%, rgba(59,130,246,0.22), transparent 52%), radial-gradient(circle at 75% 70%, rgba(139,92,246,0.20), transparent 55%)',
            }}
          />

          {/* Top Bar */}
          <div className="mx-auto flex w-full max-w-4xl items-center justify-between">
            <div className="flex items-center gap-2.5">
              {isPlaying && (
                <span className="relative flex h-2.5 w-2.5">
                  <span className="ww-live-pulse absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-cyan-400" />
                </span>
              )}
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-300">
                {statusLabel || 'Now Playing'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Exit full-screen listening mode"
              className="inline-flex items-center gap-2 rounded-full border border-slate-400/20 bg-slate-900/70 px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-cyan-400/40 hover:text-white"
            >
              <Minimize2 className="h-3.5 w-3.5" />
              Close
            </button>
          </div>

          {/* Center Artwork, Station Details & Live Waveform */}
          <div className="mx-auto flex w-full max-w-2xl flex-col items-center py-8 text-center">
            <div className="relative">
              {isPlaying && (
                <div className="pointer-events-none absolute -inset-4 rounded-[36px] bg-gradient-to-tr from-blue-500/25 via-cyan-400/20 to-violet-500/25 blur-2xl" />
              )}
              <div className="relative">
                <StationLogo src={station.favicon} name={station.name} size="xl" />
              </div>
            </div>

            <h2 className="mt-8 text-balance text-2xl font-bold tracking-tight text-white sm:text-4xl">
              {station.name}
            </h2>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm text-slate-300">
              <CountryFlag code={station.countryCode} label={station.country} size="md" />
              <span className="font-medium text-white">{locationText}</span>
            </div>

            <p className="mt-2 text-xs text-slate-400 tabular-nums">
              {metaLine.join(' · ')}
            </p>

            {station.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {station.tags.slice(0, 5).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg border border-slate-400/15 bg-slate-900/60 px-2.5 py-1 text-xs text-slate-300"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-8 flex justify-center">
              <AudioWaveform playing={isPlaying} variant="full" />
            </div>

            {player.status === 'error' && player.errorMessage && (
              <p className="mt-4 flex items-center gap-1.5 text-sm font-medium text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{player.errorMessage}</span>
              </p>
            )}
          </div>

          {/* Bottom Full Controls */}
          <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-6 pb-2">
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => toggleFavorite(station)}
                aria-label={fav ? 'Remove from favorites' : 'Save to favorites'}
                className={`flex h-12 w-12 items-center justify-center rounded-full border transition-colors ${
                  fav
                    ? 'border-cyan-400/50 bg-cyan-400/15 text-cyan-300'
                    : 'border-slate-400/20 bg-slate-900/60 text-slate-300 hover:border-slate-300/40 hover:text-white'
                }`}
              >
                <Heart className={`h-5 w-5 ${fav ? 'fill-current' : ''}`} />
              </button>

              <button
                type="button"
                disabled={!hasQueueNav}
                onClick={() => void audioPlayerService.previous()}
                aria-label="Previous station"
                className="flex h-12 w-12 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-slate-800/70 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
              >
                <SkipBack className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => void audioPlayerService.togglePlayPause()}
                aria-label={isPlaying ? 'Pause playback' : 'Play station'}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 via-cyan-400 to-violet-400 text-slate-950 shadow-[0_0_40px_rgba(56,189,248,0.42)] transition-transform hover:scale-105 active:scale-95"
              >
                {player.status === 'loading' ? (
                  <Loader2 className="h-7 w-7 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="h-7 w-7 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-7 w-7 fill-current" />
                )}
              </button>

              <button
                type="button"
                disabled={!hasQueueNav}
                onClick={() => void audioPlayerService.next()}
                aria-label="Next station"
                className="flex h-12 w-12 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-slate-800/70 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
              >
                <SkipForward className="h-5 w-5" />
              </button>

              {player.status === 'error' ? (
                <button
                  type="button"
                  onClick={() => void audioPlayerService.retry()}
                  aria-label="Retry stream"
                  className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-400/20 bg-slate-900/60 text-slate-200 hover:border-cyan-400/50 hover:text-white"
                >
                  <RotateCw className="h-5 w-5" />
                </button>
              ) : (
                <div className="h-12 w-12" aria-hidden="true" />
              )}
            </div>

            <div className="flex w-full max-w-xs items-center gap-3">
              <button
                type="button"
                onClick={() => audioPlayerService.toggleMute()}
                aria-label={player.muted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-300 hover:bg-slate-800/70 hover:text-white"
              >
                {player.muted || player.volume === 0 ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={player.muted ? 0 : player.volume}
                onChange={(e) => audioPlayerService.setVolume(Number(e.target.value))}
                aria-label="Volume"
                className="rw-slider flex-1"
              />
            </div>
          </div>
        </div>
      )}

      {/* Persistent Midnight Glass Bottom Bar */}
      <footer
        aria-label="Audio player"
        className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-400/15 bg-[#070d1f]/86 shadow-[0_-12px_40px_rgba(0,0,0,0.5)] backdrop-blur-2xl"
      >
        <div className="mx-auto flex min-h-[78px] max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
          {/* Station Artwork & Metadata */}
          <div className="flex min-w-0 flex-1 items-center gap-3.5">
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label="Open full-screen listening mode"
              className="group relative shrink-0 rounded-xl focus-visible:outline-2 focus-visible:outline-cyan-400"
            >
              <StationLogo src={station.favicon} name={station.name} size="sm" />
              <span className="absolute inset-0 flex items-center justify-center rounded-xl bg-slate-950/60 opacity-0 transition-opacity group-hover:opacity-100">
                <Maximize2 className="h-3.5 w-3.5 text-white" />
              </span>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-white">{station.name}</p>
                <div className="hidden shrink-0 sm:flex">
                  <AudioWaveform playing={isPlaying} variant="compact" />
                </div>
              </div>
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-400">
                <CountryFlag code={station.countryCode} label={station.country} size="xs" />
                <span className="truncate">{subtitleParts.join(' · ')}</span>
              </p>
              {player.status === 'error' && player.errorMessage && (
                <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] font-medium text-rose-300">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  <span className="truncate">{player.errorMessage}</span>
                </p>
              )}
            </div>
          </div>

          {/* Transport Controls */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              disabled={!hasQueueNav}
              onClick={() => void audioPlayerService.previous()}
              aria-label="Previous station"
              className="hidden h-9 w-9 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-slate-800/80 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 sm:flex"
            >
              <SkipBack className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => void audioPlayerService.togglePlayPause()}
              aria-label={isPlaying ? 'Pause playback' : 'Play station'}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 via-cyan-400 to-violet-400 text-slate-950 shadow-[0_0_24px_rgba(56,189,248,0.38)] transition-transform hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
            >
              {player.status === 'loading' ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-5 w-5 fill-current" />
              ) : (
                <Play className="ml-0.5 h-5 w-5 fill-current" />
              )}
            </button>

            <button
              type="button"
              disabled={!hasQueueNav}
              onClick={() => void audioPlayerService.next()}
              aria-label="Next station"
              className="hidden h-9 w-9 items-center justify-center rounded-full text-slate-300 transition-colors hover:bg-slate-800/80 hover:text-white disabled:cursor-not-allowed disabled:opacity-30 sm:flex"
            >
              <SkipForward className="h-4 w-4" />
            </button>

            {player.status === 'error' && (
              <button
                type="button"
                onClick={() => void audioPlayerService.retry()}
                aria-label="Retry stream"
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-slate-400/20 bg-slate-900/70 px-3 py-1.5 text-xs font-semibold text-slate-100 hover:border-cyan-400/40"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Retry
              </button>
            )}
          </div>

          {/* Favorite, Volume & Full-Screen Toggle */}
          <div className="flex shrink-0 items-center justify-end gap-1.5 sm:flex-1 sm:gap-2.5">
            <button
              type="button"
              onClick={() => toggleFavorite(station)}
              aria-label={fav ? 'Remove from favorites' : 'Save to favorites'}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                fav
                  ? 'bg-cyan-400/15 text-cyan-300'
                  : 'text-slate-400 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <Heart className={`h-4 w-4 ${fav ? 'fill-current' : ''}`} />
            </button>

            <div className="hidden items-center gap-2 md:flex">
              <button
                type="button"
                onClick={() => audioPlayerService.toggleMute()}
                aria-label={player.muted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-800/80 hover:text-white"
              >
                {player.muted || player.volume === 0 ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={player.muted ? 0 : player.volume}
                onChange={(e) => audioPlayerService.setVolume(Number(e.target.value))}
                aria-label="Volume"
                className="rw-slider w-24"
              />
            </div>

            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label="Expand full-screen player"
              className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-800/80 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-400"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
