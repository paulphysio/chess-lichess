import type { Platform } from "@/lib/types";

/** Neutral platform glyphs (not the sites' logos). */
export function PlatformIcon({ platform, className = "h-4 w-4" }: { platform: Platform; className?: string }) {
  if (platform === "chesscom")
    return (
      <svg viewBox="0 0 16 16" className={className} aria-hidden>
        <rect width="16" height="16" rx="4" fill="#5d9948" />
        <path d="M8 3.2a1.9 1.9 0 0 1 1.2 3.4l1.1 3.9H5.7l1.1-3.9A1.9 1.9 0 0 1 8 3.2Z M4.8 11.4h6.4v1.6H4.8z" fill="#fff" />
      </svg>
    );
  return (
    <svg viewBox="0 0 16 16" className={className} aria-hidden>
      <rect width="16" height="16" rx="4" fill="#e9eaec" />
      <path d="M5 12.6 6.4 8 4.6 6.6 7.8 3.4l1.6.4 2.2 2.6-.8 1.2-1.6-.6-1 1.4 1.6 4.2Z" fill="#111" />
    </svg>
  );
}
