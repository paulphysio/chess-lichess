"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Search, ArrowRight, Clock, X } from "./icons";
import type { Platform } from "@/lib/types";
import { PlatformIcon } from "./PlatformIcon";
import { PLATFORM_LABEL } from "@/lib/format";

const RECENT_KEY = "chesslens:recent";

export interface RecentEntry {
  platform: Platform;
  username: string;
}

export function readRecent(): RecentEntry[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
  } catch {
    return [];
  }
}

export function pushRecent(e: RecentEntry) {
  try {
    const list = readRecent().filter(
      (r) => !(r.platform === e.platform && r.username.toLowerCase() === e.username.toLowerCase()),
    );
    localStorage.setItem(RECENT_KEY, JSON.stringify([e, ...list].slice(0, 8)));
  } catch {}
}

export function PlatformToggle({
  value,
  onChange,
  size = "md",
}: {
  value: Platform;
  onChange: (p: Platform) => void;
  size?: "sm" | "md";
}) {
  return (
    <div className={`relative flex rounded-xl bg-surface-3/70 p-1 ${size === "sm" ? "text-xs" : "text-sm"}`} role="tablist">
      {(["chesscom", "lichess"] as Platform[]).map((p) => (
        <button
          key={p}
          type="button"
          role="tab"
          aria-selected={value === p}
          onClick={() => onChange(p)}
          className={`relative z-10 flex items-center gap-1.5 rounded-lg font-medium transition ${
            size === "sm" ? "px-2 py-1" : "px-3 py-1.5"
          } ${value === p ? "bg-surface text-text shadow-[0_1px_0_rgb(255_255_255/0.06)_inset,0_4px_14px_rgb(0_0_0/0.4)]" : "text-muted hover:text-text"}`}
        >
          <PlatformIcon platform={p} className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />
          {size === "sm" ? (p === "chesscom" ? "C.com" : "Lichess") : PLATFORM_LABEL[p]}
        </button>
      ))}
    </div>
  );
}

export function SearchBox({ compact = false, autoFocus = false }: { compact?: boolean; autoFocus?: boolean }) {
  const router = useRouter();
  const [platform, setPlatform] = useState<Platform>("chesscom");
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const [recent, setRecent] = useState<RecentEntry[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setRecent(readRecent());
    try {
      const p = localStorage.getItem("chesslens:platform");
      if (p === "chesscom" || p === "lichess") setPlatform(p);
    } catch {}
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const choose = (p: Platform) => {
    setPlatform(p);
    try {
      localStorage.setItem("chesslens:platform", p);
    } catch {}
  };

  const go = (p: Platform, name: string) => {
    const u = name.trim();
    if (!u) return;
    pushRecent({ platform: p, username: u });
    setFocused(false);
    inputRef.current?.blur();
    router.push(`/${p}/${encodeURIComponent(u)}`);
  };

  const showRecent = focused && recent.length > 0 && !q;

  if (compact)
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go(platform, q);
          setQ("");
        }}
        className="flex items-center gap-1.5 rounded-xl border border-line bg-surface/80 p-1 focus-within:border-line-strong transition"
      >
        <PlatformToggle value={platform} onChange={choose} size="sm" />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search player…"
          className="min-w-0 flex-1 bg-transparent px-2 text-sm outline-none placeholder:text-faint"
          aria-label="Username"
        />
        <kbd className="hidden md:block mr-1.5 rounded border border-line px-1.5 text-[10px] text-faint">/</kbd>
      </form>
    );

  return (
    <div className="relative w-full">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go(platform, q);
        }}
        className="group relative flex flex-col sm:flex-row sm:items-center gap-2 rounded-2xl border border-line-strong bg-surface/90 p-2 shadow-[0_20px_80px_-20px_rgb(0_0_0/0.8)] backdrop-blur focus-within:border-gold/50 transition"
      >
        <PlatformToggle value={platform} onChange={choose} />
        <div className="flex flex-1 items-center gap-2 px-2">
          <Search className="h-5 w-5 text-faint shrink-0" />
          <input
            ref={inputRef}
            autoFocus={autoFocus}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 150)}
            placeholder={`Enter a ${PLATFORM_LABEL[platform]} username`}
            className="h-11 w-full bg-transparent text-base outline-none placeholder:text-faint"
            aria-label="Username"
            autoComplete="off"
            spellCheck={false}
          />
        </div>
        <button
          type="submit"
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-gold px-5 text-sm font-semibold text-black transition hover:brightness-110 active:scale-[0.98]"
        >
          Analyze <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      {showRecent && (
        <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-line-strong bg-surface-2 p-1.5 shadow-2xl">
          <div className="flex items-center justify-between px-3 py-1.5">
            <span className="eyebrow">Recent</span>
            <button
              type="button"
              className="text-faint hover:text-text"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                try {
                  localStorage.removeItem(RECENT_KEY);
                } catch {}
                setRecent([]);
              }}
              aria-label="Clear recent"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {recent.map((r) => (
            <button
              key={`${r.platform}:${r.username}`}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => go(r.platform, r.username)}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm hover:bg-surface-3"
            >
              <Clock className="h-3.5 w-3.5 text-faint" />
              <PlatformIcon platform={r.platform} />
              <span className="font-medium">{r.username}</span>
              <span className="ml-auto text-xs text-faint">{PLATFORM_LABEL[r.platform]}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
