"use client";

import { useState } from "react";
import type { Analytics, OpeningStat } from "@/lib/analytics";
import { score } from "@/lib/analytics";
import type { Color, Game, Platform } from "@/lib/types";
import { fmtDate, fmtPct, fmtNum, signed, timeAgo } from "@/lib/format";
import { Card, CardHeader, Empty, Pill, ResultDot, Stat, TitleBadge } from "../ui";
import { ActivityCalendar, Donut, ResultBar, ScoreBars, WeekHourHeatmap, scoreColor } from "../charts/small";
import { Activity, Book, Calendar, ChevronDown, Clock, Crosshair, Flame, Sparkles, Target, Trophy, Users } from "../icons";

/* ---------- Summary ---------- */
export function SummaryCard({ a }: { a: Analytics }) {
  return (
    <Card className="flex flex-col">
      <CardHeader icon={<Target />} title="Results" subtitle={`${fmtNum(a.total.n)} games in sample`} />
      <div className="flex flex-1 flex-col items-center justify-center gap-5">
        <Donut rec={a.total} />
        <div className="grid w-full grid-cols-3 gap-2 text-center">
          {(
            [
              ["Wins", a.total.win, "var(--win)"],
              ["Draws", a.total.draw, "var(--draw)"],
              ["Losses", a.total.loss, "var(--loss)"],
            ] as const
          ).map(([l, v, c]) => (
            <div key={l} className="rounded-xl bg-surface-2 py-2.5">
              <div className="text-lg font-semibold tnum" style={{ color: c }}>
                {fmtNum(v)}
              </div>
              <div className="text-[11px] text-muted">{l}</div>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

export function KeyNumbers({ a }: { a: Analytics }) {
  const s = a.streaks;
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {[
        { label: "Performance", value: a.performance ? fmtNum(a.performance) : "—", sub: "rating-equivalent", icon: <Crosshair /> },
        { label: "Avg opponent", value: a.avgOpponent ? fmtNum(a.avgOpponent) : "—", sub: "rating", icon: <Users /> },
        {
          label: "Current streak",
          value: s.currentLen ? `${s.currentLen}${s.currentType?.[0].toUpperCase()}` : "—",
          sub: s.currentType === "win" ? "on fire" : s.currentType === "loss" ? "time for a break?" : "drawing",
          icon: <Flame />,
          accent: s.currentType === "win" ? "var(--win)" : s.currentType === "loss" ? "var(--loss)" : undefined,
        },
        { label: "Best win streak", value: s.longestWin || "—", sub: `${s.longestUnbeaten} unbeaten max`, icon: <Trophy /> },
        {
          label: "Accuracy",
          value: a.accuracy.avg ? `${a.accuracy.avg.toFixed(1)}%` : "—",
          sub: a.accuracy.count ? `${a.accuracy.count} analysed games` : "no analysed games",
          icon: <Target />,
        },
        { label: "Game length", value: a.avgMoves || "—", sub: "moves on average", icon: <Clock /> },
      ].map((k, i) => (
        <div key={k.label} className="card p-4" style={{ animation: `rise .6s ${i * 50}ms both` }}>
          <div className="mb-2 text-gold [&>svg]:h-4 [&>svg]:w-4">{k.icon}</div>
          <Stat label={k.label} value={k.value} sub={k.sub} accent={k.accent} />
        </div>
      ))}
    </div>
  );
}

/* ---------- Insights ---------- */
export function Insights({ a }: { a: Analytics }) {
  if (!a.insights.length) return null;
  const tone = {
    good: { bar: "var(--win)", bg: "rgb(74 222 128 / 0.06)" },
    bad: { bar: "var(--loss)", bg: "rgb(248 113 113 / 0.06)" },
    neutral: { bar: "var(--gold)", bg: "rgb(230 180 80 / 0.05)" },
  };
  return (
    <Card>
      <CardHeader icon={<Sparkles />} title="Insights" subtitle="Patterns spotted automatically in this sample" />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {a.insights.map((i, k) => (
          <div
            key={k}
            className="relative overflow-hidden rounded-xl border border-line p-4"
            style={{ background: tone[i.tone].bg, animation: `rise .6s ${k * 60}ms both` }}
          >
            <div className="absolute left-0 top-3 bottom-3 w-[3px] rounded-r" style={{ background: tone[i.tone].bar }} />
            <div className="text-sm font-semibold">{i.title}</div>
            <p className="mt-1 text-xs leading-relaxed text-muted">{i.body}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

/* ---------- Color & terminations ---------- */
export function ColorCard({ a }: { a: Analytics }) {
  return (
    <Card>
      <CardHeader icon={<Target />} title="By color" subtitle="How you fare with each side" />
      <div className="space-y-5">
        {(["white", "black"] as Color[]).map((c) => {
          const r = a.byColor[c];
          return (
            <div key={c}>
              <div className="mb-2 flex items-center gap-2.5">
                <span className={`h-4 w-4 rounded-[4px] ring-1 ring-line-strong ${c === "white" ? "bg-[#ece7dc]" : "bg-[#24272c]"}`} />
                <span className="text-sm font-medium capitalize">{c}</span>
                <span className="text-xs text-muted tnum">{fmtNum(r.n)} games</span>
                <span className="ml-auto text-sm font-semibold tnum" style={{ color: scoreColor(score(r)) }}>
                  {fmtPct(score(r))}
                </span>
              </div>
              <ResultBar rec={r} height={10} showLabels />
            </div>
          );
        })}
      </div>
      {a.byTimeClass.length > 1 && (
        <div className="mt-6 border-t border-line pt-5">
          <div className="eyebrow mb-3">By time control</div>
          <div className="space-y-2.5">
            {a.byTimeClass.map(({ key, rec }) => (
              <div key={key} className="grid grid-cols-[72px_1fr_44px] items-center gap-3 text-xs">
                <span className="capitalize text-muted">{key}</span>
                <ResultBar rec={rec} height={6} />
                <span className="text-right font-medium tnum">{fmtPct(score(rec))}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

export function TerminationCard({ a }: { a: Analytics }) {
  const block = (title: string, items: { label: string; n: number }[], color: string) => {
    const total = items.reduce((s, i) => s + i.n, 0);
    return (
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-sm font-medium">{title}</span>
          <span className="text-xs text-muted tnum">{total}</span>
        </div>
        {items.length === 0 ? (
          <div className="text-xs text-faint">None</div>
        ) : (
          <div className="space-y-2">
            {items.slice(0, 4).map((i) => (
              <div key={i.label} className="text-xs">
                <div className="mb-1 flex justify-between">
                  <span className="text-muted">{i.label}</span>
                  <span className="tnum">{fmtPct(i.n / total)}</span>
                </div>
                <div className="h-1.5 rounded-full bg-surface-3">
                  <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${(i.n / total) * 100}%`, background: color }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };
  return (
    <Card>
      <CardHeader icon={<Activity />} title="How games end" subtitle="Your wins, losses and draws by finish" />
      <div className="grid gap-6 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
        {block("Wins", a.winTerminations, "var(--win)")}
        {block("Losses", a.lossTerminations, "var(--loss)")}
        {block("Draws", a.drawTerminations, "var(--draw)")}
      </div>
    </Card>
  );
}

/* ---------- Openings ---------- */
export function OpeningsCard({ a, onOpen }: { a: Analytics; onOpen: (g: Game) => void }) {
  const [color, setColor] = useState<Color>("white");
  const [open, setOpen] = useState<string | null>(null);
  const [sort, setSort] = useState<"n" | "score">("n");
  const rows = a.openings
    .filter((o) => o.color === color)
    .sort((x, y) => (sort === "n" ? y.n - x.n : y.n >= 3 && x.n >= 3 ? score(y) - score(x) : y.n - x.n))
    .slice(0, 12);
  const max = Math.max(1, ...rows.map((r) => r.n));

  return (
    <Card>
      <CardHeader
        icon={<Book />}
        title="Opening repertoire"
        subtitle="Grouped by opening family — expand for variations"
        right={
          <div className="flex gap-2">
            <div className="flex rounded-lg bg-surface-2 p-0.5 text-xs">
              {(["white", "black"] as Color[]).map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 capitalize transition ${color === c ? "bg-surface-3 text-text" : "text-muted hover:text-text"}`}
                >
                  <span className={`h-2.5 w-2.5 rounded-sm ${c === "white" ? "bg-[#ece7dc]" : "bg-[#3a3f46]"}`} />
                  {c}
                </button>
              ))}
            </div>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as "n" | "score")}
              className="hidden sm:block rounded-lg border border-line bg-surface-2 px-2 text-xs text-muted outline-none"
              aria-label="Sort openings"
            >
              <option value="n">Most played</option>
              <option value="score">Best score</option>
            </select>
          </div>
        }
      />
      {rows.length === 0 ? (
        <Empty>No games with {color} in this filter.</Empty>
      ) : (
        <div className="-mx-2">
          <div className="hidden grid-cols-[1fr_140px_80px_70px_28px] gap-4 px-2 pb-2 text-[11px] text-faint sm:grid">
            <span>Opening</span>
            <span>Results</span>
            <span className="text-right">Score</span>
            <span className="text-right">Avg opp</span>
            <span />
          </div>
          {rows.map((o) => (
            <OpeningRow key={o.family} o={o} max={max} open={open === o.family} onToggle={() => setOpen(open === o.family ? null : o.family)} onOpen={onOpen} />
          ))}
        </div>
      )}
      {a.firstMoves.length > 0 && (
        <div className="mt-6 border-t border-line pt-5">
          <div className="eyebrow mb-3">First moves as {color}</div>
          <div className="flex flex-wrap gap-2">
            {a.firstMoves
              .filter((f) => f.color === color)
              .slice(0, 8)
              .map((f) => (
                <div key={f.move} className="rounded-xl border border-line bg-surface-2 px-3 py-2">
                  <div className="font-mono text-sm">{f.move}</div>
                  <div className="mt-0.5 text-[11px] text-muted tnum">
                    {f.rec.n} games · <span style={{ color: scoreColor(score(f.rec)) }}>{fmtPct(score(f.rec))}</span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </Card>
  );
}

function OpeningRow({ o, max, open, onToggle, onOpen }: { o: OpeningStat; max: number; open: boolean; onToggle: () => void; onOpen: (g: Game) => void }) {
  const s = score(o);
  return (
    <div className={`rounded-xl transition ${open ? "bg-surface-2" : "hover:bg-surface-2/60"}`}>
      <button onClick={onToggle} className="grid w-full grid-cols-[1fr_auto] items-center gap-4 px-2 py-2.5 text-left sm:grid-cols-[1fr_140px_80px_70px_28px]">
        <div className="min-w-0">
          <div className="truncate text-sm font-medium">{o.family}</div>
          <div className="mt-1 flex items-center gap-2">
            <div className="h-1 rounded-full bg-gold/60" style={{ width: `${Math.max(4, (o.n / max) * 100)}px` }} />
            <span className="text-[11px] text-muted tnum">{o.n} games</span>
            {o.eco && <span className="text-[10px] text-faint font-mono">{o.eco}</span>}
          </div>
        </div>
        <div className="hidden sm:block">
          <ResultBar rec={o} height={6} />
        </div>
        <div className="text-right text-sm font-semibold tnum" style={{ color: scoreColor(s) }}>
          {fmtPct(s)}
        </div>
        <div className="hidden text-right text-xs text-muted tnum sm:block">{o.avgOpp || "—"}</div>
        <ChevronDown className={`hidden h-4 w-4 text-faint transition sm:block ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="px-2 pb-3">
          <div className="space-y-1 border-l border-line-strong pl-3">
            {o.variations.map((v) => (
              <div key={v.name} className="flex items-center gap-3 text-xs">
                <span className="truncate text-muted">{v.name}</span>
                <span className="ml-auto shrink-0 text-faint tnum">{v.n}×</span>
                <span className="w-10 shrink-0 text-right font-medium tnum" style={{ color: scoreColor(v.score) }}>
                  {fmtPct(v.score)}
                </span>
              </div>
            ))}
          </div>
          {o.sampleGame && (
            <button onClick={() => onOpen(o.sampleGame!)} className="mt-3 text-xs font-medium text-gold hover:underline">
              Replay most recent game in this opening →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- Habits ---------- */
export function HabitsSection({ a }: { a: Analytics }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="lg:col-span-2">
        <CardHeader icon={<Calendar />} title="Activity" subtitle="Games per day over the past year" />
        <ActivityCalendar days={a.days} />
      </Card>
      <Card className="lg:col-span-2">
        <CardHeader icon={<Clock />} title="When you play" subtitle="Day of week × hour of day" />
        <WeekHourHeatmap heat={a.heat} />
      </Card>
      <Card>
        <CardHeader icon={<Crosshair />} title="Versus rating gap" subtitle="Score by opponent rating minus yours" />
        <ScoreBars buckets={a.ratingGap} xLabel="Opponent rating relative to you" />
      </Card>
      <Card>
        <CardHeader icon={<Activity />} title="Game length" subtitle="Score by number of moves" />
        <ScoreBars buckets={a.lengthBuckets} xLabel="Full moves" />
      </Card>
    </div>
  );
}

/* ---------- Opponents ---------- */
export function OpponentsSection({ a, platform, onOpen }: { a: Analytics; platform: Platform; onOpen: (g: Game) => void }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-1">
        <CardHeader icon={<Users />} title="Frequent opponents" subtitle="Your most-faced rivals" />
        {a.opponents.length === 0 ? (
          <Empty>No opponents yet</Empty>
        ) : (
          <div className="-mx-2 space-y-0.5">
            {a.opponents.slice(0, 8).map((o) => (
              <a
                key={o.username}
                href={o.username.startsWith("Stockfish") ? undefined : `/${platform}/${encodeURIComponent(o.username)}`}
                className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm hover:bg-surface-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 truncate font-medium">
                    <TitleBadge title={o.title} />
                    {o.username}
                  </div>
                  <div className="text-[11px] text-muted tnum">
                    {o.rec.n} games · avg {o.avgRating || "—"}
                  </div>
                </div>
                <div className="w-20">
                  <ResultBar rec={o.rec} height={5} />
                </div>
                <span className="w-10 text-right text-xs font-semibold tnum" style={{ color: scoreColor(score(o.rec)) }}>
                  {o.rec.win}-{o.rec.loss}
                </span>
              </a>
            ))}
          </div>
        )}
      </Card>
      <Card>
        <CardHeader icon={<Trophy />} title="Best wins" subtitle="Highest-rated opponents you beat" />
        <GameMiniList games={a.bestWins} onOpen={onOpen} empty="No rated wins in sample" />
      </Card>
      <Card>
        <CardHeader icon={<Flame />} title="Toughest losses" subtitle="Biggest upsets against you" />
        <GameMiniList games={a.upsetLosses} onOpen={onOpen} empty="No losses — impressive" showGap />
      </Card>
    </div>
  );
}

function GameMiniList({ games, onOpen, empty, showGap }: { games: Game[]; onOpen: (g: Game) => void; empty: string; showGap?: boolean }) {
  if (!games.length) return <Empty>{empty}</Empty>;
  return (
    <div className="-mx-2 space-y-0.5">
      {games.map((g) => (
        <button key={g.id} onClick={() => onOpen(g)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-surface-2">
          <ResultDot result={g.result} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 truncate font-medium">
              <TitleBadge title={g.opponent.title} />
              {g.opponent.username}
            </div>
            <div className="text-[11px] text-muted">
              {fmtDate(g.endTime)} · <span className="capitalize">{g.timeClass}</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm font-semibold tnum">{g.opponent.rating}</div>
            {showGap && g.rating && g.opponent.rating && <div className="text-[11px] text-loss tnum">{signed(g.opponent.rating - g.rating)}</div>}
          </div>
        </button>
      ))}
    </div>
  );
}

export { timeAgo };
