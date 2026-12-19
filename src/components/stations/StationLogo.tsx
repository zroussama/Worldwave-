import { useState } from 'react';
import { Radio } from 'lucide-react';

interface StationLogoProps {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const SIZE_CLASSES = {
  sm: 'h-10 w-10 rounded-xl',
  md: 'h-12 w-12 rounded-xl',
  lg: 'h-14 w-14 rounded-2xl',
  xl: 'h-48 w-48 sm:h-60 sm:w-60 rounded-3xl',
} as const;

const ICON_SIZES = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
  xl: 'h-16 w-16',
} as const;

export function StationLogo({ src, name, size = 'md' }: StationLogoProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} flex shrink-0 items-center justify-center border border-slate-400/15 bg-gradient-to-br from-slate-800/90 to-slate-900/95 text-blue-300/80 shadow-inner`}
        aria-hidden="true"
      >
        <Radio className={ICON_SIZES[size]} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`${name} logo`}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${SIZE_CLASSES[size]} shrink-0 border border-slate-400/15 bg-slate-900/80 object-cover shadow-md`}
    />
  );
}
