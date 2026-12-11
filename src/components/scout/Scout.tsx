"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Color, Platform, PlayerData } from "@/lib/types";
import { usePlayer } from "@/lib/usePlayer";
import { analyze, score, type Record3 } from "@/lib/analytics";
import { buildTree, findLeaks, type TreeNode } from "@/lib/tree";
import { clockReport, tiltReport } from "@/lib/habits";
import { fmtPct } from "@/lib/format";
import { Avatar } from "../Avatar";
import { ResultBar, scoreColor } from "../charts/small";
import { Section, Segmented, Stat, Tone, TitleBadge } from "../ui";

export function Scout({ platform, username }: { platform: Platform; username: string }) {
  const { state } = usePlayer(platform, username);
  if (state.status === "loading")
    return (
      <div className="mx-auto max-w-3xl px-4 pt-10 sm:px-6">
        <div className="kicker">Scouting report</div>
        <div className="mt-2 font-display text-4xl">Studying {username}…</div>
        <div className="shimmer mt-8 h-40 rounded-xl" />
      </div>
    );
  if (state.status === "error") return <div className="mx-auto max-w-md px-4 py-24 text-center text-muted">{state.error}</div>;
  return <Report data={state.data} />;
}

const pct = (r: Record3) => fmtPct(score(r), 0);

function line(path: string[]) {
  return path.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}.${s}` : s)).join(" ");
}

function Report({ data }: { data: PlayerData }) {
  const p = data.profile;
  const [mine, setMine] = useState<Color>("white");
  const theirs: Color = mine === "white" ? "black" : "white";
  const a = useMemo(() => analyze(data.games), [data.games]);
  const tree = useMemo(() => buildTree(data.games, theirs), [data.games, theirs]);
  const leaks = useMemo(() => findLeaks(tree, 3, 0.42), [tree]);
  const tilt = useMemo(() => tiltReport(data.games), [data.games]);
  const clock = useMemo(() => clockReport(data.games), [data.games]);
  const main = data.ratings.filter((r) => r.current && ["bullet", "blitz", "rapid", "daily"].includes(r.key)).sort((x, y) => (y.games ?? 0) - (x.games ?? 0))[0];

  const children = [...tree.children.values()].sort((x, y) => y.rec.n - x.rec.n);
  const fams = a.openings.filter((o) => o.color === theirs && o.n >= 3);
  const weakFam = [...fams].sort((x, y) => score(x) - score(y))[0];
  const strongFam = [...fams].sort((x, y) => score(y) - score(x))[0];

  // Recommendation: as white, pick the first move they handle worst (with enough games)
  const vsFirst = mine === "white" ? children.filter((c) => c.rec.n >= 3).sort((x, y) => score(x.rec) - score(y.rec))[0] : undefined;

  const longB = a.lengthBuckets.filter((b) => b.n >= 5);
  const shortScore = longB[0] ? score(longB[0]) : NaN;
  const longScore = longB.length ? score(longB[longB.length - 1]) : NaN;

  const plan: { title: string; body: string }[] = [];
  if (mine === "white" && vsFirst && score(vsFirst.rec) < 0.5)
    plan.push({ title: `Open with 1.${vsFirst.san}`, body: `They score only ${pct(vsFirst.rec)} against it as Black (${vsFirst.rec.n} games).` });
  if (mine === "black" && children[0])
    plan.push({
      title: `Prepare for 1.${children[0].san}`,
      body: `They open with it in ${fmtPct(children[0].rec.n / Math.max(1, tree.rec.n), 0)} of their White games.`,
    });
  if (leaks[0]) plan.push({ title: `Steer toward ${line(leaks[0].path)}`, body: `Their weakest line: ${pct(leaks[0].rec)} score in ${leaks[0].rec.n} games.` });
  if (weakFam && score(weakFam) < 0.45) plan.push({ title: `Aim for the ${weakFam.family}`, body: `As ${theirs} they score ${pct(weakFam)} in it.` });
  if (strongFam && score(strongFam) > 0.6) plan.push({ title: `Avoid the ${strongFam.family}`, body: `That's their comfort zone: ${pct(strongFam)} in ${strongFam.n} games.` });
  if (clock && clock.troubleRate > 0.25)
    plan.push({ title: "Keep it complicated", body: `They drop under 10% of their clock in ${fmtPct(clock.troubleRate, 0)} of games. Make them think.` });
  if (clock && clock.openingSpend < 8 && clock.troubleRate < 0.15) plan.push({ title: "Don't expect a time scramble", body: "They manage the clock well. Win it on the board." });
  if (Number.isFinite(shortScore) && Number.isFinite(longScore) && longScore + 0.08 < shortScore)
    plan.push({ title: "Play the long game", body: `They score ${fmtPct(shortScore, 0)} in short games but only ${fmtPct(longScore, 0)} in long ones. Trade into endgames.` });
  if (tilt?.stopRule) plan.push({ title: "Play them again after a loss", body: `Their results drop after ${tilt.stopRule} losses in a row.` });

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6">
      <header className="pt-8 sm:pt-12">
        <Link href={`/${p.platform}/${encodeURIComponent(p.username)}`} className="flex items-center gap-3">
          <Avatar src={p.avatar} name={p.username} size={44} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-semibold">
              <TitleBadge title={p.title} />
              {p.username}
            </div>
            {main && (
              <div className="text-xs text-muted">
                {main.label} {main.current} · {data.games.length} games studied
              </div>
            )}
          </div>
        </Link>
        <div className="kicker mt-8">Scouting report</div>
        <h1 className="mt-2 font-display text-[length:calc(40px*var(--ts))] leading-[1.02] tracking-tight sm:text-6xl">
          How to beat <span className="gold-text italic">{p.username}</span>
        </h1>
        <div className="mt-6 flex items-center gap-3 text-sm text-muted">
          You play
          <Segmented size="sm" value={mine} onChange={setMine} options={[{ value: "white" as Color, label: "White" }, { value: "black" as Color, label: "Black" }]} />
        </div>
      </header>

      <Section kicker="Game plan" title="Your plan" className="mt-8">
        {plan.length ? (
          <ol className="space-y-5">
            {plan.map((x, i) => (
              <li key={x.title} className="flex gap-4">
                <span className="font-display text-3xl leading-none text-gold tnum">{i + 1}</span>
                <div>
                  <div className="font-semibold">{x.title}</div>
                  <p className="mt-0.5 text-sm text-muted">{x.body}</p>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-muted">Not enough games as {theirs} to build a plan. Try the other color.</p>
        )}
      </Section>

      <Section kicker="Openings" title={mine === "white" ? "Their replies as Black" : "Their first moves as White"} sub={`${tree.rec.n} games as ${theirs}. Score is from their point of view.`}>
        <MoveTable nodes={children.slice(0, 7)} total={tree.rec.n} prefix={mine === "white" ? "1." : "1."} />
        {mine === "white" && children[0] && (
          <div className="mt-8 grid gap-8 sm:grid-cols-2">
            {children.slice(0, 2).map((c) => (
              <div key={c.san}>
                <div className="eyebrow mb-3">After 1.{c.san}</div>
                <MoveTable nodes={[...c.children.values()].sort((x, y) => y.rec.n - x.rec.n).slice(0, 4)} total={c.rec.n} prefix="1…" compact />
              </div>
            ))}
          </div>
        )}
      </Section>

      {leaks.length > 0 && (
        <Section kicker="Weak spots" title="Lines where they struggle">
          <div className="divide-y divide-line">
            {leaks.map((l) => (
              <div key={l.path.join(" ")} className="flex items-center gap-4 py-3">
                <span className="min-w-0 flex-1 truncate font-mono text-sm">{line(l.path)}</span>
                <span className="text-xs text-muted tnum">{l.rec.n} games</span>
                <span className="w-12 text-right font-semibold tnum" style={{ color: scoreColor(score(l.rec)) }}>
                  {pct(l.rec)}
                </span>
              </div>
            ))}
          </div>
        </Section>
      )}

      <Section kicker="Tendencies" title="How they play">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
          <Stat label={`Score as ${theirs}`} value={pct(a.byColor[theirs])} />
          <Stat label="Avg game" value={`${Math.round(a.avgMoves)} mv`} />
          {clock && <Stat label="Time trouble" value={fmtPct(clock.troubleRate, 0)} sub="of games" />}
          {clock && <Stat label="Lost on time" value={clock.timeoutLosses} />}
        </div>
        <div className="mt-8 space-y-4">
          {clock && (
            <Tone tone={clock.verdict.tone === "bad" ? "good" : "neutral"}>
              <div className="font-semibold">Clock: {clock.verdict.title}</div>
              <p className="text-sm text-muted">{clock.verdict.body}</p>
            </Tone>
          )}
          {tilt && (
            <Tone tone={tilt.verdict.tone === "bad" ? "good" : "neutral"}>
              <div className="font-semibold">Mentality: {tilt.verdict.title}</div>
              <p className="text-sm text-muted">{tilt.verdict.body}</p>
            </Tone>
          )}
          {a.lossTerminations[0] && (
            <Tone tone="neutral">
              <div className="font-semibold">How they usually lose</div>
              <p className="text-sm text-muted">
                {a.lossTerminations
                  .slice(0, 3)
                  .map((t) => `${t.label} (${t.n})`)
                  .join(" · ")}
              </p>
            </Tone>
          )}
        </div>
      </Section>
    </div>
  );
}

function MoveTable({ nodes, total, prefix, compact }: { nodes: TreeNode[]; total: number; prefix: string; compact?: boolean }) {
  if (!nodes.length) return <p className="text-sm text-muted">No games.</p>;
  return (
    <div className="divide-y divide-line">
      {nodes.map((c) => (
        <div key={c.san} className={`grid items-center gap-3 ${compact ? "grid-cols-[64px_1fr_44px] py-2" : "grid-cols-[72px_44px_1fr_48px] py-3"}`}>
          <span className="font-mono font-semibold">
            {compact ? "" : prefix}
            {c.san}
          </span>
          {!compact && <span className="text-xs text-muted tnum">{fmtPct(c.rec.n / Math.max(1, total), 0)}</span>}
          <ResultBar rec={c.rec} height={6} />
          <span className="text-right text-sm font-semibold tnum" style={{ color: scoreColor(score(c.rec)) }}>
            {pct(c.rec)}
          </span>
        </div>
      ))}
    </div>
  );
}
