import type { Platform, TimeClass } from "./types";

export const PLATFORM_LABEL: Record<Platform, string> = {
  chesscom: "Chess.com",
  lichess: "Lichess",
};

export const TIME_CLASS_LABEL: Record<TimeClass, string> = {
  bullet: "Bullet",
  blitz: "Blitz",
  rapid: "Rapid",
  daily: "Daily",
  classical: "Classical",
  other: "Other",
};

/** Series colors — validated to stay distinct on the dark surface. */
export const TIME_CLASS_COLOR: Record<string, string> = {
  bullet: "#22d3ee",
  blitz: "#facc15",
  rapid: "#34d399",
  daily: "#60a5fa",
  classical: "#a78bfa",
  other: "#94a3b8",
  puzzle: "#f472b6",
  puzzle_rush: "#fb7185",
  tactics: "#f472b6",
};

export const RESULT_COLOR = {
  win: "#4ade80",
  draw: "#94a3b8",
  loss: "#f87171",
} as const;

export function flagEmoji(code?: string) {
  if (!code || !/^[A-Z]{2}$/.test(code)) return "";
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

export function countryName(code?: string) {
  if (!code) return undefined;
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code);
  } catch {
    return undefined;
  }
}

export function fmtNum(n?: number) {
  if (n == null || Number.isNaN(n)) return "—";
  return n.toLocaleString("en-US");
}

export function fmtPct(n: number, digits = 0) {
  if (!Number.isFinite(n)) return "—";
  return `${(n * 100).toFixed(digits)}%`;
}

export function fmtDate(t?: number, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }) {
  if (!t) return "—";
  return new Date(t).toLocaleDateString("en-US", opts);
}

export function timeAgo(t?: number) {
  if (!t) return "—";
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return "just now";
  const units: [number, string][] = [
    [60, "minute"],
    [3600, "hour"],
    [86400, "day"],
    [604800, "week"],
    [2629800, "month"],
    [31557600, "year"],
  ];
  let unit = units[0];
  for (const u of units) if (s >= u[0]) unit = u;
  const v = Math.floor(s / unit[0]);
  return `${v} ${unit[1]}${v === 1 ? "" : "s"} ago`;
}

export function fmtDuration(seconds?: number) {
  if (!seconds) return "—";
  const h = Math.floor(seconds / 3600);
  if (h >= 24) return `${Math.floor(h / 24)}d ${h % 24}h`;
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${m}m`;
}

export function fmtTimeControl(tc: string) {
  if (tc.includes("/")) {
    const days = Number(tc.split("/")[1]) / 86400;
    return `${days} day${days === 1 ? "" : "s"}/move`;
  }
  const [base, inc] = tc.split("+").map(Number);
  if (Number.isNaN(base)) return tc;
  const b = base >= 60 ? `${base / 60}` : `${base}s`;
  return inc ? `${b}+${inc}` : `${b} min`;
}

export function signed(n?: number) {
  if (n == null) return "";
  return n > 0 ? `+${n}` : `${n}`;
}
