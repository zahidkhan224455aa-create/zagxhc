import { useId } from 'react';

interface LogoProps {
  size?: number;
  className?: string;
  /** Add a soft glow ring behind the tile (used on the welcome screen). */
  glow?: boolean;
}

export function LogoMark({ size = 36, className, glow = false }: LogoProps) {
  const id = useId().replace(/:/g, '');
  const gradId = `bk-grad-${id}`;
  const glowId = `bk-glow-${id}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="Bakhte AI"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6c5ce7" />
          <stop offset="50%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#06b6d4" />
        </linearGradient>
        {glow && (
          <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
          </radialGradient>
        )}
      </defs>
      {glow && <circle cx="32" cy="32" r="32" fill={`url(#${glowId})`} />}
      <rect width="64" height="64" rx="18" fill={`url(#${gradId})`} />
      <path
        d="M31 11c2.1 10.4 7.2 15.5 17.6 17.6C38.2 30.7 33.1 35.8 31 46.2 28.9 35.8 23.8 30.7 13.4 28.6 23.8 26.5 28.9 21.4 31 11Z"
        fill="#ffffff"
      />
      <circle cx="47" cy="16.5" r="3.4" fill="#ffffff" opacity="0.92" />
      <circle cx="17" cy="46" r="2.3" fill="#ffffff" opacity="0.72" />
    </svg>
  );
}

interface WordmarkProps {
  size?: 'sm' | 'md' | 'lg';
  showNative?: boolean;
}

export function Wordmark({ size = 'md', showNative = true }: WordmarkProps) {
  return (
    <span className={`wordmark wordmark-${size}`}>
      <span className="wordmark-latin">
        Bakhte<span className="wordmark-ai">AI</span>
      </span>
      {showNative && <span className="wordmark-native" lang="ps" dir="rtl">بختی</span>}
    </span>
  );
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="brand">
      <LogoMark size={compact ? 34 : 40} className="brand-mark" />
      <div className="brand-text">
        <Wordmark size={compact ? 'sm' : 'md'} />
        {!compact && <span className="brand-sub">بختی · Bakhte AI</span>}
      </div>
    </div>
  );
}
