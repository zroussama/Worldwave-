import { useCallback, useEffect, useState } from 'react';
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
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAudioPlayer } from '../../hooks/useAudioPlayer.ts';
import { useFavorites } from '../../hooks/useFavorites.ts';
import { audioPlayerService } from '../../services/audioPlayerService.ts';
import { radioBrowserService } from '../../services/radioBrowserService.ts';
import { getCountryRegion } from '../../data/continents.ts';
import { StationLogo } from '../stations/StationLogo.tsx';
import { CountryFlag } from '../ui/CountryFlag.tsx';
import type { Station } from '../../types/radio.ts';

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
    <div className={`flex items-center ${containerHeight}`} aria-hidden="true">
      {bars.map((scale, i) => (
        <span
          key={i}
          className={`${barWidth} h-full rounded-full transition-opacity duration-200 ${
            playing
              ? 'ww-wave-bar bg-gradient-to-t from-blue-600 via-cyan-500 to-violet-500 opacity-95'
              : 'ww-wave-paused bg-[#8490A0]/40 opacity-60'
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
  const [showSimilar, setShowSimilar] = useState(false);
  const [showMobileVolume, setShowMobileVolume] = useState(false);
  const [similarStations, setSimilarStations] = useState<Station[]>([]);
  const [loadingSimilar, setLoadingSimilar] = useState(false);
  const [similarError, setSimilarError] = useState<string | null>(null);

  const currentStation = player.currentStation;
  const currentUuid = currentStation?.stationuuid ?? null;

  const fetchSimilar = useCallback(async (station: Station) => {
    setLoadingSimilar(true);
    setSimilarError(null);
    try {
      const list = await radioBrowserService.getSimilarStations(station, 10);
      setSimilarStations(list);
    } catch (err) {
      setSimilarError(err instanceof Error ? err.message : 'Unable to load suggestions.');
    } finally {
      setLoadingSimilar(false);
    }
  }, []);

  useEffect(() => {
    if (!currentStation) {
      setExpanded(false);
      setShowSimilar(false);
      setShowMobileVolume(false);
      setSimilarStations([]);
      return;
    }
    if (showSimilar) {
      void fetchSimilar(currentStation);
    }
  }, [currentUuid, showSimilar, currentStation, fetchSimilar]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showSimilar) {
          setShowSimilar(false);
          return;
        }
        if (showMobileVolume) {
          setShowMobileVolume(false);
          return;
        }
        if (expanded) {
          setExpanded(false);
          return;
        }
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
      if (!currentStation) return;

      if (e.code === 'Space') {
        e.preventDefault();
        void audioPlayerService.togglePlayPause();
      } else if (e.key.toLowerCase() === 'm') {
        audioPlayerService.toggleMute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentStation, expanded, showSimilar, showMobileVolume]);

  useEffect(() => {
    if (!expanded) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [expanded]);

  if (!currentStation) {
    return (
      <div className="pointer-events-none fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom))] left-3 right-3 z-50 mx-auto max-w-7xl sm:bottom-[calc(1rem+env(safe-area-inset-bottom))] sm:left-6 sm:right-6">
        <footer className="pointer-events-auto flex min-h-[48px] items-center justify-between gap-2 rounded-2xl border border-white/90 bg-white/82 px-4 py-2 text-xs text-[#8490A0] shadow-[0_12px_36px_rgba(23,27,38,0.08)] backdrop-blur-2xl sm:h-13 sm:px-5">
          <span className="truncate">Select any station to begin live streaming.</span>
          <span className="hidden shrink-0 text-[#8490A0]/80 sm:inline">One planet. Thousands of voices.</span>
        </footer>
      </div>
    );
  }

  const station = currentStation;
  const fav = isFavorite(station.stationuuid);
  const hasQueueNav = player.queue.length > 1;
  const isPlaying = player.status === 'playing';
  const { region } = getCountryRegion(station.countryCode);

  const effectiveVolume = player.muted ? 0 : player.volume;
  const volPercent = Math.round(effectiveVolume * 100);
  const sliderTrackStyle = {
    background: `linear-gradient(to right, #2563eb 0%, #2563eb ${volPercent}%, #dbe4ef ${volPercent}%, #dbe4ef 100%)`,
  };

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

  const handlePlaySimilar = (item: Station) => {
    if (player.currentStation?.stationuuid === item.stationuuid) {
      void audioPlayerService.togglePlayPause();
      return;
    }
    void audioPlayerService.playStation(item, [station, ...similarStations]);
  };

  const primaryTag = station.tags[0];

  const renderSimilarPanel = (isFullscreen: boolean) => (
    <div
      role="region"
      aria-label="Similar station suggestions"
      className={`pointer-events-auto overflow-hidden rounded-[24px] border border-white/95 bg-white/92 shadow-[0_24px_64px_rgba(23,27,38,0.16),0_4px_16px_rgba(23,27,38,0.06)] backdrop-blur-3xl ${
        isFullscreen
          ? 'fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-3 right-3 z-[80] flex max-h-[62vh] flex-col sm:bottom-6 sm:left-auto sm:right-6 sm:w-full sm:max-w-sm sm:max-h-[68vh]'
          : 'mb-3 ml-auto flex max-h-[52vh] w-full flex-col sm:max-w-md sm:max-h-[55vh]'
      }`}
    >
      <div className="flex items-center justify-between border-b border-[#E8EDF3] px-4 py-3.5">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#171B26]">
            <Sparkles className="h-4 w-4 text-blue-600" />
            <span>Similar &amp; Suggested</span>
          </h3>
          <p className="mt-0.5 truncate text-xs text-[#8490A0]">
            {primaryTag
              ? `Matching ${primaryTag} · ${station.country}`
              : `More stations like ${station.name}`}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            disabled={loadingSimilar}
            onClick={() => void fetchSimilar(station)}
            aria-label="Refresh similar stations"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#8490A0] transition-colors hover:bg-[#F1F5F9] hover:text-[#171B26] disabled:opacity-40"
          >
            <RotateCw className={`h-3.5 w-3.5 ${loadingSimilar ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setShowSimilar(false)}
            aria-label="Close suggestions panel"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#8490A0] transition-colors hover:bg-[#F1F5F9] hover:text-[#171B26]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5">
        {loadingSimilar && similarStations.length === 0 ? (
          <div className="flex h-36 items-center justify-center text-xs text-[#8490A0]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-blue-600" />
            Finding similar broadcasts…
          </div>
        ) : similarError ? (
          <div className="rounded-xl bg-rose-50 px-3 py-4 text-center text-xs text-rose-700">
            {similarError}
          </div>
        ) : similarStations.length === 0 ? (
          <div className="px-3 py-8 text-center text-xs text-[#8490A0]">
            No similar stations found right now.
          </div>
        ) : (
          <div className="space-y-1.5">
            {similarStations.map((item) => {
              const itemFav = isFavorite(item.stationuuid);
              const itemCurrent = player.currentStation?.stationuuid === item.stationuuid;
              return (
                <div
                  key={item.stationuuid}
                  className={`flex items-center justify-between gap-2.5 rounded-2xl border p-2.5 transition-all ${
                    itemCurrent
                      ? 'border-blue-500/35 bg-blue-50/55'
                      : 'border-transparent bg-[#F8FAFC]/80 hover:border-[#E8EDF3] hover:bg-white hover:shadow-sm'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handlePlaySimilar(item)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <div className="relative shrink-0">
                      <StationLogo
                        src={item.favicon}
                        name={item.name}
                        countryCode={item.countryCode}
                        country={item.country}
                        size="sm"
                      />
                      <span
                        className={`absolute -bottom-1 -right-1 flex h-4.5 w-4.5 items-center justify-center rounded-full border border-white shadow-sm ${
                          itemCurrent && isPlaying
                            ? 'bg-blue-600 text-white'
                            : 'bg-[#171B26] text-white'
                        }`}
                      >
                        {itemCurrent && isPlaying ? (
                          <Pause className="h-2.5 w-2.5 fill-current" />
                        ) : (
                          <Play className="ml-0.5 h-2.5 w-2.5 fill-current" />
                        )}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[#171B26]">{item.name}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-[#8490A0]">
                        <CountryFlag code={item.countryCode} label={item.country} size="xs" />
                        <span className="truncate">
                          {item.country}
                          {item.tags[0] ? ` · ${item.tags[0]}` : ''}
                        </span>
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleFavorite(item)}
                    aria-label={itemFav ? 'Remove from favorites' : 'Save to favorites'}
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                      itemFav
                        ? 'bg-blue-50 text-blue-600'
                        : 'text-[#8490A0] hover:bg-[#F1F5F9] hover:text-[#171B26]'
                    }`}
                  >
                    <Heart className={`h-3.5 w-3.5 ${itemFav ? 'fill-current' : ''}`} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* White Glassmorphism Full-Screen Listening Mode */}
      {expanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Full-screen player for ${station.name}`}
          className="fixed inset-0 z-[70] flex flex-col justify-between overflow-y-auto bg-white/94 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur-3xl sm:px-10 sm:py-8"
        >
          <div
            className="pointer-events-none fixed inset-0 -z-10"
            style={{
              background:
                'radial-gradient(circle at 24% 20%, rgba(59,130,246,0.14), transparent 52%), radial-gradient(circle at 78% 76%, rgba(124,58,237,0.12), transparent 55%), radial-gradient(circle at 70% 18%, rgba(6,182,212,0.10), transparent 48%)',
            }}
          />

          <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {isPlaying && (
                <span className="relative flex h-2.5 w-2.5">
                  <span className="ww-live-pulse absolute inline-flex h-full w-full rounded-full bg-blue-500 opacity-65" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-blue-600" />
                </span>
              )}
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8490A0]">
                {statusLabel || 'Now Playing'}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSimilar((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold shadow-sm transition-all ${
                  showSimilar
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-[#E8EDF3] bg-white/85 text-[#171B26] hover:border-blue-500/35 hover:bg-white'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Similar
              </button>

              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Exit full-screen listening mode"
                className="inline-flex items-center gap-2 rounded-full border border-[#E8EDF3] bg-white/85 px-4 py-2 text-xs font-semibold text-[#171B26] shadow-sm transition-all hover:border-blue-500/35 hover:bg-white"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                Close
              </button>
            </div>
          </div>

          <div className="mx-auto flex w-full max-w-2xl flex-col items-center py-4 text-center sm:py-8">
            <div className="relative">
              {isPlaying && (
                <div className="pointer-events-none absolute -inset-4 rounded-[36px] bg-gradient-to-tr from-blue-500/20 via-cyan-400/18 to-violet-500/20 blur-2xl sm:-inset-5 sm:rounded-[40px]" />
              )}
              <div className="relative rounded-[24px] shadow-[0_24px_64px_rgba(23,27,38,0.14)] sm:rounded-[28px]">
                <StationLogo
                  src={station.favicon}
                  name={station.name}
                  countryCode={station.countryCode}
                  country={station.country}
                  size="xl"
                />
              </div>
            </div>

            <h2 className="mt-5 text-balance text-2xl font-bold tracking-tight text-[#171B26] sm:mt-8 sm:text-4xl">
              {station.name}
            </h2>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm text-[#8490A0]">
              <CountryFlag code={station.countryCode} label={station.country} size="md" />
              <span className="font-semibold text-[#171B26]">{locationText}</span>
            </div>

            <p className="mt-2 text-xs text-[#8490A0] tabular-nums">
              {metaLine.join(' · ')}
            </p>

            {station.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {station.tags.slice(0, 5).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-xl border border-[#E8EDF3] bg-white/80 px-2.5 py-1 text-xs font-medium text-[#171B26] shadow-xs"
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
              <p className="mt-4 flex items-center gap-1.5 text-sm font-medium text-rose-600">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{player.errorMessage}</span>
              </p>
            )}
          </div>

          <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-4 pb-2 sm:gap-6">
            <div className="flex w-full max-w-sm items-center justify-center gap-2.5 sm:gap-6">
              <button
                type="button"
                onClick={() => toggleFavorite(station)}
                aria-label={fav ? 'Remove from favorites' : 'Save to favorites'}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-all sm:h-12 sm:w-12 ${
                  fav
                    ? 'border-blue-500/35 bg-blue-50 text-blue-600 shadow-sm'
                    : 'border-[#E8EDF3] bg-white/85 text-[#8490A0] hover:border-blue-500/25 hover:text-[#171B26]'
                }`}
              >
                <Heart className={`h-5 w-5 ${fav ? 'fill-current' : ''}`} />
              </button>

              <button
                type="button"
                disabled={!hasQueueNav}
                onClick={() => void audioPlayerService.previous()}
                aria-label="Previous station"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#171B26] transition-colors hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-30 sm:h-12 sm:w-12"
              >
                <SkipBack className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={() => void audioPlayerService.togglePlayPause()}
                aria-label={isPlaying ? 'Pause playback' : 'Play station'}
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 via-blue-500 to-violet-500 text-white shadow-[0_14px_38px_rgba(37,99,235,0.38)] transition-transform hover:scale-105 active:scale-95 sm:h-16 sm:w-16"
              >
                {player.status === 'loading' ? (
                  <Loader2 className="h-6 w-6 animate-spin sm:h-7 sm:w-7" />
                ) : isPlaying ? (
                  <Pause className="h-6 w-6 fill-current sm:h-7 sm:w-7" />
                ) : (
                  <Play className="ml-0.5 h-6 w-6 fill-current sm:h-7 sm:w-7" />
                )}
              </button>

              <button
                type="button"
                disabled={!hasQueueNav}
                onClick={() => void audioPlayerService.next()}
                aria-label="Next station"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#171B26] transition-colors hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-30 sm:h-12 sm:w-12"
              >
                <SkipForward className="h-5 w-5" />
              </button>

              {player.status === 'error' ? (
                <button
                  type="button"
                  onClick={() => void audioPlayerService.retry()}
                  aria-label="Retry stream"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#E8EDF3] bg-white text-[#171B26] shadow-sm hover:border-blue-500/35 sm:h-12 sm:w-12"
                >
                  <RotateCw className="h-5 w-5" />
                </button>
              ) : (
                <div className="h-11 w-11 shrink-0 sm:h-12 sm:w-12" aria-hidden="true" />
              )}
            </div>

            <div className="flex w-full max-w-xs items-center gap-3">
              <button
                type="button"
                onClick={() => audioPlayerService.toggleMute()}
                aria-label={player.muted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#171B26] hover:bg-[#F1F5F9]"
              >
                {player.muted || player.volume === 0 ? (
                  <VolumeX className="h-4.5 w-4.5" />
                ) : (
                  <Volume2 className="h-4.5 w-4.5" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={effectiveVolume}
                onChange={(e) => audioPlayerService.setVolume(Number(e.target.value))}
                aria-label="Volume"
                style={sliderTrackStyle}
                className="rw-slider flex-1"
              />
              <span className="w-8 text-right text-xs font-medium text-[#8490A0] tabular-nums">
                {volPercent}%
              </span>
            </div>
          </div>

          {showSimilar && renderSimilarPanel(true)}
        </div>
      )}

      {/* Floating White Glassmorphism Bottom Player + Suggestions Drawer */}
      <div className="pointer-events-none fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom))] left-2.5 right-2.5 z-50 mx-auto max-w-7xl sm:bottom-[calc(1rem+env(safe-area-inset-bottom))] sm:left-6 sm:right-6">
        {!expanded && showSimilar && renderSimilarPanel(false)}

        {/* Compact mobile volume popover */}
        {!expanded && showMobileVolume && (
          <div className="pointer-events-auto mb-2.5 ml-auto flex w-full max-w-[230px] items-center gap-2.5 rounded-2xl border border-white/95 bg-white/94 px-3.5 py-2.5 shadow-[0_14px_40px_rgba(23,27,38,0.16)] backdrop-blur-2xl sm:hidden">
            <button
              type="button"
              onClick={() => audioPlayerService.toggleMute()}
              aria-label={player.muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#171B26]"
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
              value={effectiveVolume}
              onChange={(e) => audioPlayerService.setVolume(Number(e.target.value))}
              aria-label="Volume"
              style={sliderTrackStyle}
              className="rw-slider flex-1"
            />
            <span className="w-7 text-right text-[11px] font-medium text-[#8490A0] tabular-nums">
              {volPercent}%
            </span>
          </div>
        )}

        <footer
          aria-label="Audio player"
          className="pointer-events-auto rounded-[20px] border border-white/95 bg-white/86 shadow-[0_20px_60px_rgba(23,27,38,0.12),0_4px_16px_rgba(23,27,38,0.05),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-2xl sm:rounded-[22px]"
        >
          <div className="flex min-h-[68px] items-center justify-between gap-1.5 px-2.5 py-2 sm:min-h-[76px] sm:gap-3 sm:px-5 sm:py-2.5">
            {/* Station Artwork & Metadata — tapping opens full-screen player on mobile & desktop */}
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label="Open full-screen listening mode"
              className="group flex min-w-0 flex-1 items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-blue-600 sm:gap-3"
            >
              <div className="relative shrink-0 rounded-xl">
                <StationLogo
                  src={station.favicon}
                  name={station.name}
                  countryCode={station.countryCode}
                  country={station.country}
                  size="sm"
                />
                <span className="absolute inset-0 hidden items-center justify-center rounded-xl bg-[#171B26]/45 opacity-0 transition-opacity group-hover:opacity-100 sm:flex">
                  <Maximize2 className="h-3.5 w-3.5 text-white" />
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-[13px] font-semibold text-[#171B26] sm:text-sm">{station.name}</p>
                  <div className="hidden shrink-0 lg:flex">
                    <AudioWaveform playing={isPlaying} variant="compact" />
                  </div>
                </div>
                <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-[#8490A0] sm:text-xs">
                  <CountryFlag code={station.countryCode} label={station.country} size="xs" />
                  <span className="truncate">{subtitleParts.join(' · ')}</span>
                </p>
                {player.status === 'error' && player.errorMessage && (
                  <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] font-medium text-rose-600">
                    <AlertCircle className="h-3 w-3 shrink-0" />
                    <span className="truncate">{player.errorMessage}</span>
                  </p>
                )}
              </div>
            </button>

            {/* Transport Controls */}
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <button
                type="button"
                disabled={!hasQueueNav}
                onClick={() => void audioPlayerService.previous()}
                aria-label="Previous station"
                className="hidden h-9 w-9 items-center justify-center rounded-full text-[#171B26] transition-colors hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-30 sm:flex"
              >
                <SkipBack className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => void audioPlayerService.togglePlayPause()}
                aria-label={isPlaying ? 'Pause playback' : 'Play station'}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-violet-500 text-white shadow-[0_8px_22px_rgba(37,99,235,0.34)] transition-transform hover:scale-105 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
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
                className="hidden h-9 w-9 items-center justify-center rounded-full text-[#171B26] transition-colors hover:bg-[#F1F5F9] disabled:cursor-not-allowed disabled:opacity-30 sm:flex"
              >
                <SkipForward className="h-4 w-4" />
              </button>

              {player.status === 'error' && (
                <button
                  type="button"
                  onClick={() => void audioPlayerService.retry()}
                  aria-label="Retry stream"
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-[#E8EDF3] bg-white px-3 py-1.5 text-xs font-semibold text-[#171B26] shadow-sm hover:border-blue-500/35"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  Retry
                </button>
              )}
            </div>

            {/* Similar Suggestions, Favorite, Always-Visible Volume Slider & Full-Screen Toggle */}
            <div className="flex shrink-0 items-center justify-end gap-1 sm:flex-1 sm:gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowMobileVolume(false);
                  setShowSimilar((prev) => !prev);
                }}
                aria-label="Show similar station suggestions"
                aria-expanded={showSimilar}
                className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold transition-all focus-visible:outline-2 focus-visible:outline-blue-600 lg:px-3 ${
                  showSimilar
                    ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                    : 'border-[#E8EDF3] bg-[#F8FAFC] text-[#171B26] hover:border-blue-500/35 hover:bg-white'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Similar</span>
              </button>

              <button
                type="button"
                onClick={() => toggleFavorite(station)}
                aria-label={fav ? 'Remove from favorites' : 'Save to favorites'}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  fav
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-[#8490A0] hover:bg-[#F1F5F9] hover:text-[#171B26]'
                }`}
              >
                <Heart className={`h-4 w-4 ${fav ? 'fill-current' : ''}`} />
              </button>

              {/* Always-visible Volume Slider on sm+ screens */}
              <div className="hidden shrink-0 items-center gap-2 rounded-full border border-[#E8EDF3]/90 bg-[#F8FAFC]/90 px-2.5 py-1.5 sm:flex">
                <button
                  type="button"
                  onClick={() => audioPlayerService.toggleMute()}
                  aria-label={player.muted ? 'Unmute audio' : 'Mute audio'}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#171B26] hover:bg-white"
                >
                  {player.muted || player.volume === 0 ? (
                    <VolumeX className="h-4 w-4 text-rose-500" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={effectiveVolume}
                  onChange={(e) => audioPlayerService.setVolume(Number(e.target.value))}
                  aria-label="Volume"
                  style={sliderTrackStyle}
                  className="rw-slider w-20 md:w-24"
                />
                <span className="hidden w-7 text-right text-[11px] font-medium text-[#8490A0] tabular-nums xl:inline">
                  {volPercent}%
                </span>
              </div>

              {/* Mobile Volume popover button (<640px) */}
              <button
                type="button"
                onClick={() => {
                  setShowSimilar(false);
                  setShowMobileVolume((prev) => !prev);
                }}
                aria-label="Adjust volume"
                aria-expanded={showMobileVolume}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors sm:hidden ${
                  showMobileVolume
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-[#171B26] hover:bg-[#F1F5F9]'
                }`}
              >
                {player.muted || player.volume === 0 ? (
                  <VolumeX className="h-4 w-4 text-rose-500" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setExpanded(true)}
                aria-label="Expand full-screen player"
                className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#8490A0] transition-colors hover:bg-[#F1F5F9] hover:text-[#171B26] focus-visible:outline-2 focus-visible:outline-blue-600 sm:flex"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
