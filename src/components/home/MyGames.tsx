"use client";

import { useMemo, useState } from "react";
import type { Me } from "@/lib/storage";
import { usePlayer } from "@/lib/usePlayer";
import { useScan, startScan } from "@/lib/coach";
import type { TimeClass } from "@/lib/types";
import { TIME_CLASS_LABEL } from "@/lib/format";
import { RequireMe } from "../me/SetMe";
import { GameRow } from "../GameRow";
import { Button, Empty, Meter, Segmented } from "../ui";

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
  const games = useMemo(() => (state.status === "ready" ? state.data.games.filter((g) => tc === "all" || g.timeClass === tc) : []), [state, tc]);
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
      <p className="mt-2 text-sm text-muted">Tap a game for a full engine review: accuracy, brilliant moves and what you should have played.</p>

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
          <div className="mt-6 flex flex-wrap items-center gap-3">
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
          <div className="mt-4 divide-y divide-line">
            {games.slice(0, n).map((g) => (
              <GameRow key={g.id} g={g} platform={me.platform} username={me.username} />
            ))}
          </div>
          {games.length === 0 && <Empty>No games in this time control.</Empty>}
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
