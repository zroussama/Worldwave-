import { useEffect, useState, type SyntheticEvent } from 'react';
import { Radio } from 'lucide-react';
import {
  getArtworkStatus,
  markArtworkFailed,
  markArtworkLoaded,
  pickFallbackGradient,
  sanitizeArtworkUrl,
} from '../../services/artworkService.ts';
import { CountryFlag } from '../ui/CountryFlag.tsx';

interface StationLogoProps {
  src?: string;
  name: string;
  countryCode?: string | null;
  country?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const SIZE_CLASSES = {
  sm: 'h-10 w-10 rounded-xl',
  md: 'h-12 w-12 rounded-2xl',
  lg: 'h-14 w-14 rounded-2xl',
  xl: 'h-52 w-52 sm:h-64 sm:w-64 rounded-[28px]',
} as const;

const ICON_SIZES = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
  xl: 'h-16 w-16',
} as const;

const FLAG_SIZE: Record<'sm' | 'md' | 'lg' | 'xl', 'xs' | 'sm' | 'md' | 'lg'> = {
  sm: 'xs',
  md: 'xs',
  lg: 'sm',
  xl: 'lg',
};

export function StationLogo({
  src,
  name,
  countryCode,
  country,
  size = 'md',
}: StationLogoProps) {
  const candidateUrl = sanitizeArtworkUrl(src);
  const hasValidCountry = Boolean(countryCode && /^[a-z]{2}$/i.test(countryCode.trim()));

  const [renderState, setRenderState] = useState<'loading' | 'loaded' | 'failed'>(() => {
    if (!candidateUrl) return 'failed';
    const cached = getArtworkStatus(candidateUrl);
    if (cached === 'failed') return 'failed';
    if (cached === 'loaded') return 'loaded';
    return 'loading';
  });

  useEffect(() => {
    if (!candidateUrl) {
      setRenderState('failed');
      return;
    }
    const cached = getArtworkStatus(candidateUrl);
    if (cached === 'failed') {
      setRenderState('failed');
    } else if (cached === 'loaded') {
      setRenderState('loaded');
    } else {
      setRenderState('loading');
    }
  }, [candidateUrl]);

  const handleLoad = (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (!candidateUrl) return;
    // Reject empty or 1x1 tracking pixels so broken/blank images fall back cleanly
    if (img.naturalWidth < 4 || img.naturalHeight < 4) {
      markArtworkFailed(candidateUrl);
      setRenderState('failed');
      return;
    }
    markArtworkLoaded(candidateUrl);
    setRenderState('loaded');
  };

  const handleError = () => {
    if (candidateUrl) {
      markArtworkFailed(candidateUrl);
    }
    setRenderState('failed');
  };

  const gradient = pickFallbackGradient(countryCode || name);
  const showFallback = !candidateUrl || renderState === 'failed';

  return (
    <div
      className={`relative ${SIZE_CLASSES[size]} shrink-0 overflow-hidden border border-[#E8EDF3] bg-gradient-to-br ${gradient} shadow-[0_6px_18px_rgba(23,27,38,0.06)]`}
    >
      {/* Premium white glassmorphism fallback artwork (Priority 3: country-themed, Priority 4: default WorldWave) */}
      <div
        className={`flex h-full w-full items-center justify-center transition-opacity duration-200 ${
          !showFallback && renderState === 'loaded' ? 'opacity-0' : 'opacity-100'
        }`}
        aria-hidden={!showFallback}
      >
        {/* Subtle inner glass highlight */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_28%_22%,rgba(255,255,255,0.92),transparent_62%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_88%,rgba(124,58,237,0.12),transparent_58%)]" />

        {/* Subtle concentric broadcast rings on larger artwork */}
        {(size === 'lg' || size === 'xl') && (
          <>
            <span
              className={`pointer-events-none absolute rounded-full border border-blue-400/18 ${
                size === 'xl' ? 'h-32 w-32' : 'h-10 w-10'
              }`}
            />
            <span
              className={`pointer-events-none absolute rounded-full border border-violet-400/14 ${
                size === 'xl' ? 'h-44 w-44' : 'h-14 w-14'
              }`}
            />
          </>
        )}

        <Radio
          className={`relative ${ICON_SIZES[size]} text-blue-600/80 drop-shadow-[0_1px_2px_rgba(37,99,235,0.14)]`}
          strokeWidth={1.75}
        />

        {hasValidCountry && (
          <span
            className={`absolute flex items-center justify-center rounded-[4px] bg-white/85 p-[2px] shadow-sm backdrop-blur-sm ${
              size === 'xl'
                ? 'bottom-3.5 right-3.5 rounded-md p-1'
                : size === 'lg'
                ? 'bottom-1.5 right-1.5'
                : 'bottom-1 right-1 scale-[0.72] origin-bottom-right'
            }`}
          >
            <CountryFlag code={countryCode} label={country} size={FLAG_SIZE[size]} />
          </span>
        )}
      </div>

      {/* Priority 1: Valid station artwork rendered cleanly on top once loaded */}
      {!showFallback && candidateUrl && (
        <img
          src={candidateUrl}
          alt={`${name} cover artwork`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={handleLoad}
          onError={handleError}
          className={`absolute inset-0 h-full w-full bg-white object-cover transition-opacity duration-200 ${
            renderState === 'loaded' ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
}
