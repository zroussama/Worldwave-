import 'flag-icons/css/flag-icons.min.css';
import { Globe2 } from 'lucide-react';

interface CountryFlagProps {
  code?: string | null;
  label?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  xs: { width: 16, height: 12, radius: 'rounded-[2px]' },
  sm: { width: 20, height: 15, radius: 'rounded-[3px]' },
  md: { width: 24, height: 18, radius: 'rounded-[3px]' },
  lg: { width: 32, height: 24, radius: 'rounded-[4px]' },
} as const;

export function CountryFlag({ code, label, size = 'sm', className = '' }: CountryFlagProps) {
  const normalized = (code ?? '').trim().toLowerCase();
  const isValidIso2 = /^[a-z]{2}$/.test(normalized);
  const dims = SIZE_MAP[size];

  if (!isValidIso2) {
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center border border-slate-200 bg-slate-100 text-slate-400 ${dims.radius} ${className}`}
        style={{ width: dims.width, height: dims.height }}
        aria-hidden={!label}
        title={label}
      >
        <Globe2 className="h-3 w-3" />
      </span>
    );
  }

  return (
    <span
      className={`fi fi-${normalized} inline-block shrink-0 bg-cover bg-center shadow-[0_0_0_1px_rgba(15,23,42,0.08)] ${dims.radius} ${className}`}
      style={{ width: dims.width, height: dims.height }}
      role={label ? 'img' : undefined}
      aria-label={label ? `${label} flag` : undefined}
      aria-hidden={!label}
      title={label}
    />
  );
}
