"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Me } from "@/lib/storage";
import { usePlayer } from "@/lib/usePlayer";
import { useScan, startScan } from "@/lib/coach";
import type { Game, Result, TimeClass } from "@/lib/types";
import { TIME_CLASS_LABEL, timeAgo } from "@/lib/format";
import { cachedReview } from "@/lib/coach";
import { RequireMe } from "../me/SetMe";
import { GameRow, gameHref } from "../GameRow";
import { Button, Empty, Meter, ResultDot, Segmented, TitleBadge } from "../ui";
import { ArrowRight, Search } from "../icons";

/** Bucket games into Today / Yesterday / This week / This month / Older. */
function groupByDate(games: Game[]) {
  const d0 = new Date();
  d0.setHours(0, 0, 0, 0);
  const today = d0.getTime();
  const day = 86400000;
  const label = (t: number) =>
    t >= today ? "Today" : t >= today - day ? "Yesterday" : t >= today - 6 * day ? "This week" : t >= today - 29 * day ? "This month" : "Older";
  const out: { label: string; games: Game[] }[] = [];
  for (const g of games) {
    const l = label(g.endTime);
    if (out[out.length - 1]?.label !== l) out.push({ label: l, games: [] });
    out[out.length - 1].games.push(g);
  }
  return out;
}

export function MyGames() {
  return (
    <RequireMe title="Every game, reviewed" body="Save your username and your latest games show up here, ready for a full engine review.">
      {(me) => <List key={`${me.platform}:${me.username}`} me={me} />}
    </RequireMe>
  );
}

function List({ me }: { me: Me }) {
  const { state, refresh } = usePlayer(me.platform, me.username);
  const scan = useScan();
  const [tc, setTc] = useState<TimeClass | "all">("all");
  const [n, setN] = useState(30);
  const [q, setQ] = useState("");
  const [result, setResult] = useState<Result | "all">("all");
  const all = useMemo(() => (state.status === "ready" ? [...state.data.games].sort((a, b) => b.endTime - a.endTime) : []), [state]);
  const games = useMemo(() => {
    const s = q.trim().toLowerCase();
    return all.filter(
      (g) =>
        (tc === "all" || g.timeClass === tc) &&
        (result === "all" || g.result === result) &&
        (!s || g.opponent.username.toLowerCase().includes(s) || g.opening.name.toLowerCase().includes(s)),
    );
  }, [all, tc, result, q]);
  const filtering = tc !== "all" || result !== "all" || q.trim() !== "";
  const last = all[0];
  const classes = useMemo(() => {
    if (state.status !== "ready") return [];
    const s = new Map<TimeClass, number>();
    state.data.games.forEach((g) => s.set(g.timeClass, (s.get(g.timeClass) ?? 0) + 1));
    return [...s.entries()].filter(([k]) => k !== "other").sort((a, b) => b[1] - a[1]);
  }, [state]);
  const owner = `${me.platform}:${me.username.toLowerCase()}`;
  const scanning = scan.running && scan.owner === owner;

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6">
      <header className="flex items-end gap-4 pt-8 sm:pt-12">
        <div>
          <div className="kicker">Games</div>
          <h1 className="mt-2 font-display text-[length:calc(40px*var(--ts))] leading-[1.02] tracking-tight sm:text-6xl">Your games</h1>
        </div>
        <Button variant="ghost" size="sm" className="mb-2 ml-auto" onClick={refresh}>
          Refresh
        </Button>
      </header>
      <p className="mt-2 text-sm text-muted">Pick a game to see your mistakes in the opening, middlegame and endgame, and what you should have played instead.</p>

      {state.status === "loading" && (
        <div className="mt-8 space-y-3">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="shimmer h-12 rounded-lg" />
          ))}
        </div>
      )}
      {state.status === "error" && <Empty>{state.error}</Empty>}

      {state.status === "ready" && (
        <>
          {last && !filtering && <LastGame g={last} me={me} />}

          <div className="mt-6 flex items-center gap-2 rounded-full bg-surface px-4 ring-1 ring-line focus-within:ring-line-strong">
            <Search className="h-4 w-4 text-faint" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search opponent or opening" className="h-10 w-full bg-transparent text-base outline-none placeholder:text-faint sm:text-sm" />
            {q && (
              <button onClick={() => setQ("")} className="text-xs text-muted">
                Clear
              </button>
            )}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Segmented
              size="sm"
              value={result}
              onChange={setResult}
              options={[
                { value: "all" as const, label: "All" },
                { value: "win" as const, label: "Wins" },
                { value: "loss" as const, label: "Losses" },
                { value: "draw" as const, label: "Draws" },
              ]}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Segmented
              size="sm"
              value={tc}
              onChange={setTc}
              options={[{ value: "all" as const, label: "All", count: state.data.games.length }, ...classes.map(([k, c]) => ({ value: k, label: TIME_CLASS_LABEL[k], count: c }))]}
            />
            {!scanning ? (
              <Button size="sm" variant="quiet" className="ml-auto" onClick={() => startScan(me.platform, me.username, state.data.games, 20)}>
                Review last 20 in background
              </Button>
            ) : (
              <span className="ml-auto text-xs text-gold tnum">
                Reviewing {scan.done}/{scan.total}…
              </span>
            )}
          </div>
          {scanning && (
            <div className="mt-3">
              <Meter value={scan.done} max={Math.max(1, scan.total)} height={3} />
            </div>
          )}
          {groupByDate(games.slice(0, n)).map((grp) => (
            <div key={grp.label} className="mt-6">
              <div className="eyebrow mb-1">{grp.label}</div>
              <div className="divide-y divide-line">
                {grp.games.map((g) => (
                  <GameRow key={g.id} g={g} platform={me.platform} username={me.username} />
                ))}
              </div>
            </div>
          ))}
          {games.length === 0 && <Empty>No games match.</Empty>}
          {games.length > n && (
            <div className="py-6 text-center">
              <Button variant="ghost" onClick={() => setN((x) => x + 40)}>
                Show more
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function LastGame({ g, me }: { g: Game; me: Me }) {
  const r = typeof window !== "undefined" ? cachedReview(me.platform, g) : null;
  const verb = g.result === "win" ? "You beat" : g.result === "loss" ? "You lost to" : "You drew with";
  return (
    <Link href={gameHref(me.platform, me.username, g) + (r ? "?tab=phases" : "")} className="mt-6 block rounded-2xl border border-line p-4 transition hover:border-line-strong active:bg-surface/60">
      <div className="flex items-center justify-between">
        <div className="text-xs font-semibold text-gold">Your last game</div>
        <div className="text-xs text-faint">{timeAgo(g.endTime)}</div>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <ResultDot result={g.result} size="sm" />
        <span className="text-sm text-muted">{verb}</span>
        <TitleBadge title={g.opponent.title} />
        <span className="truncate text-sm font-semibold">{g.opponent.username}</span>
        {g.opponent.rating && <span className="text-xs text-muted tnum">{g.opponent.rating}</span>}
      </div>
      <div className="mt-1 truncate text-xs text-muted">
        {g.opening.name} · {g.moves.length ? Math.ceil(g.moves.length / 2) : "?"} moves
      </div>
      <div className="mt-3 flex items-center gap-1.5 text-sm font-medium text-gold">
        {r ? "See your mistakes by phase" : "Review this game"} <ArrowRight className="h-4 w-4" />
      </div>
    </Link>
  );
}
