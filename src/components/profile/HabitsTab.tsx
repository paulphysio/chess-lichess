"use client";

import { useMemo } from "react";
import type { Game } from "@/lib/types";
import { score, type Analytics } from "@/lib/analytics";
import { clockReport, tiltReport } from "@/lib/habits";
import { fmtPct } from "@/lib/format";
import { ActivityCalendar, ScoreBars, WeekHourHeatmap } from "../charts/small";
import { ClockCurve } from "../charts/ClockCurve";
import { Block, Section, Stat, Tone } from "../ui";

export function HabitsTab({ a, games }: { a: Analytics; games: Game[] }) {
  const tilt = useMemo(() => tiltReport(games), [games]);
  const clock = useMemo(() => clockReport(games), [games]);
  return (
    <>
      {tilt && (
        <Section kicker="Mindset" title="Tilt meter" sub={`${tilt.sessions} sessions · ${tilt.avgSessionLength.toFixed(1)} games per session on average`}>
          <Tone tone={tilt.verdict.tone}>
            <div className="text-lg font-semibold">{tilt.verdict.title}</div>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">{tilt.verdict.body}</p>
          </Tone>
          <div className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-4">
            <Stat label="Fresh start" value={fmtPct(score(tilt.fresh))} sub={`${tilt.fresh.n} games`} />
            <Stat label="After a win" value={fmtPct(score(tilt.afterWin))} sub={`${tilt.afterWin.n} games`} />
            <Stat label="After a loss" value={fmtPct(score(tilt.afterLoss))} sub={`${tilt.afterLoss.n} games`} accent={score(tilt.afterLoss) < score(tilt.fresh) - 0.05 ? "var(--loss)" : undefined} />
            <Stat
              label="After 2+ losses"
              value={tilt.afterTwoLosses.n ? fmtPct(score(tilt.afterTwoLosses)) : "—"}
              sub={`${tilt.afterTwoLosses.n} games`}
              accent={tilt.afterTwoLosses.n && score(tilt.afterTwoLosses) < score(tilt.fresh) - 0.08 ? "var(--loss)" : undefined}
            />
          </div>
          <div className="mt-10">
            <Block title="Score by game number in a session" note="Where in a session you play your best chess.">
              <ScoreBars buckets={tilt.byIndex.map((b) => ({ label: `#${b.label}`, ...b.rec }))} />
            </Block>
          </div>
        </Section>
      )}

      {clock && (
        <Section kicker="Clock" title="Time management" sub={`From ${clock.games} timed games`}>
          <Tone tone={clock.verdict.tone}>
            <div className="text-lg font-semibold">{clock.verdict.title}</div>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">{clock.verdict.body}</p>
          </Tone>
          <div className="mt-8 grid grid-cols-2 gap-6 sm:grid-cols-4">
            <Stat label="Opening spend" value={`${Math.round(clock.openingSpend)}%`} sub="of base, first 10 moves" />
            <Stat label="Time trouble" value={fmtPct(clock.troubleRate)} sub="of games under 10%" />
            <Stat label="Score in trouble" value={clock.troubleScore.n ? fmtPct(score(clock.troubleScore)) : "—"} sub={`vs ${fmtPct(score(clock.calmScore))} otherwise`} />
            <Stat label="Flagged / flagging" value={`${clock.timeoutLosses} / ${clock.flagWins}`} sub="timeout losses / wins" />
          </div>
          <div className="mt-10">
            <ClockCurve me={clock.curveMe} opp={clock.curveOpp} />
          </div>
        </Section>
      )}

      <Section kicker="Activity" title="When you play">
        <Block title="Games per day" note="The past year">
          <ActivityCalendar days={a.days} />
        </Block>
        <div className="mt-10">
          <Block title="Day × hour">
            <WeekHourHeatmap heat={a.heat} />
          </Block>
        </div>
      </Section>

      <Section kicker="Matchups" title="Rating gap & game length">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-2">
          <Block title="Versus rating gap" note="Opponent's rating minus yours">
            <ScoreBars buckets={a.ratingGap} />
          </Block>
          <Block title="By game length" note="Full moves played">
            <ScoreBars buckets={a.lengthBuckets} />
          </Block>
        </div>
      </Section>
    </>
  );
}
