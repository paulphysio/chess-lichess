export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id="lg-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f7dc9b" />
          <stop offset="1" stopColor="#c48a2e" />
        </linearGradient>
      </defs>
      <rect x="1" y="1" width="30" height="30" rx="9" fill="#14171b" stroke="rgb(255 255 255 / 0.1)" />
      {/* 2x2 board inside a lens */}
      <circle cx="16" cy="16" r="9.5" fill="none" stroke="url(#lg-gold)" strokeWidth="2" />
      <clipPath id="lg-clip">
        <circle cx="16" cy="16" r="7.5" />
      </clipPath>
      <g clipPath="url(#lg-clip)">
        <rect x="8" y="8" width="8" height="8" fill="#e6b450" />
        <rect x="16" y="16" width="8" height="8" fill="#e6b450" />
        <rect x="16" y="8" width="8" height="8" fill="#2a2f36" />
        <rect x="8" y="16" width="8" height="8" fill="#2a2f36" />
      </g>
    </svg>
  );
}
