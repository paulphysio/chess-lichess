"use client";

import { useCallback, useEffect, useState } from "react";
import type { Platform, PlayerData } from "./types";

const cache = new Map<string, { at: number; data: PlayerData }>();
const TTL = 5 * 60 * 1000;

export type PlayerState =
  | { status: "loading" }
  | { status: "error"; error: string; code: number }
  | { status: "ready"; data: PlayerData };

export function usePlayer(platform: Platform, username: string) {
  const key = `${platform}:${username.toLowerCase()}`;
  const [state, setState] = useState<PlayerState>(() => {
    const hit = cache.get(key);
    return hit && Date.now() - hit.at < TTL ? { status: "ready", data: hit.data } : { status: "loading" };
  });
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const hit = cache.get(key);
    if (nonce === 0 && hit && Date.now() - hit.at < TTL) {
      setState({ status: "ready", data: hit.data });
      return;
    }
    const ctrl = new AbortController();
    setState({ status: "loading" });
    fetch(`/api/player/${platform}/${encodeURIComponent(username)}`, { signal: ctrl.signal, cache: nonce ? "reload" : "default" })
      .then(async (r) => {
        const body = await r.json().catch(() => ({ error: "Unexpected response" }));
        if (!r.ok) {
          setState({ status: "error", error: body.error ?? "Something went wrong", code: r.status });
          return;
        }
        cache.set(key, { at: Date.now(), data: body });
        setState({ status: "ready", data: body });
      })
      .catch((e) => {
        if (e.name !== "AbortError") setState({ status: "error", error: "Network error — check your connection", code: 0 });
      });
    return () => ctrl.abort();
  }, [key, platform, username, nonce]);

  const refresh = useCallback(() => {
    cache.delete(key);
    setNonce((n) => n + 1);
  }, [key]);

  return { state, refresh };
}
