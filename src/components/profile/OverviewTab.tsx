"use client";

import { useMemo } from "react";
import type { Game, PlayerData } from "@/lib/types";
import { score, type Analytics } from "@/lib/analytics";
import { styleReport } from "@/lib/style";
import { clockReport } from "@/lib/habits";
import { fmtNum, fmtPct } from "@/lib/format";
import { RatingChart } from "../charts/RatingChart";
import { Donut, ResultBar, scoreColor } from "../charts/small";
import { Radar } from "../charts/Radar";
import { Block, Section, Stat, Tone } from "../ui";

export function OverviewTab({ data, a, games, tc }: { data: PlayerData; a: Analytics; games: Game[]; tc: string }) {
  const history = tc === "all" ? data.history : data.history.filter((h) => h.key === tc);
  const clock = useMemo(() => clockReport(games), [games]);
  const style = useMemo(() => styleReport(games, { avgLeftAtEnd: clock?.avgLeftAtEnd }), [games, clock]);
  const s = a.streaks;

  return (
    <>
      <Section kicker="Rating" title="The climb" sub={data.profile.platform === "chesscom" ? `Rebuilt from ${data.sampleNote} — Chess.com doesn't publish rating history.` : "Full rating history from Lichess."}>
        <RatingChart key={tc} series={history} />
      </Section>

      <Section kicker="Results" title="Scorecard">
        <div className="grid items-center gap-8 md:grid-cols-[auto_1fr]">
          <div className="flex items-center gap-6">
            <Donut rec={a.total} size={140} />
            <div className="space-y-2 text-sm tnum">
              <div>
                <span className="inline-block w-14 text-win">{fmtNum(a.total.win)}</span>
                <span className="text-muted">wins</span>
              </div>
              <div>
                <span className="inline-block w-14 text-draw">{fmtNum(a.total.draw)}</span>
                <span className="text-muted">draws</span>
              </div>
              <div>
                <span className="inline-block w-14 text-loss">{fmtNum(a.total.loss)}</span>
                <span className="text-muted">losses</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3">
            <Stat label="Performance" value={a.performance ? fmtNum(a.performance) : "—"} sub="rating-equivalent" />
            <Stat label="Avg opponent" value={a.avgOpponent ? fmtNum(a.avgOpponent) : "—"} />
            <Stat
              label="Current streak"
              value={s.currentLen ? `${s.currentLen}${s.currentType?.[0].toUpperCase()}` : "—"}
              accent={s.currentType === "win" ? "var(--win)" : s.currentType === "loss" ? "var(--loss)" : undefined}
            />
            <Stat label="Best streak" value={s.longestWin || "—"} sub={`${s.longestUnbeaten} unbeaten max`} />
            <Stat label="Accuracy" value={a.accuracy.avg ? `${a.accuracy.avg.toFixed(1)}%` : "—"} sub={a.accuracy.count ? `${a.accuracy.count} analysed` : "review games to see"} />
            <Stat label="Game length" value={a.avgMoves || "—"} sub="moves on average" />
          </div>
        </div>
      </Section>

      {a.insights.length > 0 && (
        <Section kicker="Insights" title="What the numbers say">
          <div className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
            {a.insights.map((i, k) => (
              <Tone key={k} tone={i.tone}>
                <div className="text-[length:calc(15px*var(--ts))] font-semibold">{i.title}</div>
                <p className="mt-1 text-sm leading-relaxed text-muted">{i.body}</p>
              </Tone>
            ))}
          </div>
        </Section>
      )}

      {style && (
        <Section kicker="Playstyle" title={style.archetype.name} sub={`Plays like ${style.archetype.gm}. ${style.archetype.blurb}`}>
          <div className="grid items-center gap-8 md:grid-cols-[300px_1fr]">
            <div className="mx-auto w-full max-w-[300px]">
              <Radar axes={style.axes} />
            </div>
            <div className="space-y-6">
              <Tone tone="neutral">
                <div className="text-[length:calc(15px*var(--ts))] font-semibold">To round out your game, study {style.archetype.study}</div>
                <p className="mt-1 text-sm text-muted">Their games will teach you {style.archetype.studyWhy}</p>
              </Tone>
              <p className="text-xs text-faint">Based on {style.sample} games: aggression from checks, captures, gambits and opposite-side castling; endgame from how often your games reach one; speed from your clock.</p>
            </div>
          </div>
        </Section>
      )}

      <Section kicker="Breakdown" title="By color & finish">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-2">
          <Block title="By color">
            <div className="space-y-5">
              {(["white", "black"] as const).map((c) => {
                const r = a.byColor[c];
                return (
                  <div key={c}>
                    <div className="mb-2 flex items-center gap-2.5 text-sm">
                      <span className={`h-3.5 w-3.5 rounded-[3px] ring-1 ring-line-strong ${c === "white" ? "bg-[#eceae4]" : "bg-[#24272c]"}`} />
                      <span className="font-medium capitalize">{c}</span>
                      <span className="text-xs text-muted tnum">{r.n}</span>
                      <span className="ml-auto font-semibold tnum" style={{ color: scoreColor(score(r)) }}>
                        {fmtPct(score(r))}
                      </span>
                    </div>
                    <ResultBar rec={r} height={8} showLabels />
                  </div>
                );
              })}
              {a.byTimeClass.length > 1 && (
                <div className="space-y-2.5 pt-2">
                  {a.byTimeClass.map(({ key, rec }) => (
                    <div key={key} className="grid grid-cols-[64px_1fr_40px] items-center gap-3 text-xs">
                      <span className="capitalize text-muted">{key}</span>
                      <ResultBar rec={rec} height={5} />
                      <span className="text-right font-medium tnum">{fmtPct(score(rec))}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Block>
          <Block title="How games end">
            <div className="grid grid-cols-3 gap-5">
              {(
                [
                  ["Wins", a.winTerminations, "var(--win)"],
                  ["Losses", a.lossTerminations, "var(--loss)"],
                  ["Draws", a.drawTerminations, "var(--draw)"],
                ] as const
              ).map(([t, items, color]) => {
                const total = items.reduce((x, i) => x + i.n, 0);
                return (
                  <div key={t} className="min-w-0">
                    <div className="mb-3 text-xs text-muted">
                      {t} <span className="tnum text-text">{total}</span>
                    </div>
                    <div className="space-y-2.5">
                      {items.slice(0, 4).map((i) => (
                        <div key={i.label} className="text-[length:calc(11px*var(--ts))]">
                          <div className="mb-1 flex justify-between gap-1">
                            <span className="truncate text-muted">{i.label}</span>
                            <span className="tnum">{fmtPct(i.n / total)}</span>
                          </div>
                          <div className="h-1 rounded-full bg-surface-2">
                            <div className="h-full rounded-full" style={{ width: `${(i.n / total) * 100}%`, background: color }} />
                          </div>
                        </div>
                      ))}
                      {!items.length && <div className="text-[length:calc(11px*var(--ts))] text-faint">None</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          </Block>
        </div>
      </Section>
    </>
  );
}
