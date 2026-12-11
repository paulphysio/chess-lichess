"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Game, Platform, Result } from "@/lib/types";
import { score, type Analytics } from "@/lib/analytics";
import { fmtDate, signed } from "@/lib/format";
import { GameRow, gameHref } from "../GameRow";
import { ResultBar, scoreColor } from "../charts/small";
import { Block, Empty, ResultDot, Section, Segmented, TitleBadge } from "../ui";
import { Search } from "../icons";

export function GamesTab({ a, games, platform, username }: { a: Analytics; games: Game[]; platform: Platform; username: string }) {
  const [result, setResult] = useState<Result | "all">("all");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(20);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return games.filter((g) => (result === "all" || g.result === result) && (!s || g.opponent.username.toLowerCase().includes(s) || g.opening.name.toLowerCase().includes(s)));
  }, [games, result, q]);

  return (
    <>
      <Section kicker="Log" title="Every game" sub="Tap a game for a full Stockfish review with accuracy and move classifications.">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-2 rounded-full bg-surface px-4 ring-1 ring-line focus-within:ring-line-strong">
            <Search className="h-4 w-4 text-faint" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Opponent or opening" className="h-10 w-full bg-transparent text-base sm:text-sm outline-none placeholder:text-faint" />
          </div>
          <Segmented
            size="sm"
            value={result}
            onChange={setResult}
            options={[
              { value: "all", label: "All" },
              { value: "win", label: "Wins" },
              { value: "draw", label: "Draws" },
              { value: "loss", label: "Losses" },
            ]}
          />
        </div>
        {filtered.length === 0 ? (
          <Empty>No games match.</Empty>
        ) : (
          <div className="divide-y divide-line">
            {filtered.slice(0, limit).map((g) => (
              <GameRow key={g.id} g={g} platform={platform} username={username} />
            ))}
          </div>
        )}
        {filtered.length > limit && (
          <button onClick={() => setLimit((l) => l + 30)} className="mt-4 w-full rounded-full border border-line py-3 text-sm text-muted hover:text-text">
            Show more · {filtered.length - limit} left
          </button>
        )}
      </Section>

      <Section kicker="Rivals" title="Opponents">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-3">
          <Block title="Most played">
            <div className="divide-y divide-line">
              {a.opponents.slice(0, 8).map((o) => (
                <Link key={o.username} href={o.username.startsWith("Stockfish") ? "#" : `/${platform}/${encodeURIComponent(o.username)}`} className="flex items-center gap-3 py-2.5 text-sm">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 truncate font-medium">
                      <TitleBadge title={o.title} />
                      {o.username}
                    </div>
                    <div className="text-[length:calc(11px*var(--ts))] text-muted tnum">
                      {o.rec.n} games · avg {o.avgRating || "—"}
                    </div>
                  </div>
                  <div className="w-16">
                    <ResultBar rec={o.rec} height={4} />
                  </div>
                  <span className="w-12 text-right text-xs font-semibold tnum" style={{ color: scoreColor(score(o.rec)) }}>
                    {o.rec.win}–{o.rec.loss}
                  </span>
                </Link>
              ))}
            </div>
          </Block>
          <Block title="Best wins">
            <Mini games={a.bestWins} platform={platform} username={username} />
          </Block>
          <Block title="Toughest losses">
            <Mini games={a.upsetLosses} platform={platform} username={username} gap />
          </Block>
        </div>
      </Section>
    </>
  );
}

function Mini({ games, platform, username, gap }: { games: Game[]; platform: Platform; username: string; gap?: boolean }) {
  if (!games.length) return <div className="text-sm text-muted">None in this sample.</div>;
  return (
    <div className="divide-y divide-line">
      {games.map((g) => (
        <Link key={g.id} href={gameHref(platform, username, g)} className="flex items-center gap-3 py-2.5 text-sm">
          <ResultDot result={g.result} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 truncate font-medium">
              <TitleBadge title={g.opponent.title} />
              {g.opponent.username}
            </div>
            <div className="text-[length:calc(11px*var(--ts))] text-muted">{fmtDate(g.endTime)}</div>
          </div>
          <div className="text-right">
            <div className="font-semibold tnum">{g.opponent.rating}</div>
            {gap && g.rating && g.opponent.rating && <div className="text-[length:calc(11px*var(--ts))] text-loss tnum">{signed(g.opponent.rating - g.rating)}</div>}
          </div>
        </Link>
      ))}
    </div>
  );
}
