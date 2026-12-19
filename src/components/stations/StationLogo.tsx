import { useState } from 'react';
import { Radio } from 'lucide-react';

interface StationLogoProps {
  src?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'h-10 w-10 rounded-lg',
  md: 'h-12 w-12 rounded-xl',
  lg: 'h-14 w-14 rounded-xl',
} as const;

export function StationLogo({ src, name, size = 'md' }: StationLogoProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} flex shrink-0 items-center justify-center border border-slate-200 bg-slate-50 text-slate-400`}
        aria-hidden="true"
      >
        <Radio className="h-5 w-5" />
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
      className={`${SIZE_CLASSES[size]} shrink-0 border border-slate-200/80 bg-white object-cover`}
    />
  );
}
