import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;

function I({ children, ...p }: P) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...p}
    >
      {children}
    </svg>
  );
}

export const Search = (p: P) => (
  <I {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </I>
);
export const ArrowRight = (p: P) => (
  <I {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </I>
);
export const Clock = (p: P) => (
  <I {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </I>
);
export const X = (p: P) => (
  <I {...p}>
    <path d="M18 6 6 18M6 6l12 12" />
  </I>
);
export const ChevronLeft = (p: P) => (
  <I {...p}>
    <path d="m15 18-6-6 6-6" />
  </I>
);
export const ChevronRight = (p: P) => (
  <I {...p}>
    <path d="m9 18 6-6-6-6" />
  </I>
);
export const ChevronsLeft = (p: P) => (
  <I {...p}>
    <path d="m11 17-5-5 5-5M18 17l-5-5 5-5" />
  </I>
);
export const ChevronsRight = (p: P) => (
  <I {...p}>
    <path d="m13 17 5-5-5-5M6 17l5-5-5-5" />
  </I>
);
export const ChevronDown = (p: P) => (
  <I {...p}>
    <path d="m6 9 6 6 6-6" />
  </I>
);
export const Play = (p: P) => (
  <I {...p}>
    <path d="M7 4v16l13-8z" fill="currentColor" />
  </I>
);
export const Pause = (p: P) => (
  <I {...p}>
    <path d="M7 4h3v16H7zM14 4h3v16h-3z" fill="currentColor" />
  </I>
);
export const Flip = (p: P) => (
  <I {...p}>
    <path d="M7 4v16M7 20l-3-3M7 20l3-3M17 20V4M17 4l-3 3M17 4l3 3" />
  </I>
);
export const External = (p: P) => (
  <I {...p}>
    <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </I>
);
export const Trophy = (p: P) => (
  <I {...p}>
    <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" />
  </I>
);
export const Flame = (p: P) => (
  <I {...p}>
    <path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.3 1.6 1.2 2.5 2 2.5-1-3 0-6 1-8Z" />
  </I>
);
export const Swords = (p: P) => (
  <I {...p}>
    <path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 6.5 14 2h3v3l-4.5 4.5M5 14l-2 2M7 17l-3 3" />
  </I>
);
export const Users = (p: P) => (
  <I {...p}>
    <circle cx="9" cy="8" r="4" />
    <path d="M2 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6.3" />
  </I>
);
export const Calendar = (p: P) => (
  <I {...p}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4M16 3v4" />
  </I>
);
export const Sparkles = (p: P) => (
  <I {...p}>
    <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" />
  </I>
);
export const Target = (p: P) => (
  <I {...p}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1" fill="currentColor" />
  </I>
);
export const Book = (p: P) => (
  <I {...p}>
    <path d="M4 18V5a2 2 0 0 1 2-2h14v15H6a2 2 0 0 0 0 4h14" />
  </I>
);
export const Activity = (p: P) => (
  <I {...p}>
    <path d="M3 12h4l3-8 4 16 3-8h4" />
  </I>
);
export const Refresh = (p: P) => (
  <I {...p}>
    <path d="M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4" />
  </I>
);
export const Share = (p: P) => (
  <I {...p}>
    <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13" />
  </I>
);
export const Check = (p: P) => (
  <I {...p}>
    <path d="m5 12 5 5L20 7" />
  </I>
);
export const TrendUp = (p: P) => (
  <I {...p}>
    <path d="m3 17 6-6 4 4 8-8M15 7h6v6" />
  </I>
);
export const TrendDown = (p: P) => (
  <I {...p}>
    <path d="m3 7 6 6 4-4 8 8M15 17h6v-6" />
  </I>
);
export const Crosshair = (p: P) => (
  <I {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4" />
  </I>
);
