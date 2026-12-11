"use client";

import Link from "next/link";
import type { Platform } from "@/lib/types";
import { clearRecent, useRecent, useWatchlist } from "@/lib/storage";
import { useHydrated } from "@/lib/useHydrated";
import { SearchBox } from "../SearchBox";
import { PlatformIcon } from "../PlatformIcon";
import { Section } from "../ui";
import { ChevronRight, Swords } from "../icons";
import { WatchRow } from "./Home";

const FAMOUS: [Platform, string, string][] = [
  ["chesscom", "Hikaru", "Hikaru Nakamura"],
  ["chesscom", "MagnusCarlsen", "Magnus Carlsen"],
  ["lichess", "DrNykterstein", "Magnus on Lichess"],
  ["chesscom", "FabianoCaruana", "Fabiano Caruana"],
  ["chesscom", "GothamChess", "Levy Rozman"],
  ["lichess", "penguingm1", "Andrew Tang"],
  ["chesscom", "DanielNaroditsky", "Daniel Naroditsky"],
  ["chesscom", "AnishGiri", "Anish Giri"],
];

export function Explore() {
  const recent = useRecent();
  const watch = useWatchlist();
  const hydrated = useHydrated();
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6">
      <header className="pt-8 sm:pt-14">
        <div className="kicker">Explore</div>
        <h1 className="mt-2 font-display text-[length:calc(40px*var(--ts))] leading-[1.02] tracking-tight sm:text-6xl">Look anyone up.</h1>
        <p className="mt-2 text-muted">Ratings, openings, habits and a scouting report for any player.</p>
        <div className="mt-6">
          <SearchBox autoFocus />
        </div>
      </header>

      {hydrated && recent.length > 0 && (
        <Section kicker="Recent" title="Searches" right={<button onClick={clearRecent} className="text-xs text-muted underline">Clear</button>} className="mt-8">
          <div className="flex flex-wrap gap-2">
            {recent.map((r) => (
              <Link key={`${r.platform}:${r.username}`} href={`/${r.platform}/${encodeURIComponent(r.username)}`} className="flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm transition hover:bg-surface-2">
                <PlatformIcon platform={r.platform} className="h-3.5 w-3.5 text-muted" />
                {r.username}
              </Link>
            ))}
          </div>
        </Section>
      )}

      {hydrated && watch.length > 0 && (
        <Section kicker="Following" title="Watchlist">
          <div className="divide-y divide-line">
            {watch.map((p) => (
              <WatchRow key={`${p.platform}:${p.username}`} p={p} />
            ))}
          </div>
        </Section>
      )}

      <Section kicker="Head to head" title="Compare two players">
        <Link href="/compare" className="group flex items-center gap-4">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-surface text-gold">
            <Swords className="h-5 w-5" />
          </span>
          <span className="flex-1 text-sm text-muted">Side-by-side ratings, openings, accuracy and form.</span>
          <ChevronRight className="h-4 w-4 text-faint transition group-hover:translate-x-0.5" />
        </Link>
      </Section>

      <Section kicker="Top players" title="Famous accounts">
        <div className="divide-y divide-line">
          {FAMOUS.map(([p, u, name]) => (
            <Link key={u} href={`/${p}/${u}`} className="group flex items-center gap-3 py-3">
              <PlatformIcon platform={p} className="h-4 w-4 text-muted" />
              <span className="font-medium">{u}</span>
              <span className="truncate text-sm text-muted">{name}</span>
              <ChevronRight className="ml-auto h-4 w-4 text-faint transition group-hover:translate-x-0.5" />
            </Link>
          ))}
        </div>
      </Section>
    </div>
  );
}
