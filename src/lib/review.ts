"use client";

import { Chess, type Square } from "chess.js";
import type { Game } from "./types";
import { getEngine, type EngineLine } from "./engine";

export type Cls = "brilliant" | "great" | "best" | "excellent" | "good" | "inaccuracy" | "mistake" | "miss" | "blunder";
export type Phase = "opening" | "middlegame" | "endgame";
export type Theme =
  | "Missed mate"
  | "Allowed mate"
  | "Hung material"
  | "Missed tactic"
  | "Opening error"
  | "Endgame technique"
  | "Positional";

export interface PlyReview {
  san: string;
  uci: string;
  color: "w" | "b";
  /** eval after the move, white POV, centipawns (mate mapped to ±10000) */
  ev: number;
  mate?: number;
  best?: string;
  bestSan?: string;
  /** engine continuation from the position before the move, in SAN */
  line?: string[];
  /** best reply after the move (how it is punished), in SAN */
  refute?: string[];
  cls: Cls;
  acc: number;
  /** win-probability points lost by the mover */
  loss: number;
  phase: Phase;
  clock?: number;
  theme?: Theme;
  timePressure?: boolean;
}

export interface SideSummary {
  acc: number;
  counts: Record<Cls, number>;
  phaseAcc: Record<Phase, number | null>;
}

export interface GameReview {
  v: 3;
  id: string;
  depth: number;
  startEv: number;
  plies: PlyReview[];
  white: SideSummary;
  black: SideSummary;
  complete: boolean;
}

export const CLS_META: Record<Cls, { label: string; color: string; symbol: string; good: boolean }> = {
  brilliant: { label: "Brilliant", color: "#2dd4bf", symbol: "!!", good: true },
  great: { label: "Great", color: "#60a5fa", symbol: "!", good: true },
  best: { label: "Best", color: "#4ade80", symbol: "★", good: true },
  excellent: { label: "Excellent", color: "#86efac", symbol: "✓", good: true },
  good: { label: "Good", color: "#a3b8a0", symbol: "·", good: true },
  inaccuracy: { label: "Inaccuracy", color: "#facc15", symbol: "?!", good: false },
  mistake: { label: "Mistake", color: "#fb923c", symbol: "?", good: false },
  miss: { label: "Miss", color: "#f472b6", symbol: "✕", good: false },
  blunder: { label: "Blunder", color: "#f87171", symbol: "??", good: false },
};
export const CLS_ORDER: Cls[] = ["brilliant", "great", "best", "excellent", "good", "inaccuracy", "mistake", "miss", "blunder"];

const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

export const winPct = (cp: number) => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
export const moveAccuracy = (loss: number) => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss) - 3.1669));

export function lineToCp(l?: EngineLine): number {
  if (!l) return 0;
  if (l.mate != null) return l.mate > 0 ? 10000 - l.mate * 10 : -10000 - l.mate * 10;
  return Math.max(-3000, Math.min(3000, l.cp ?? 0));
}

function materialFromFen(fen: string) {
  let w = 0,
    b = 0;
  for (const ch of fen.split(" ")[0]) {
    const v = VAL[ch.toLowerCase()];
    if (v == null) continue;
    if (ch === ch.toUpperCase()) w += v;
    else b += v;
  }
  return { w, b };
}

function majorsMinors(fen: string) {
  let n = 0;
  for (const ch of fen.split(" ")[0]) if ("nbrqNBRQ".includes(ch)) n++;
  return n;
}

function phaseOf(fen: string, ply: number): Phase {
  const mm = majorsMinors(fen);
  if (mm <= 6) return "endgame";
  if (ply < 24 && mm > 10) return "opening";
  return "middlegame";
}

function uciToMove(uci: string) {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] };
}

/** SAN for a UCI line from a position (stops at the first illegal move). */
export function pvToSan(fen: string, pv: string[], max = 8): string[] {
  const c = new Chess(fen);
  const out: string[] = [];
  for (const u of pv.slice(0, max)) {
    try {
      out.push(c.move(uciToMove(u)).san);
    } catch {
      break;
    }
  }
  return out;
}

/** Material swing (mover POV) after playing `pv` (up to n plies) from fen. */
function materialSwing(fen: string, pv: string[], moverWhite: boolean, n: number) {
  const c = new Chess(fen);
  const m0 = materialFromFen(fen);
  for (const u of pv.slice(0, n)) {
    try {
      c.move(uciToMove(u));
    } catch {
      break;
    }
  }
  const m1 = materialFromFen(c.fen());
  const d0 = moverWhite ? m0.w - m0.b : m0.b - m0.w;
  const d1 = moverWhite ? m1.w - m1.b : m1.b - m1.w;
  return d1 - d0;
}

/** A piece offered where the opponent can take it for less than it is worth. */
function isSacrifice(after: Chess, to: Square, moved: string, captured: string | undefined, mover: "w" | "b") {
  const v = VAL[moved] ?? 0;
  const cv = captured ? VAL[captured] : 0;
  if (v < 3 || v - cv < 2) return false;
  const opp = mover === "w" ? "b" : "w";
  const attackers = after.attackers(to, opp);
  if (!attackers.length) return false;
  const defenders = after.attackers(to, mover);
  const attVals = attackers.map((sq) => VAL[after.get(sq)?.type ?? "k"] || 100);
  const minAtt = Math.min(...attVals);
  if (!defenders.length) return true;
  return minAtt < v && v - minAtt >= 2;
}

function emptyCounts(): Record<Cls, number> {
  return { brilliant: 0, great: 0, best: 0, excellent: 0, good: 0, inaccuracy: 0, mistake: 0, miss: 0, blunder: 0 };
}

function summarize(plies: PlyReview[], color: "w" | "b"): SideSummary {
  const mine = plies.filter((p) => p.color === color);
  const counts = emptyCounts();
  mine.forEach((p) => counts[p.cls]++);
  const acc = (xs: number[]) => {
    if (!xs.length) return null;
    const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
    const harmonic = xs.length / xs.reduce((s, x) => s + 1 / Math.max(x, 1), 0);
    return Math.round(((mean + harmonic) / 2) * 10) / 10;
  };
  return {
    acc: acc(mine.map((p) => p.acc)) ?? 0,
    counts,
    phaseAcc: {
      opening: acc(mine.filter((p) => p.phase === "opening").map((p) => p.acc)),
      middlegame: acc(mine.filter((p) => p.phase === "middlegame").map((p) => p.acc)),
      endgame: acc(mine.filter((p) => p.phase === "endgame").map((p) => p.acc)),
    },
  };
}

export interface ReviewOptions {
  depth: number;
  movetime: number;
  multipv: number;
  onProgress?: (done: number, total: number, partial: GameReview) => void;
  signal?: { cancelled: boolean };
}

/** Run Stockfish over every position of a game and classify each move. */
export async function reviewGame(game: Game, opts: ReviewOptions): Promise<GameReview> {
  const engine = getEngine();
  const chess = game.initialFen ? new Chess(game.initialFen) : new Chess();
  const fens = [chess.fen()];
  const moves: { san: string; from: string; to: string; promotion?: string; piece: string; captured?: string; color: "w" | "b"; lan: string }[] = [];
  const terminal: (null | "mate" | "draw")[] = [null];
  for (const san of game.moves) {
    try {
      const m = chess.move(san);
      moves.push({ san: m.san, from: m.from, to: m.to, promotion: m.promotion, piece: m.piece, captured: m.captured, color: m.color, lan: m.lan });
      fens.push(chess.fen());
      terminal.push(chess.isCheckmate() ? "mate" : chess.isDraw() || chess.isStalemate() ? "draw" : null);
    } catch {
      break;
    }
  }

  const n = moves.length;
  const evals: { cp: number; mate?: number; pv: string[]; second?: number }[] = [];
  const plies: PlyReview[] = [];
  let depth = 99;

  const build = (): GameReview => ({
    v: 3,
    id: game.id,
    depth: depth === 99 ? 0 : depth,
    startEv: evals[0]?.cp ?? 0,
    plies,
    white: summarize(plies, "w"),
    black: summarize(plies, "b"),
    complete: plies.length === n,
  });

  for (let i = 0; i <= n; i++) {
    if (opts.signal?.cancelled) throw new Error("cancelled");
    const fen = fens[i];
    const whiteToMove = fen.split(" ")[1] === "w";
    if (terminal[i] === "mate") {
      evals[i] = { cp: whiteToMove ? -10000 : 10000, mate: 0, pv: [] };
    } else if (terminal[i] === "draw") {
      evals[i] = { cp: 0, pv: [] };
    } else {
      const r = await engine.analyse(fen, { depth: opts.depth, movetime: opts.movetime, multipv: opts.multipv });
      depth = Math.min(depth, r.depth || depth);
      evals[i] = { cp: lineToCp(r.lines[0]), mate: r.lines[0]?.mate, pv: r.lines[0]?.pv ?? [], second: r.lines[1] ? lineToCp(r.lines[1]) : undefined };
    }

    if (i === 0) continue;
    const mv = moves[i - 1];
    const before = evals[i - 1];
    const after = evals[i];
    const sign = mv.color === "w" ? 1 : -1;
    const wBefore = winPct(sign * before.cp);
    const wAfter = winPct(sign * after.cp);
    const best = before.pv[0];
    const isBest = best === mv.lan || best === `${mv.from}${mv.to}${mv.promotion ?? ""}`;
    let loss = isBest ? 0 : Math.max(0, wBefore - wAfter);
    if (terminal[i] === "mate") loss = 0;
    const phase = phaseOf(fens[i - 1], i - 1);

    let cls: Cls;
    const prev = plies[i - 2];
    const afterBoard = new Chess(fens[i]);
    const sac = isSacrifice(afterBoard, mv.to as Square, mv.promotion ?? mv.piece, mv.captured, mv.color);
    if (loss < 2 && sac && wBefore < 92 && wAfter > 35 && i > 8) cls = "brilliant";
    else if (isBest && before.second != null && winPct(sign * before.cp) - winPct(sign * before.second) >= 18 && wAfter >= 35) cls = "great";
    else if (isBest || loss < 0.5) cls = "best";
    else if (loss < 2) cls = "excellent";
    else if (loss < 5) cls = "good";
    else if (prev && prev.loss >= 12 && loss >= 8 && loss < 30) cls = "miss";
    else if (loss < 10) cls = "inaccuracy";
    else if (loss < 20) cls = "mistake";
    else cls = "blunder";

    let theme: Theme | undefined;
    if (["mistake", "blunder", "miss"].includes(cls)) {
      const moverWhite = mv.color === "w";
      if (before.mate != null && Math.sign(before.mate) === sign && !(after.mate != null && Math.sign(after.mate) === sign)) theme = "Missed mate";
      else if (after.mate != null && Math.sign(after.mate) === -sign) theme = "Allowed mate";
      else if (materialSwing(fens[i], after.pv, moverWhite, 3) <= -2) theme = "Hung material";
      else if (materialSwing(fens[i - 1], before.pv, moverWhite, 4) >= 2) theme = "Missed tactic";
      else if (phase === "opening") theme = "Opening error";
      else if (phase === "endgame") theme = "Endgame technique";
      else theme = "Positional";
    }

    const clock = game.clocks?.[i - 1];
    const base = game.base ?? 0;
    plies.push({
      san: mv.san,
      uci: `${mv.from}${mv.to}${mv.promotion ?? ""}`,
      color: mv.color,
      ev: after.cp,
      mate: after.mate,
      best,
      bestSan: best ? pvToSan(fens[i - 1], [best], 1)[0] : undefined,
      line: !isBest && before.pv.length ? pvToSan(fens[i - 1], before.pv, 6) : undefined,
      refute: loss >= 5 && after.pv.length ? pvToSan(fens[i], after.pv, 4) : undefined,
      cls,
      acc: Math.round(moveAccuracy(loss) * 10) / 10,
      loss: Math.round(loss * 10) / 10,
      phase,
      clock,
      theme,
      timePressure: clock != null && base > 0 ? clock < Math.max(10, base * 0.1) : undefined,
    });
    opts.onProgress?.(i, n, build());
  }
  return build();
}

export function fensForGame(game: Game) {
  const c = game.initialFen ? new Chess(game.initialFen) : new Chess();
  const out = [c.fen()];
  for (const san of game.moves) {
    try {
      c.move(san);
      out.push(c.fen());
    } catch {
      break;
    }
  }
  return out;
}
