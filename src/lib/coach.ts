"use client";

import { useSyncExternalStore } from "react";
import type { Game, Platform, RatingSeries } from "./types";
import { engineBudget } from "./engine";
import { CLS_ORDER, reviewGame, winPct, type Cls, type GameReview, type Phase, type Theme, fensForGame, upgradeReview } from "./review";
import { addPuzzles, getReview, saveReview, type Puzzle } from "./storage";

export const reviewKey = (platform: Platform, id: string) => `${platform}:${id}`;

/* ---------- Background scan manager ---------- */

export interface ScanState {
  owner: string;
  running: boolean;
  done: number;
  total: number;
  current?: string;
  error?: string;
  version: number;
}

let state: ScanState = { owner: "", running: false, done: 0, total: 0, version: 0 };
const subs = new Set<() => void>();
const emit = (patch: Partial<ScanState>) => {
  state = { ...state, ...patch, version: state.version + 1 };
  subs.forEach((s) => s());
};
let cancelToken = { cancelled: false };

export function useScan() {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => state,
    () => state,
  );
}

export function cachedReview(platform: Platform, g: Game): GameReview | null {
  const r = getReview<GameReview>(reviewKey(platform, g.id));
  if (!(r && r.v === 3 && r.complete)) return null;
  if ((r.bril ?? 0) >= 3) return r;
  const up = upgradeReview(r, g);
  saveReview(reviewKey(platform, g.id), up);
  return up;
}

export function puzzlesFromReview(review: GameReview, game: Game, platform: Platform, owner: string): Puzzle[] {
  const fens = fensForGame(game);
  const mine = game.color === "white" ? "w" : "b";
  const out: Puzzle[] = [];
  review.plies.forEach((p, i) => {
    if (p.color !== mine || !p.best || !["mistake", "blunder", "miss"].includes(p.cls) || p.loss < 12) return;
    if (!p.line?.length) return;
    out.push({
      id: `${game.id}:${i}`,
      fen: fens[i],
      solution: [p.best],
      solutionSan: p.line.slice(0, 5),
      played: p.san,
      theme: p.theme ?? "Positional",
      gameUrl: game.url,
      gameId: game.id,
      owner,
      created: game.endTime,
      box: 0,
      due: 0,
      attempts: 0,
      solved: 0,
      swing: p.loss,
      refute: p.refute,
      prevFen: i > 0 ? fens[i - 1] : undefined,
      prevSan: i > 0 ? review.plies[i - 1].san : undefined,
      prevUci: i > 0 ? review.plies[i - 1].uci : undefined,
      color: p.color,
    });
  });
  return out;
}

/** Analyse the most recent `limit` games that aren't cached yet. */
export async function startScan(platform: Platform, username: string, games: Game[], limit = 20) {
  const owner = `${platform}:${username.toLowerCase()}`;
  if (state.running && state.owner === owner) return;
  cancelToken.cancelled = true;
  cancelToken = { cancelled: false };
  const token = cancelToken;
  const targets = games.filter((g) => g.moves.length >= 10 && g.timeClass !== "other").slice(0, limit);
  const todo = targets.filter((g) => !cachedReview(platform, g));
  emit({ owner, running: true, done: targets.length - todo.length, total: targets.length, error: undefined });
  const budget = engineBudget("scan");
  for (const g of todo) {
    if (token.cancelled) return;
    emit({ current: `${g.opponent.username} · ${g.opening.family}` });
    try {
      const r = await reviewGame(g, { ...budget, signal: token });
      saveReview(reviewKey(platform, g.id), r);
      addPuzzles(owner, puzzlesFromReview(r, g, platform, owner));
    } catch (e) {
      if (token.cancelled) return;
      emit({ error: (e as Error).message });
    }
    emit({ done: state.done + 1 });
  }
  emit({ running: false, current: undefined });
}

export function stopScan() {
  cancelToken.cancelled = true;
  emit({ running: false, current: undefined });
}

/* ---------- Coach report ---------- */

export interface MistakeExample {
  game: Game;
  ply: number;
  san: string;
  bestSan?: string;
  loss: number;
  theme?: Theme;
  phase: Phase;
}

export interface CoachReport {
  games: number;
  accuracy: number;
  phaseAcc: Record<Phase, number | null>;
  perGame: Record<Cls, number>;
  themes: { theme: Theme; n: number; perGame: number }[];
  timePressureShare: number;
  failedConversions: Game[];
  saves: Game[];
  examples: MistakeExample[];
  weakestPhase: Phase | null;
  brilliants: MistakeExample[];
}

export function coachReport(platform: Platform, games: Game[]): CoachReport | null {
  const pairs = games.map((g) => ({ g, r: cachedReview(platform, g) })).filter((x): x is { g: Game; r: GameReview } => !!x.r);
  if (pairs.length < 3) return null;
  const per: Record<Cls, number> = Object.fromEntries(CLS_ORDER.map((c) => [c, 0])) as Record<Cls, number>;
  const themeCount = new Map<Theme, number>();
  const phaseSum: Record<Phase, number[]> = { opening: [], middlegame: [], endgame: [] };
  let accSum = 0,
    mistakes = 0,
    tp = 0;
  const examples: MistakeExample[] = [];
  const brilliants: MistakeExample[] = [];
  const failed: Game[] = [];
  const saves: Game[] = [];

  for (const { g, r } of pairs) {
    const side = g.color === "white" ? r.white : r.black;
    const mine = g.color === "white" ? "w" : "b";
    accSum += side.acc;
    for (const c of CLS_ORDER) per[c] += side.counts[c] ?? 0;
    (Object.keys(phaseSum) as Phase[]).forEach((ph) => side.phaseAcc[ph] != null && phaseSum[ph].push(side.phaseAcc[ph]!));
    let maxWin = 0,
      minWin = 100;
    r.plies.forEach((p, i) => {
      const w = winPct((mine === "w" ? 1 : -1) * p.ev);
      if (i > 10) {
        maxWin = Math.max(maxWin, w);
        minWin = Math.min(minWin, w);
      }
      if (p.color !== mine) return;
      if (p.theme) {
        themeCount.set(p.theme, (themeCount.get(p.theme) ?? 0) + 1);
        mistakes++;
        if (p.timePressure) tp++;
        examples.push({ game: g, ply: i, san: p.san, bestSan: p.bestSan, loss: p.loss, theme: p.theme, phase: p.phase });
      }
      if (p.cls === "brilliant" || p.cls === "great") brilliants.push({ game: g, ply: i, san: p.san, loss: 0, phase: p.phase });
    });
    if (maxWin >= 85 && g.result !== "win") failed.push(g);
    if (minWin <= 15 && g.result !== "loss") saves.push(g);
  }
  const n = pairs.length;
  const mean = (xs: number[]) => (xs.length ? Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 10) / 10 : null);
  const phaseAcc = { opening: mean(phaseSum.opening), middlegame: mean(phaseSum.middlegame), endgame: mean(phaseSum.endgame) };
  const ph = (Object.entries(phaseAcc) as [Phase, number | null][]).filter(([k, v]) => v != null && phaseSum[k].length >= 3);
  const weakest = ph.length ? ph.sort((a, b) => a[1]! - b[1]!)[0][0] : null;

  return {
    games: n,
    accuracy: Math.round((accSum / n) * 10) / 10,
    phaseAcc,
    perGame: Object.fromEntries(CLS_ORDER.map((c) => [c, per[c] / n])) as Record<Cls, number>,
    themes: [...themeCount.entries()].map(([theme, k]) => ({ theme, n: k, perGame: k / n })).sort((a, b) => b.n - a.n),
    timePressureShare: mistakes ? tp / mistakes : 0,
    failedConversions: failed,
    saves,
    examples: examples.sort((a, b) => b.loss - a.loss).slice(0, 8),
    weakestPhase: weakest,
    brilliants: brilliants.slice(0, 6),
  };
}

/* ---------- Path to GM ---------- */

export const MILESTONES = [
  { r: 800, label: "Beginner" },
  { r: 1000, label: "Novice" },
  { r: 1200, label: "Club player" },
  { r: 1400, label: "Strong club" },
  { r: 1600, label: "Advanced" },
  { r: 1800, label: "Expert track" },
  { r: 2000, label: "Expert · CM level" },
  { r: 2200, label: "Master · FM level" },
  { r: 2400, label: "IM level" },
  { r: 2500, label: "GM level" },
];

// Approximate online norms by rating (accuracy %, blunders per game).
const NORMS: [number, number, number][] = [
  [800, 60, 3.2],
  [1200, 68, 2.1],
  [1500, 74, 1.4],
  [1800, 79, 0.95],
  [2000, 82, 0.7],
  [2200, 85, 0.48],
  [2500, 89, 0.28],
  [2800, 92, 0.15],
];

export function normsAt(rating: number) {
  const r = Math.max(NORMS[0][0], Math.min(NORMS[NORMS.length - 1][0], rating));
  for (let i = 1; i < NORMS.length; i++) {
    const [r0, a0, b0] = NORMS[i - 1];
    const [r1, a1, b1] = NORMS[i];
    if (r <= r1) {
      const t = (r - r0) / (r1 - r0);
      return { accuracy: a0 + (a1 - a0) * t, blunders: b0 + (b1 - b0) * t };
    }
  }
  return { accuracy: 92, blunders: 0.15 };
}

/** Rating points per 30 days from the last ~90 days of history (least squares). */
export function ratingTrend(series?: RatingSeries) {
  if (!series || series.points.length < 5) return null;
  const end = series.points[series.points.length - 1].t;
  const pts = series.points.filter((p) => p.t >= end - 90 * 864e5);
  if (pts.length < 5) return null;
  const xs = pts.map((p) => (p.t - pts[0].t) / 864e5);
  const ys = pts.map((p) => p.rating);
  const mx = xs.reduce((s, x) => s + x, 0) / xs.length;
  const my = ys.reduce((s, y) => s + y, 0) / ys.length;
  const num = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0);
  const den = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  return den ? (num / den) * 30 : null;
}

/* ---------- Training plan ---------- */

export interface PlanItem {
  id: string;
  title: string;
  why: string;
  drill: string;
  minutes: number;
  href?: string;
  cta?: string;
}

const THEME_DRILL: Record<Theme, { title: string; drill: string }> = {
  "Hung material": {
    title: "Stop hanging pieces",
    drill: "Before every move ask three questions: what are their checks, captures and threats? Then check that the piece you're moving, and the one it was defending, is still safe.",
  },
  "Missed tactic": {
    title: "Sharpen your tactics",
    drill: "15 minutes a day of pattern puzzles (forks, pins, skewers, discovered attacks). Start with your own missed tactics in Train, they're the patterns you actually face.",
  },
  "Missed mate": {
    title: "Learn the mating patterns",
    drill: "Drill the classic mates: back-rank, smothered, Anastasia's, Arabian, Boden's and the Greek gift. When the enemy king is exposed, look for forcing moves first.",
  },
  "Allowed mate": {
    title: "Guard your king",
    drill: "Give your king luft (h3/h6) at a quiet moment, keep a defender near it, and before each move check every enemy check, even the 'impossible' ones.",
  },
  "Opening error": {
    title: "Fix your opening leaks",
    drill: "Open your Openings tab, find the lines where you score under 40%, and learn the first 8–10 moves and the main plan of a better reply.",
  },
  "Endgame technique": {
    title: "Master the basic endgames",
    drill: "Study king-and-pawn opposition, the Lucena and Philidor positions and active rook play. Then convert winning endgames against the computer until it's automatic.",
  },
  Positional: {
    title: "Improve your positional play",
    drill: "Play through annotated classics (Capablanca, Karpov, Carlsen) and before each move ask: what is my worst piece, and which squares are weak in both camps?",
  },
};

export function buildPlan(input: {
  report: CoachReport | null;
  rating?: number;
  tiltStop?: number;
  clockBad?: boolean;
  badHabits: { title: string; fix: string }[];
  dueCount: number;
  platform: Platform;
  username: string;
}): PlanItem[] {
  const { report, rating = 1200 } = input;
  const items: PlanItem[] = [];
  const target = normsAt(rating + 200);
  if (input.dueCount > 0)
    items.push({
      id: "train",
      title: "Solve your own mistakes",
      why: `${input.dueCount} positions from your games are waiting, the exact patterns you get wrong.`,
      drill: "Find the move you missed. Spaced repetition brings each one back until it sticks.",
      minutes: 10,
      href: "/train",
      cta: "Start training",
    });
  if (report) {
    const bl = report.perGame.blunder + report.perGame.miss;
    if (bl > target.blunders)
      items.push({
        id: "blunders",
        title: "Cut your blunders",
        why: `You average ${bl.toFixed(1)} blunders/misses per game. Players around ${rating + 200} average about ${target.blunders.toFixed(1)}.`,
        drill: "Use a blunder-check on every move with a capture or check in the position, and in rapid always take 5 seconds before moving.",
        minutes: 0,
      });
    for (const t of report.themes.slice(0, 3)) {
      const d = THEME_DRILL[t.theme];
      items.push({
        id: `theme-${t.theme}`,
        title: d.title,
        why: `${t.n} of your mistakes in the last ${report.games} games were "${t.theme.toLowerCase()}".`,
        drill: d.drill,
        minutes: 15,
        href: t.theme === "Opening error" ? "/train?tab=openings" : undefined,
        cta: t.theme === "Opening error" ? "Train openings" : undefined,
      });
    }
    if (report.failedConversions.length >= 2)
      items.push({
        id: "convert",
        title: "Convert winning positions",
        why: `You were clearly winning in ${report.failedConversions.length} games you didn't win.`,
        drill: "When you're ahead: trade pieces (not pawns), remove all counterplay before attacking, and don't rush, the win doesn't run away.",
        minutes: 10,
      });
  }
  if (input.clockBad)
    items.push({
      id: "clock",
      title: "Manage your clock",
      why: "Time trouble is costing you points.",
      drill: "Play your opening moves quickly from memory, save time for the middlegame, and switch to a longer time control (or one with increment) for training games.",
      minutes: 0,
    });
  if (input.tiltStop)
    items.push({
      id: "tilt",
      title: `The ${input.tiltStop}-loss rule`,
      why: `Your results drop sharply after ${input.tiltStop} losses in a row.`,
      drill: `After ${input.tiltStop} straight losses, stop. Review one of the games here instead of playing the next one.`,
      minutes: 0,
    });
  for (const h of input.badHabits.slice(0, 2))
    items.push({ id: `habit-${h.title}`, title: `Positional: ${h.title.toLowerCase()}`, why: "Your games show this habit more often than strong players do.", drill: h.fix, minutes: 0 });
  return items;
}
