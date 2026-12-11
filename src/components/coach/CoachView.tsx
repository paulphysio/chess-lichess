"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Platform, PlayerData, TimeClass } from "@/lib/types";
import { usePlayer } from "@/lib/usePlayer";
import { MILESTONES, buildPlan, coachReport, normsAt, ratingTrend, startScan, stopScan, useScan } from "@/lib/coach";
import { clockReport, tiltReport } from "@/lib/habits";
import { styleReport } from "@/lib/style";
import { setGoal, useGoal, usePuzzles } from "@/lib/storage";
import { TIME_CLASS_LABEL, fmtDate, fmtNum } from "@/lib/format";
import { CLS_META, type Phase } from "@/lib/review";
import { Avatar } from "../Avatar";
import { gameHref } from "../GameRow";
import { Radar } from "../charts/Radar";
import { Block, Button, Meter, Section, Segmented, Stat, Tone } from "../ui";
import { Cap, Check, ChevronDown, Zap } from "../icons";
import { ClsIcon } from "../review/parts";

export function CoachView({ platform, username }: { platform: Platform; username: string }) {
  const { state } = usePlayer(platform, username);
  if (state.status === "loading")
    return (
      <div className="mx-auto max-w-4xl px-4 pt-10 sm:px-6">
        <div className="kicker">Coach</div>
        <div className="mt-2 font-display text-4xl">Reading {username}&apos;s games…</div>
        <div className="shimmer mt-8 h-40 rounded-xl" />
      </div>
    );
  if (state.status === "error") return <div className="mx-auto max-w-md px-4 py-24 text-center text-muted">{state.error}</div>;
  return <Loaded data={state.data} />;
}

function mainClass(data: PlayerData): TimeClass {
  const counts = new Map<TimeClass, number>();
  for (const g of data.games) if (g.timeClass !== "other") counts.set(g.timeClass, (counts.get(g.timeClass) ?? 0) + 1);
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  return top ?? ((data.ratings.find((r) => ["rapid", "blitz", "bullet"].includes(r.key))?.key as TimeClass) || "rapid");
}

function Loaded({ data }: { data: PlayerData }) {
  const p = data.profile;
  const scan = useScan();
  const owner = `${p.platform}:${p.username.toLowerCase()}`;
  const puzzles = usePuzzles(owner);
  const [tc, setTc] = useState<TimeClass>(() => mainClass(data));
  const classes = data.ratings.filter((r) => ["bullet", "blitz", "rapid", "daily", "classical"].includes(r.key));
  const rating = data.ratings.find((r) => r.key === tc)?.current ?? 1200;
  const games = useMemo(() => data.games.filter((g) => g.timeClass === tc), [data.games, tc]);

  const report = useMemo(() => coachReport(p.platform, data.games), [p.platform, data.games, scan.version]); // eslint-disable-line react-hooks/exhaustive-deps
  const tilt = useMemo(() => tiltReport(data.games), [data.games]);
  const clock = useMemo(() => clockReport(games), [games]);
  const style = useMemo(() => styleReport(data.games, { avgLeftAtEnd: clock?.avgLeftAtEnd }), [data.games, clock]);
  const trend = ratingTrend(data.history.find((h) => h.key === tc));
  const due = puzzles.filter((x) => x.due <= Date.now()).length;

  const plan = buildPlan({
    report,
    rating,
    tiltStop: tilt?.stopRule,
    clockBad: clock?.verdict.tone === "bad",
    badHabits: style?.habits.filter((h) => h.status === "bad") ?? [],
    dueCount: due,
    platform: p.platform,
    username: p.username,
  });

  const scanning = scan.running && scan.owner === owner;
  const reviewed = report?.games ?? 0;

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6">
      <header className="pt-8 sm:pt-12">
        <div className="flex items-center gap-3">
          <Avatar src={p.avatar} name={p.username} size={40} />
          <div className="min-w-0">
            <div className="kicker">Coach</div>
            <Link href={`/${p.platform}/${encodeURIComponent(p.username)}`} className="truncate text-sm text-muted">
              {p.username}
            </Link>
          </div>
        </div>
        <h1 className="mt-6 font-display text-[length:calc(40px*var(--ts))] leading-[1.02] tracking-tight sm:text-6xl">
          The road to <span className="gold-text italic">grandmaster</span>
        </h1>
        <p className="mt-3 max-w-xl text-muted">
          A plan built from your own games: what you get wrong, which positions you misjudge, and exactly what to train next.
        </p>
        {classes.length > 1 && (
          <div className="mt-6">
            <Segmented size="sm" value={tc} onChange={setTc} options={classes.map((r) => ({ value: r.key as TimeClass, label: `${TIME_CLASS_LABEL[r.key as TimeClass]} ${r.current}` }))} />
          </div>
        )}
      </header>

      {/* Deep scan */}
      <div className="mt-8 border-y border-line py-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="grid h-11 w-11 place-items-center rounded-full bg-gold/15 text-gold">
            <Zap className="h-5 w-5" />
          </div>
          <div className="min-w-[200px] flex-1">
            <div className="font-semibold">{reviewed >= 15 ? `${reviewed} games analysed by Stockfish` : "Deep scan your recent games"}</div>
            <div className="text-sm text-muted">
              {scanning
                ? `Analysing ${scan.done}/${scan.total}${scan.current ? ` · ${scan.current}` : ""}`
                : reviewed >= 15
                  ? "Scan again after new games to keep your plan up to date."
                  : "Stockfish reviews your last 20 games on this device to find your mistake patterns. Takes 2–4 minutes."}
            </div>
          </div>
          {scanning ? (
            <Button variant="ghost" size="sm" onClick={stopScan}>
              Stop
            </Button>
          ) : (
            <Button size="sm" onClick={() => startScan(p.platform, p.username, data.games, 20)}>
              {reviewed ? "Scan new games" : "Start deep scan"}
            </Button>
          )}
        </div>
        {scanning && (
          <div className="mt-4">
            <Meter value={scan.done} max={Math.max(1, scan.total)} />
          </div>
        )}
      </div>

      <Ladder rating={rating} trend={trend} tc={tc} owner={owner} />

      {report ? (
        <>
          <Section kicker="Benchmarks" title="You vs. the next level" sub={`From ${report.games} engine-reviewed games. Norms are approximate online averages.`}>
            <Benchmarks rating={rating} report={report} />
          </Section>

          <Section kicker="Mistakes" title="What keeps costing you" sub="Every mistake and blunder, grouped by what went wrong.">
            <Mistakes report={report} platform={p.platform} username={p.username} />
          </Section>
        </>
      ) : (
        <Section kicker="Mistakes" title="What keeps costing you">
          <p className="text-sm text-muted">Run a deep scan (or review a few games) to unlock your mistake patterns, phase accuracy and personalised puzzles.</p>
        </Section>
      )}

      {style && (
        <Section kicker="Positional" title="Positional habits" sub="How your positions compare with the principles strong players follow.">
          <Habits habits={style.habits} />
        </Section>
      )}

      <Section kicker="Plan" title="Your training plan" sub="Do these in order. Each one targets a weakness found in your games.">
        <div className="space-y-0 divide-y divide-line">
          {plan.map((item, i) => (
            <div key={item.id} className="flex gap-4 py-5">
              <span className="font-display text-3xl leading-none text-gold tnum">{i + 1}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[length:calc(16px*var(--ts))] font-semibold">{item.title}</span>
                  {item.minutes > 0 && <span className="text-xs text-faint">{item.minutes} min/day</span>}
                </div>
                <p className="mt-1 text-sm text-muted">{item.why}</p>
                <p className="mt-2 text-sm leading-relaxed">{item.drill}</p>
                {item.href && (
                  <Button href={item.href} size="sm" className="mt-3">
                    {item.cta}
                  </Button>
                )}
              </div>
            </div>
          ))}
          {plan.length === 0 && <p className="py-4 text-sm text-muted">Run a deep scan to generate your plan.</p>}
        </div>
      </Section>

      {style && (
        <Section kicker="Style" title={style.archetype.name} sub={`Your games resemble ${style.archetype.gm}. ${style.archetype.blurb}`}>
          <div className="grid items-center gap-8 sm:grid-cols-[260px_1fr]">
            <Radar axes={style.axes} size={260} />
            <Tone tone="neutral">
              <div className="font-semibold">Study {style.archetype.study}</div>
              <p className="mt-1 text-sm text-muted">Great players are complete players. Their games will teach you {style.archetype.studyWhy}</p>
            </Tone>
          </div>
        </Section>
      )}

      {report && (report.brilliants.length > 0 || report.saves.length > 0) && (
        <Section kicker="Highlights" title="What you do well">
          <div className="divide-y divide-line">
            {report.brilliants.map((b) => (
              <Link key={`${b.game.id}-${b.ply}`} href={`${gameHref(p.platform, p.username, b.game)}?ply=${b.ply + 1}`} className="flex items-center gap-3 py-3 text-sm">
                <ClsIcon cls="brilliant" size={22} />
                <span className="font-mono font-semibold">{b.san}</span>
                <span className="truncate text-muted">vs {b.game.opponent.username}</span>
                <span className="ml-auto text-xs text-faint">{fmtDate(b.game.endTime, { month: "short", day: "numeric" })}</span>
              </Link>
            ))}
            {report.saves.length > 0 && (
              <div className="py-3 text-sm text-muted">
                <span className="text-win">Resilient:</span> you saved {report.saves.length} lost position{report.saves.length > 1 ? "s" : ""} in this sample.
              </div>
            )}
          </div>
        </Section>
      )}
    </div>
  );
}

function Ladder({ rating, trend, tc, owner }: { rating: number; trend: number | null; tc: string; owner: string }) {
  const next = MILESTONES.find((m) => m.r > rating) ?? MILESTONES[MILESTONES.length - 1];
  const cur = [...MILESTONES].reverse().find((m) => m.r <= rating);
  const goalKey = `${owner}:${tc}`;
  const goal = useGoal(goalKey);
  const [editing, setEditing] = useState(false);
  const [target, setTarget] = useState(String(next.r > rating ? next.r : Math.ceil((rating + 50) / 50) * 50));
  const [months, setMonths] = useState("3");
  const beyond = rating >= MILESTONES[MILESTONES.length - 1].r;
  const eta = !beyond && trend && trend > 0 ? Math.ceil((next.r - rating) / trend) : null;
  const max = Math.max(2600, rating + 150);
  const min = Math.max(400, Math.min(rating - 300, 800));
  const pos = (r: number) => Math.max(0, Math.min(100, ((r - min) / (max - min)) * 100));
  let lastLabel = -100;
  const marks = MILESTONES.filter((m) => m.r >= min).map((m) => {
    const show = pos(m.r) - lastLabel >= 8;
    if (show) lastLabel = pos(m.r);
    return { ...m, show };
  });

  return (
    <Section kicker="Where you stand" title={cur ? cur.label : "Getting started"} sub={`${TIME_CLASS_LABEL[tc as TimeClass] ?? tc} ${rating}. Online ratings aren't FIDE ratings, but the skills that separate each level are the same.`}>
      <div className="relative mx-3 mt-2 h-14">
        <div className="absolute inset-x-0 top-6 h-1.5 rounded-full bg-surface-2" />
        <div className="absolute left-0 top-6 h-1.5 rounded-full bg-gradient-to-r from-gold/40 to-gold" style={{ width: `${pos(rating)}%` }} />
        {marks.map((m) => (
          <div key={m.r} className="absolute top-0 -translate-x-1/2 text-center" style={{ left: `${pos(m.r)}%` }}>
            <div className={`text-[length:calc(10px*var(--ts))] tnum ${m.r <= rating ? "text-gold" : "text-faint"} ${m.show ? "" : "invisible"}`}>{m.r}</div>
            <div className={`mx-auto mt-1 h-3.5 w-px ${m.r <= rating ? "bg-gold" : "bg-line-strong"}`} />
          </div>
        ))}
        <div className="absolute top-[18px] -translate-x-1/2" style={{ left: `${pos(rating)}%` }}>
          <div className="h-4 w-4 rounded-full border-[3px] border-bg bg-gold shadow-[0_0_20px_rgb(232_180_79/0.7)]" />
        </div>
        <div className="absolute top-10 -translate-x-1/2 text-[length:calc(10px*var(--ts))] text-gold" style={{ left: `${pos(2500)}%` }}>GM</div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-3">
        <Stat label={beyond ? "Level" : "Next milestone"} value={beyond ? "GM+" : next.r} sub={beyond ? "Above GM level" : next.label} />
        <Stat label={beyond ? "Above 2500" : "Points to go"} value={beyond ? `+${rating - next.r}` : next.r - rating} />
        <Stat
          label="Current pace"
          value={trend == null ? "—" : `${trend > 0 ? "+" : ""}${Math.round(trend)}`}
          sub={eta ? `per month · ~${eta} month${eta > 1 ? "s" : ""} to ${next.r}` : "per month (last 90 days)"}
          accent={trend != null ? (trend > 0 ? "var(--win)" : "var(--loss)") : undefined}
        />
      </div>

      <div className="mt-8 border-t border-line pt-6">
        {goal && !editing ? (
          <GoalView goal={goal} rating={rating} trend={trend} onEdit={() => setEditing(true)} onClear={() => setGoal(goalKey, null)} />
        ) : editing ? (
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const t = Number(target);
              if (!t || t <= rating) return;
              setGoal(goalKey, { timeClass: tc, target: t, by: Date.now() + Number(months) * 30 * 864e5, start: Date.now(), startRating: rating });
              setEditing(false);
            }}
          >
            <label className="text-sm">
              <div className="eyebrow mb-1">Target rating</div>
              <input value={target} onChange={(e) => setTarget(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className="h-10 w-28 rounded-full text-base bg-surface px-4 tnum outline-none ring-1 ring-line focus:ring-gold/60" />
            </label>
            <label className="text-sm">
              <div className="eyebrow mb-1">By</div>
              <select value={months} onChange={(e) => setMonths(e.target.value)} className="h-10 rounded-full text-base bg-surface px-4 outline-none ring-1 ring-line">
                {[1, 3, 6, 12].map((m) => (
                  <option key={m} value={m}>
                    {m} month{m > 1 ? "s" : ""}
                  </option>
                ))}
              </select>
            </label>
            <Button type="submit">Set goal</Button>
            <Button variant="quiet" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </form>
        ) : (
          <Button variant="ghost" onClick={() => setEditing(true)}>
            <Cap className="h-4 w-4" /> Set a rating goal
          </Button>
        )}
      </div>
    </Section>
  );
}

function GoalView({ goal, rating, trend, onEdit, onClear }: { goal: { target: number; by: number; start: number; startRating: number }; rating: number; trend: number | null; onEdit: () => void; onClear: () => void }) {
  const done = rating >= goal.target;
  const daysLeft = Math.max(0, Math.round((goal.by - Date.now()) / 864e5));
  const needed = daysLeft ? ((goal.target - rating) / daysLeft) * 30 : Infinity;
  const progress = ((rating - goal.startRating) / Math.max(1, goal.target - goal.startRating)) * 100;
  const onTrack = trend != null && trend >= needed;
  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-3">
        <span className="eyebrow">Goal</span>
        <span className="text-2xl font-semibold tnum">{goal.target}</span>
        <span className="text-sm text-muted">by {fmtDate(goal.by)}</span>
        <button onClick={onEdit} className="ml-auto text-xs text-muted underline">
          Edit
        </button>
        <button onClick={onClear} className="text-xs text-muted underline">
          Remove
        </button>
      </div>
      <div className="mt-3">
        <Meter value={Math.max(0, progress)} color={done ? "var(--win)" : "var(--gold)"} height={8} />
      </div>
      <p className="mt-2 text-sm text-muted">
        {done ? (
          <span className="text-win">Goal reached — set the next one.</span>
        ) : (
          <>
            {goal.target - rating} points to go in {daysLeft} days — you need <span className="text-text tnum">+{Math.round(needed)}</span>/month.{" "}
            {trend != null && (onTrack ? <span className="text-win">You&apos;re on track.</span> : <span className="text-loss">Current pace: {Math.round(trend)}/month.</span>)}
          </>
        )}
      </p>
    </div>
  );
}

function Benchmarks({ rating, report }: { rating: number; report: NonNullable<ReturnType<typeof coachReport>> }) {
  const now = normsAt(rating);
  const next = normsAt(rating + 200);
  const bl = report.perGame.blunder + report.perGame.miss;
  const phases: Phase[] = ["opening", "middlegame", "endgame"];
  return (
    <div className="space-y-10">
      <div className="grid gap-8 sm:grid-cols-2">
        <Compare label="Accuracy" you={report.accuracy} now={now.accuracy} next={next.accuracy} fmt={(v) => `${v.toFixed(1)}%`} higher />
        <Compare label="Blunders + misses per game" you={bl} now={now.blunders} next={next.blunders} fmt={(v) => v.toFixed(2)} />
      </div>
      <div>
        <div className="eyebrow mb-4">Accuracy by phase</div>
        <div className="space-y-4">
          {phases.map((ph) => {
            const v = report.phaseAcc[ph];
            const weak = report.weakestPhase === ph;
            return (
              <div key={ph} className="grid grid-cols-[96px_1fr_48px] items-center gap-4">
                <span className={`text-sm capitalize ${weak ? "font-semibold text-loss" : "text-muted"}`}>{ph}</span>
                <Meter value={v ?? 0} color={weak ? "var(--loss)" : "var(--gold)"} height={8} />
                <span className="text-right text-sm font-semibold tnum">{v != null ? v.toFixed(0) : "—"}</span>
              </div>
            );
          })}
        </div>
        {report.weakestPhase && (
          <p className="mt-4 text-sm text-muted">
            Your <span className="text-text">{report.weakestPhase}</span> is where most points leak.{" "}
            {report.weakestPhase === "opening"
              ? "Learn the ideas behind your openings, not just the moves."
              : report.weakestPhase === "endgame"
                ? "Basic endgame technique is the fastest rating gain available."
                : "Slow down in the middlegame: look for your opponent's threats before your own plans."}
          </p>
        )}
      </div>
      <div>
        <div className="eyebrow mb-3">Move quality per game</div>
        <div className="grid grid-cols-3 gap-y-4 sm:grid-cols-5">
          {(["brilliant", "great", "inaccuracy", "mistake", "blunder"] as const).map((c) => (
            <div key={c} className="flex items-center gap-2.5">
              <ClsIcon cls={c} size={22} />
              <div>
                <div className="text-lg font-semibold tnum" style={{ color: CLS_META[c].color }}>
                  {report.perGame[c].toFixed(c === "brilliant" || c === "great" ? 2 : 1)}
                </div>
                <div className="text-[length:calc(11px*var(--ts))] text-muted">{CLS_META[c].label}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Compare({ label, you, now, next, fmt, higher }: { label: string; you: number; now: number; next: number; fmt: (v: number) => string; higher?: boolean }) {
  const good = higher ? you >= next : you <= next;
  const ok = higher ? you >= now : you <= now;
  return (
    <div>
      <div className="eyebrow">{label}</div>
      <div className="mt-1 text-4xl font-semibold tracking-tight tnum" style={{ color: good ? "var(--win)" : ok ? "var(--gold)" : "var(--loss)" }}>
        {fmt(you)}
      </div>
      <div className="mt-2 space-y-1 text-xs text-muted tnum">
        <div>Typical at your rating: {fmt(now)}</div>
        <div>Typical 200 points higher: {fmt(next)}</div>
      </div>
    </div>
  );
}

function Mistakes({ report, platform, username }: { report: NonNullable<ReturnType<typeof coachReport>>; platform: Platform; username: string }) {
  const max = Math.max(1, ...report.themes.map((t) => t.n));
  const EXPLAIN: Record<string, string> = {
    "Hung material": "Leaving pieces or pawns where they can be taken for free.",
    "Missed tactic": "A winning combination was available and went unnoticed.",
    "Missed mate": "You had a forced checkmate and played something else.",
    "Allowed mate": "Your king was left open to a forced mate.",
    "Opening error": "Inaccuracies in the first moves that hand over the initiative.",
    "Endgame technique": "Errors in simplified positions — converting or holding.",
    Positional: "Misjudging the position: weak squares, bad trades, passive pieces, wrong plans.",
  };
  return (
    <div className="space-y-10">
      <div className="space-y-5">
        {report.themes.map((t, i) => (
          <div key={t.theme} className="rise" style={{ animationDelay: `${i * 60}ms` }}>
            <div className="mb-1.5 flex items-baseline gap-3">
              <span className="font-semibold">{t.theme}</span>
              <span className="ml-auto text-sm tnum">
                {t.n} <span className="text-muted">· {t.perGame.toFixed(2)}/game</span>
              </span>
            </div>
            <Meter value={t.n} max={max} color={i === 0 ? "var(--loss)" : "var(--gold)"} />
            <p className="mt-1.5 text-xs text-muted">{EXPLAIN[t.theme]}</p>
          </div>
        ))}
        {report.timePressureShare >= 0.25 && (
          <Tone tone="bad">
            <div className="text-sm">
              <span className="font-semibold">{Math.round(report.timePressureShare * 100)}%</span> of your mistakes happened in time trouble.
            </div>
          </Tone>
        )}
        {report.failedConversions.length > 0 && (
          <Tone tone="bad">
            <div className="text-sm">
              You were winning in <span className="font-semibold">{report.failedConversions.length}</span> game{report.failedConversions.length > 1 ? "s" : ""} you didn&apos;t win.
            </div>
          </Tone>
        )}
      </div>

      {report.examples.length > 0 && (
        <Block title="Learn from these" note="Your costliest moves. Open each one and find the better move yourself.">
          <div className="divide-y divide-line">
            {report.examples.map((e) => (
              <Link key={`${e.game.id}-${e.ply}`} href={`${gameHref(platform, username, e.game)}?ply=${e.ply + 1}`} className="flex items-center gap-3 py-3 text-sm">
                <span className="font-mono text-xs text-faint tnum">
                  {Math.floor(e.ply / 2) + 1}
                  {e.ply % 2 === 0 ? "." : "…"}
                </span>
                <span className="font-mono font-semibold text-loss">{e.san}</span>
                <span className="text-faint">→</span>
                <span className="font-mono font-semibold text-win">{e.bestSan}</span>
                <span className="hidden truncate text-muted sm:inline">vs {e.game.opponent.username}</span>
                <span className="ml-auto shrink-0 text-xs text-faint">{e.theme}</span>
              </Link>
            ))}
          </div>
        </Block>
      )}
    </div>
  );
}

function Habits({ habits }: { habits: NonNullable<ReturnType<typeof styleReport>>["habits"] }) {
  const [open, setOpen] = useState<string | null>(habits.find((h) => h.status === "bad")?.key ?? null);
  return (
    <div className="divide-y divide-line">
      {habits.map((h) => (
        <div key={h.key}>
          <button onClick={() => setOpen(open === h.key ? null : h.key)} className="flex w-full items-center gap-3 py-4 text-left">
            <span
              className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[length:calc(11px*var(--ts))] font-bold ${
                h.status === "good" ? "bg-win/15 text-win" : h.status === "ok" ? "bg-gold/15 text-gold" : "bg-loss/15 text-loss"
              }`}
            >
              {h.status === "good" ? <Check className="h-3.5 w-3.5" /> : h.status === "ok" ? "~" : "!"}
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-medium">{h.title}</div>
              <div className="truncate text-xs text-muted">{h.value}</div>
            </div>
            <ChevronDown className={`h-4 w-4 shrink-0 text-faint transition ${open === h.key ? "rotate-180" : ""}`} />
          </button>
          {open === h.key && (
            <div className="fade space-y-3 pb-5 pl-9 text-sm">
              <p className="text-muted">{h.principle}</p>
              <p>
                <span className="font-semibold text-gold">How to improve: </span>
                {h.fix}
              </p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export { fmtNum };
