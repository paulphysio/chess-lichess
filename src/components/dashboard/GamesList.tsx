"use client";

import { useMemo, useState } from "react";
import type { Game, Result } from "@/lib/types";
import { fmtTimeControl, signed, timeAgo } from "@/lib/format";
import { Card, CardHeader, Empty, ResultDot, TitleBadge } from "../ui";
import { Search, Swords } from "../icons";

export function GamesList({ games, onOpen }: { games: Game[]; onOpen: (g: Game) => void }) {
  const [result, setResult] = useState<Result | "all">("all");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(15);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return games.filter(
      (g) =>
        (result === "all" || g.result === result) &&
        (!s || g.opponent.username.toLowerCase().includes(s) || g.opening.name.toLowerCase().includes(s)),
    );
  }, [games, result, q]);

  return (
    <Card>
      <CardHeader
        icon={<Swords />}
        title="Games"
        subtitle={`${filtered.length} of ${games.length} — click any game to replay it`}
        right={
          <div className="hidden sm:flex rounded-lg bg-surface-2 p-0.5 text-xs">
            {(["all", "win", "draw", "loss"] as const).map((r) => (
              <button
                key={r}
                onClick={() => setResult(r)}
                className={`rounded-md px-2.5 py-1 capitalize transition ${result === r ? "bg-surface-3 text-text" : "text-muted hover:text-text"}`}
              >
                {r === "all" ? "All" : r + "s"}
              </button>
            ))}
          </div>
        }
      />
      <div className="mb-3 flex items-center gap-2 rounded-xl border border-line bg-surface-2 px-3 focus-within:border-line-strong">
        <Search className="h-4 w-4 text-faint" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Filter by opponent or opening…"
          className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-faint"
        />
      </div>
      {filtered.length === 0 ? (
        <Empty>No games match.</Empty>
      ) : (
        <div className="-mx-2">
          {filtered.slice(0, limit).map((g) => (
            <button
              key={g.id}
              onClick={() => onOpen(g)}
              className="group grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 rounded-xl px-2 py-2.5 text-left transition hover:bg-surface-2 md:grid-cols-[auto_minmax(0,1.1fr)_minmax(0,1.4fr)_90px_80px_70px]"
            >
              <ResultDot result={g.result} />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-sm ring-1 ring-line-strong ${g.color === "white" ? "bg-[#24272c]" : "bg-[#ece7dc]"}`} title={`Opponent had ${g.color === "white" ? "black" : "white"}`} />
                  <TitleBadge title={g.opponent.title} />
                  <span className="truncate font-medium">{g.opponent.username}</span>
                  <span className="shrink-0 text-xs text-muted tnum">({g.opponent.rating ?? "?"})</span>
                </div>
                <div className="mt-0.5 truncate text-[11px] text-muted md:hidden">{g.opening.name}</div>
              </div>
              <div className="hidden min-w-0 md:block">
                <div className="truncate text-xs text-muted">{g.opening.name}</div>
                <div className="text-[11px] text-faint">{g.termination} · {Math.ceil(g.moves.length / 2)} moves</div>
              </div>
              <div className="hidden text-xs md:block">
                <div className="capitalize">{g.timeClass}</div>
                <div className="text-[11px] text-faint">{fmtTimeControl(g.timeControl)}{g.rated ? "" : " · casual"}</div>
              </div>
              <div className="hidden text-right text-xs md:block tnum">
                {g.accuracy != null ? (
                  <>
                    <div>{g.accuracy.toFixed(1)}%</div>
                    <div className="text-[11px] text-faint">accuracy</div>
                  </>
                ) : g.ratingDiff != null ? (
                  <div className={g.ratingDiff > 0 ? "text-win" : g.ratingDiff < 0 ? "text-loss" : "text-muted"}>{signed(g.ratingDiff)}</div>
                ) : (
                  <span className="text-faint">—</span>
                )}
              </div>
              <div className="text-right text-[11px] text-muted">{timeAgo(g.endTime)}</div>
            </button>
          ))}
        </div>
      )}
      {filtered.length > limit && (
        <button
          onClick={() => setLimit((l) => l + 25)}
          className="mt-3 w-full rounded-xl border border-line py-2.5 text-sm text-muted transition hover:border-line-strong hover:text-text"
        >
          Show more ({filtered.length - limit} left)
        </button>
      )}
    </Card>
  );
}
