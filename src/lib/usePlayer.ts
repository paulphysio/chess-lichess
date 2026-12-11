"use client";

import { useCallback, useEffect, useState } from "react";
import type { Game, Platform, PlayerData } from "./types";

const cache = new Map<string, { at: number; data: PlayerData; lite: boolean }>();
const TTL = 5 * 60 * 1000;

export type PlayerState =
  | { status: "loading" }
  | { status: "error"; error: string; code: number }
  | { status: "ready"; data: PlayerData };

const keyOf = (p: Platform, u: string) => `${p}:${u.toLowerCase()}`;

function fromCache(key: string, lite: boolean) {
  const hit = cache.get(key);
  if (!hit || Date.now() - hit.at > TTL) return null;
  if (!lite && hit.lite) return null; // need the full sample
  return hit.data;
}

/** Look up a game already loaded in this tab (saves a round-trip when opening a review). */
export function findCachedGame(platform: Platform, id: string): Game | undefined {
  for (const [k, v] of cache) if (k.startsWith(platform + ":")) {
    const g = v.data.games.find((x) => x.id === id);
    if (g) return g;
  }
  return undefined;
}

export function usePlayer(platform: Platform, username: string, opts: { lite?: boolean; enabled?: boolean } = {}) {
  const lite = !!opts.lite;
  const enabled = opts.enabled !== false;
  const key = keyOf(platform, username);
  const [state, setState] = useState<PlayerState>(() => {
    const d = fromCache(key, lite);
    return d ? { status: "ready", data: d } : { status: "loading" };
  });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!enabled || !username) return;
    const hit = fromCache(key, lite);
    if (nonce === 0 && hit) {
      setState({ status: "ready", data: hit });
      return;
    }
    const ctrl = new AbortController();
    setState({ status: "loading" });
    fetch(`/api/player/${platform}/${encodeURIComponent(username)}${lite ? "?lite=1" : ""}`, { signal: ctrl.signal, cache: nonce ? "reload" : "default" })
      .then(async (r) => {
        const body = await r.json().catch(() => ({ error: "Unexpected response" }));
        if (!r.ok) {
          setState({ status: "error", error: body.error ?? "Something went wrong", code: r.status });
          return;
        }
        const prev = cache.get(key);
        if (!(prev && !prev.lite && lite)) cache.set(key, { at: Date.now(), data: body, lite });
        setState({ status: "ready", data: body });
      })
      .catch((e) => {
        if (e.name !== "AbortError") setState({ status: "error", error: "Network error — check your connection", code: 0 });
      });
    return () => ctrl.abort();
  }, [key, platform, username, nonce, lite, enabled]);

  const refresh = useCallback(() => {
    cache.delete(key);
    setNonce((n) => n + 1);
  }, [key]);

  return { state, refresh };
}
