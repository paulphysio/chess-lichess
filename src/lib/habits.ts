import type { Game } from "./types";
import { add, emptyRecord, score, type Record3 } from "./analytics";

/* ---------- Tilt & sessions ---------- */

export interface TiltReport {
  sessions: number;
  avgSessionLength: number;
  byIndex: { label: string; rec: Record3 }[];
  afterWin: Record3;
  afterLoss: Record3;
  afterTwoLosses: Record3;
  afterThreeLosses: Record3;
  fresh: Record3; // first game of a session
  stopRule?: number; // suggested max consecutive losses before stopping
  bestLength?: string;
  verdict: { tone: "good" | "bad" | "neutral"; title: string; body: string };
}

const SESSION_GAP = 45 * 60 * 1000;

export function tiltReport(games: Game[]): TiltReport | null {
  const live = games.filter((g) => g.timeClass !== "daily").sort((a, b) => a.endTime - b.endTime);
  if (live.length < 20) return null;

  const idx = Array.from({ length: 6 }, emptyRecord);
  const afterWin = emptyRecord(),
    afterLoss = emptyRecord(),
    afterTwo = emptyRecord(),
    afterThree = emptyRecord(),
    fresh = emptyRecord();
  let sessions = 0;
  let inSession = 0;
  let lossRun = 0;
  let prev: Game | null = null;

  for (const g of live) {
    const newSession = !prev || g.endTime - prev.endTime > SESSION_GAP;
    if (newSession) {
      sessions++;
      inSession = 0;
      lossRun = 0;
      add(fresh, g.result);
    } else {
      if (prev!.result === "win") add(afterWin, g.result);
      if (prev!.result === "loss") add(afterLoss, g.result);
      if (lossRun >= 2) add(afterTwo, g.result);
      if (lossRun >= 3) add(afterThree, g.result);
    }
    add(idx[Math.min(5, inSession)], g.result);
    inSession++;
    lossRun = g.result === "loss" ? lossRun + 1 : 0;
    prev = g;
  }

  const byIndex = idx.map((rec, i) => ({ label: i === 5 ? "6+" : String(i + 1), rec }));
  const base = score(fresh);
  let stopRule: number | undefined;
  if (afterTwo.n >= 5 && score(afterTwo) < base - 0.08) stopRule = 2;
  else if (afterThree.n >= 4 && score(afterThree) < base - 0.08) stopRule = 3;

  const valid = byIndex.filter((b) => b.rec.n >= 5);
  const peak = [...valid].sort((a, b) => score(b.rec) - score(a.rec))[0];

  const pct = (x: number) => `${Math.round(x * 100)}%`;
  let verdict: TiltReport["verdict"];
  if (stopRule)
    verdict = {
      tone: "bad",
      title: `You tilt after ${stopRule} losses`,
      body: `Your score drops to ${pct(score(stopRule === 2 ? afterTwo : afterThree))} after ${stopRule} straight losses, versus ${pct(base)} when you start fresh. Make it a rule: ${stopRule} losses in a row → take a 20-minute break.`,
    };
  else if (afterLoss.n >= 8 && score(afterLoss) >= score(afterWin))
    verdict = { tone: "good", title: "Ice cold after losses", body: `You score ${pct(score(afterLoss))} right after a loss — losses don't shake you.` };
  else verdict = { tone: "neutral", title: "Mostly steady", body: `After a win you score ${pct(score(afterWin))}, after a loss ${pct(score(afterLoss))}.` };

  return {
    sessions,
    avgSessionLength: live.length / sessions,
    byIndex,
    afterWin,
    afterLoss,
    afterTwoLosses: afterTwo,
    afterThreeLosses: afterThree,
    fresh,
    stopRule,
    bestLength: peak?.label,
    verdict,
  };
}

/* ---------- Clock management ---------- */

export interface ClockReport {
  games: number;
  /** average % of base time left after full move N (index = move number) for me and opponents */
  curveMe: (number | null)[];
  curveOpp: (number | null)[];
  openingSpend: number; // % of base used in first 10 moves
  troubleRate: number; // share of games where I dropped under 10% base
  troubleScore: Record3;
  calmScore: Record3;
  timeoutLosses: number;
  flagWins: number;
  avgLeftAtEnd: number; // % of base
  verdict: { tone: "good" | "bad" | "neutral"; title: string; body: string };
}

export function clockReport(games: Game[]): ClockReport | null {
  const gs = games.filter((g) => g.clocks && g.clocks.length >= 20 && g.base && g.base > 0);
  if (gs.length < 10) return null;
  const MAXMOVE = 60;
  const sumMe = Array(MAXMOVE + 1).fill(0),
    cntMe = Array(MAXMOVE + 1).fill(0),
    sumOpp = Array(MAXMOVE + 1).fill(0),
    cntOpp = Array(MAXMOVE + 1).fill(0);
  let openingSpend = 0,
    trouble = 0,
    leftEnd = 0;
  const troubleScore = emptyRecord(),
    calmScore = emptyRecord();

  for (const g of gs) {
    const base = g.base!;
    const meParity = g.color === "white" ? 0 : 1;
    let inTrouble = false;
    let lastMine = base;
    g.clocks!.forEach((c, ply) => {
      const move = Math.floor(ply / 2) + 1;
      const pct = (c / base) * 100;
      const mine = ply % 2 === meParity;
      if (move <= MAXMOVE) {
        if (mine) {
          sumMe[move] += Math.min(pct, 150);
          cntMe[move]++;
        } else {
          sumOpp[move] += Math.min(pct, 150);
          cntOpp[move]++;
        }
      }
      if (mine) {
        lastMine = c;
        if (c < Math.max(5, base * 0.1)) inTrouble = true;
      }
    });
    // my 10th move is ply 18 (white) or 19 (black)
    const after10 = g.clocks![18 + meParity] ?? g.clocks![g.clocks!.length - 1];
    openingSpend += Math.max(0, (base + (g.inc ?? 0) * 10 - after10) / base);
    leftEnd += lastMine / base;
    if (inTrouble) {
      trouble++;
      add(troubleScore, g.result);
    } else add(calmScore, g.result);
  }

  const curve = (s: number[], c: number[]) => s.map((v, i) => (i === 0 || c[i] < 5 ? null : v / c[i]));
  const r: ClockReport = {
    games: gs.length,
    curveMe: curve(sumMe, cntMe),
    curveOpp: curve(sumOpp, cntOpp),
    openingSpend: (openingSpend / gs.length) * 100,
    troubleRate: trouble / gs.length,
    troubleScore,
    calmScore,
    timeoutLosses: gs.filter((g) => g.result === "loss" && g.termination === "Timeout").length,
    flagWins: gs.filter((g) => g.result === "win" && g.termination === "Timeout").length,
    avgLeftAtEnd: (leftEnd / gs.length) * 100,
    verdict: { tone: "neutral", title: "", body: "" },
  };
  const pct = (x: number) => `${Math.round(x)}%`;
  if (r.troubleRate >= 0.35 && score(troubleScore) < score(calmScore) - 0.1)
    r.verdict = {
      tone: "bad",
      title: "Time trouble is costing you",
      body: `You fall under 10% of your clock in ${pct(r.troubleRate * 100)} of games and score ${pct(score(troubleScore) * 100)} in them, versus ${pct(score(calmScore) * 100)} otherwise. Spend less in the opening — you use ${pct(r.openingSpend)} of your time on the first 10 moves.`,
    };
  else if (r.avgLeftAtEnd > 55 && r.troubleRate < 0.1)
    r.verdict = {
      tone: "neutral",
      title: "You play too fast",
      body: `You finish games with ${pct(r.avgLeftAtEnd)} of your clock unused. Use it: an extra 10 seconds on critical moves prevents most blunders.`,
    };
  else
    r.verdict = {
      tone: "good",
      title: "Healthy clock management",
      body: `You reach time trouble in only ${pct(r.troubleRate * 100)} of games and keep ${pct(r.avgLeftAtEnd)} of your clock on average.`,
    };
  return r;
}
