"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Search } from "./icons";
import type { Platform } from "@/lib/types";
import { PlatformIcon } from "./PlatformIcon";
import { PLATFORM_LABEL } from "@/lib/format";
import { pushRecent } from "@/lib/storage";

export function PlatformToggle({ value, onChange, size = "md" }: { value: Platform; onChange: (p: Platform) => void; size?: "sm" | "md" }) {
  return (
    <div className={`flex shrink-0 rounded-full bg-surface-2 p-1 ${size === "sm" ? "text-xs" : "text-sm"}`} role="tablist">
      {(["chesscom", "lichess"] as Platform[]).map((p) => (
        <button
          key={p}
          type="button"
          role="tab"
          aria-selected={value === p}
          onClick={() => onChange(p)}
          className={`flex items-center gap-1.5 rounded-full font-medium transition ${size === "sm" ? "px-2.5 py-1" : "px-3 py-1.5"} ${
            value === p ? "bg-surface-3 text-text" : "text-muted hover:text-text"
          }`}
        >
          <PlatformIcon platform={p} className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />
          {size === "sm" ? (p === "chesscom" ? "C.com" : "Lichess") : PLATFORM_LABEL[p]}
        </button>
      ))}
    </div>
  );
}

function usePlatformPref(): [Platform, (p: Platform) => void] {
  const [platform, setPlatform] = useState<Platform>("chesscom");
  useEffect(() => {
    try {
      const p = localStorage.getItem("chesslens:platform");
      if (p === "chesscom" || p === "lichess") setPlatform(p);
    } catch {}
  }, []);
  return [
    platform,
    (p) => {
      setPlatform(p);
      try {
        localStorage.setItem("chesslens:platform", p);
      } catch {}
    },
  ];
}

export function SearchBox({
  compact = false,
  autoFocus = false,
  onSubmit,
  cta = "Analyze",
}: {
  compact?: boolean;
  autoFocus?: boolean;
  onSubmit?: (p: Platform, username: string) => void;
  cta?: string;
}) {
  const router = useRouter();
  const [platform, setPlatform] = usePlatformPref();
  const [q, setQ] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!compact) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (e.key === "/" && tag !== "INPUT" && tag !== "TEXTAREA") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [compact]);

  const go = () => {
    const u = q.trim();
    if (!u) return;
    inputRef.current?.blur();
    if (onSubmit) return onSubmit(platform, u);
    pushRecent({ platform, username: u });
    router.push(`/${platform}/${encodeURIComponent(u)}`);
    if (compact) setQ("");
  };

  if (compact)
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          go();
        }}
        className="flex items-center gap-1 rounded-full bg-surface p-1 ring-1 ring-line transition focus-within:ring-line-strong"
      >
        <PlatformToggle value={platform} onChange={setPlatform} size="sm" />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search player…"
          className="min-w-0 flex-1 bg-transparent px-2 text-base sm:text-sm outline-none placeholder:text-faint"
          aria-label="Username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
      </form>
    );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        go();
      }}
      className="w-full"
    >
      <PlatformToggle value={platform} onChange={setPlatform} />
      <div className="mt-3 flex items-center gap-2 rounded-full bg-surface p-1.5 pl-5 ring-1 ring-line-strong transition focus-within:ring-gold/60">
        <Search className="h-5 w-5 shrink-0 text-faint" />
        <input
          ref={inputRef}
          autoFocus={autoFocus}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`${PLATFORM_LABEL[platform]} username`}
          className="h-11 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-faint"
          aria-label="Username"
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
        />
        <button type="submit" className="flex h-11 shrink-0 items-center gap-2 rounded-full bg-gold px-5 text-sm font-semibold text-black transition hover:brightness-110 active:scale-95">
          <span className="hidden sm:inline">{cta}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}
