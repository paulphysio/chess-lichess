"use client";

import { useSyncExternalStore } from "react";
import type { Platform } from "./types";

/* Small, defensive localStorage layer with React subscriptions. Everything here is per-device. */

const PREFIX = "chesslens:";
const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; value: unknown }>();

function read<T>(key: string, fallback: T): T {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(PREFIX + key);
  } catch {
    return fallback;
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value: T = fallback;
  if (raw != null) {
    try {
      value = JSON.parse(raw) as T;
    } catch {}
  }
  cache.set(key, { raw, value });
  return value;
}

function write<T>(key: string, value: T) {
  try {
    if (value == null) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key?.startsWith(PREFIX) && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function useStored<T>(key: string, fallback: T): T {
  return useSyncExternalStore(
    subscribe,
    () => read(key, fallback),
    () => fallback,
  );
}

/* ---------- Me ---------- */
export interface Me {
  platform: Platform;
  username: string;
}
export const useMe = () => useStored<Me | null>("me", null);
export const getMe = () => read<Me | null>("me", null);
export const setMe = (me: Me | null) => write("me", me);
export const isMe = (me: Me | null, platform: Platform, username: string) =>
  !!me && me.platform === platform && me.username.toLowerCase() === username.toLowerCase();

/* ---------- Watchlist ---------- */
export const useWatchlist = () => useStored<Me[]>("watch", []);
export function toggleWatch(p: Me) {
  const list = read<Me[]>("watch", []);
  const has = list.some((x) => x.platform === p.platform && x.username.toLowerCase() === p.username.toLowerCase());
  write(
    "watch",
    has ? list.filter((x) => !(x.platform === p.platform && x.username.toLowerCase() === p.username.toLowerCase())) : [p, ...list].slice(0, 30),
  );
}

/* ---------- Recent searches ---------- */
export const useRecent = () => useStored<Me[]>("recent", []);
export function pushRecent(e: Me) {
  const list = read<Me[]>("recent", []).filter((r) => !(r.platform === e.platform && r.username.toLowerCase() === e.username.toLowerCase()));
  write("recent", [e, ...list].slice(0, 8));
}
export const clearRecent = () => write("recent", []);

/* ---------- Goals ---------- */
export interface Goal {
  timeClass: string;
  target: number;
  by: number; // ms timestamp
  start: number;
  startRating: number;
}
export const useGoal = (key: string) => useStored<Goal | null>(`goal:${key}`, null);
export const setGoal = (key: string, g: Goal | null) => write(`goal:${key}`, g);

/* ---------- Puzzles (spaced repetition) ---------- */
export interface Puzzle {
  id: string; // gameId:ply
  fen: string;
  solution: string[]; // uci moves for the solver (alternating with replies)
  solutionSan: string[];
  played: string; // what was actually played (SAN)
  theme: string;
  gameUrl: string;
  gameId: string;
  owner: string; // platform:username
  created: number;
  box: number; // Leitner box 0..5
  due: number;
  attempts: number;
  solved: number;
  swing: number; // win% lost by the real move
  refute?: string[]; // how the played move is punished (SAN)
  prevFen?: string; // position before the opponent's last move
  prevSan?: string; // opponent's last move
  prevUci?: string;
  color?: "w" | "b";
}
const BOX_DAYS = [0, 1, 3, 7, 16, 35];
export const usePuzzles = (owner: string) => useStored<Puzzle[]>(`puzzles:${owner}`, []);
export const getPuzzles = (owner: string) => read<Puzzle[]>(`puzzles:${owner}`, []);
export function addPuzzles(owner: string, ps: Puzzle[]) {
  const fresh = new Map(ps.map((p) => [p.id, p]));
  // keep progress on known puzzles but refresh their teaching data
  const list = getPuzzles(owner).map((p) => { const n = fresh.get(p.id); return n ? { ...n, box: p.box, due: p.due, attempts: p.attempts, solved: p.solved } : p; });
  const ids = new Set(list.map((p) => p.id));
  const merged = [...list, ...ps.filter((p) => !ids.has(p.id))];
  // keep the most instructive 300
  merged.sort((a, b) => b.created - a.created);
  write(`puzzles:${owner}`, merged.slice(0, 300));
}
export function gradePuzzle(owner: string, id: string, correct: boolean) {
  const list = getPuzzles(owner).map((p) => {
    if (p.id !== id) return p;
    const box = correct ? Math.min(5, p.box + 1) : 0;
    return { ...p, box, attempts: p.attempts + 1, solved: p.solved + (correct ? 1 : 0), due: Date.now() + BOX_DAYS[box] * 864e5 };
  });
  write(`puzzles:${owner}`, list);
}

/* ---------- Engine reviews cache ---------- */
export function getReview<T>(id: string): T | null {
  return read<T | null>(`review:${id}`, null);
}
export function saveReview<T>(id: string, review: T) {
  try {
    localStorage.setItem(PREFIX + `review:${id}`, JSON.stringify(review));
  } catch {
    // storage full: drop the oldest reviews and retry once
    try {
      const keys = Object.keys(localStorage).filter((k) => k.startsWith(PREFIX + "review:"));
      keys.slice(0, Math.ceil(keys.length / 3)).forEach((k) => localStorage.removeItem(k));
      localStorage.setItem(PREFIX + `review:${id}`, JSON.stringify(review));
    } catch {}
  }
}
export function listReviewIds(): string[] {
  try {
    return Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX + "review:"))
      .map((k) => k.slice((PREFIX + "review:").length));
  } catch {
    return [];
  }
}
