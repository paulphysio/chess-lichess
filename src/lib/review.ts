"use client";

import { Chess, type Square } from "chess.js";
import type { Game } from "./types";
import { getEngine, type EngineLine } from "./engine";
import { BOOK_MAX_PLY, isBookFen } from "./book";

/** A move counts as book while every move so far is known theory and it isn't a real error. */
const BOOK_LOSS = 8;
const RULES = 3;

export type Cls = "brilliant" | "great" | "best" | "excellent" | "good" | "book" | "inaccuracy" | "mistake" | "miss" | "blunder";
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
  /** version of the brilliant/book rules this review was graded with */
  bril?: number;
}

export const CLS_META: Record<Cls, { label: string; color: string; symbol: string; good: boolean }> = {
  brilliant: { label: "Brilliant", color: "#1ba8a0", symbol: "!!", good: true },
  great: { label: "Great", color: "#4f86d6", symbol: "!", good: true },
  best: { label: "Best", color: "#5fa83a", symbol: "★", good: true },
  excellent: { label: "Excellent", color: "#82b04a", symbol: "✓", good: true },
  good: { label: "Good", color: "#8a9a86", symbol: "·", good: true },
  book: { label: "Book", color: "#a3815b", symbol: "B", good: true },
  inaccuracy: { label: "Inaccuracy", color: "#e0a82e", symbol: "?!", good: false },
  mistake: { label: "Mistake", color: "#e2782f", symbol: "?", good: false },
  miss: { label: "Miss", color: "#d6527a", symbol: "✕", good: false },
  blunder: { label: "Blunder", color: "#d23f3a", symbol: "??", good: false },
};
export const CLS_ORDER: Cls[] = ["brilliant", "great", "best", "excellent", "good", "book", "inaccuracy", "mistake", "miss", "blunder"];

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

/** Squares of the mover's pieces (knight or bigger) the opponent can win: undefended, or taken by something worth 2 less. */
function offered(board: Chess, mover: "w" | "b", cv: number) {
  const out = new Set<string>();
  for (const m of board.moves({ verbose: true })) {
    if (!m.captured) continue;
    const v = VAL[m.captured] ?? 0;
    if (v < 3 || v - Math.max(cv, 0) < 2) continue;
    const attacker = VAL[m.piece] || 100;
    if (!board.attackers(m.to as Square, mover).length || v - attacker >= 2) if (cv >= 0 || v < 5) out.add(m.to);
  }
  return out;
}

/**
 * Did the move offer material? True when, after it, the opponent can win a piece (knight or bigger) that they
 * couldn't win before the move, and what the move captured doesn't pay for it.
 */
export function isSacrifice(before: Chess, after: Chess, captured: string | undefined, mover: "w" | "b") {
  const now = offered(after, mover, captured ? VAL[captured] : 0);
  if (!now.size) return false;
  let was = new Set<string>();
  try {
    const parts = before.fen().split(" ");
    parts[1] = mover === "w" ? "b" : "w";
    parts[3] = "-";
    was = offered(new Chess(parts.join(" ")), mover, -1);
  } catch {}
  for (const sq of now) if (!was.has(sq)) return true;
  return false;
}

/** Brilliant: a sound sacrifice. The move must be (nearly) the engine's choice and keep a good position. */
export function isBrilliant(o: { sac: boolean; isBest: boolean; loss: number; wBefore: number; wAfter: number; ply: number }) {
  if (!o.sac || o.ply <= 6 || o.wAfter < 45) return false;
  if (o.wBefore >= 97) return o.isBest; // already winning: only the engine's own move counts
  return o.isBest || o.loss < 3;
}

/** Re-grade brilliant moves on a stored review using the current rule (no engine needed). */
export function upgradeReview(r: GameReview, game: Game): GameReview {
  if ((r.bril ?? 0) >= RULES) return r;
  const c = game.initialFen ? new Chess(game.initialFen) : new Chess();
  let inBook = !game.initialFen;
  const plies = r.plies.map((p, i) => {
    let mv;
    try {
      mv = c.move(game.moves[i]);
    } catch {
      inBook = false;
      return p;
    }
    if (inBook && i + 1 <= BOOK_MAX_PLY && p.loss < BOOK_LOSS && isBookFen(mv.after)) return { ...p, cls: "book" as Cls };
    inBook = false;
    if (p.cls !== "brilliant" && !["best", "excellent", "great", "good"].includes(p.cls)) return p;
    const sign = p.color === "w" ? 1 : -1;
    const prevEv = i === 0 ? r.startEv : r.plies[i - 1].ev;
    const brill = isBrilliant({
      sac: isSacrifice(new Chess(mv.before), new Chess(mv.after), mv.captured, mv.color),
      isBest: p.best === p.uci,
      loss: p.loss,
      wBefore: winPct(sign * prevEv),
      wAfter: winPct(sign * p.ev),
      ply: i + 1,
    });
    if (brill && p.cls !== "brilliant") return { ...p, cls: "brilliant" as Cls };
    if (!brill && p.cls === "brilliant") return { ...p, cls: (p.loss < 0.5 || p.best === p.uci ? "best" : p.loss < 2 ? "excellent" : "good") as Cls };
    return p;
  });
  return { ...r, plies, white: summarize(plies, "w"), black: summarize(plies, "b"), bril: RULES };
}

function emptyCounts(): Record<Cls, number> {
  return { brilliant: 0, great: 0, best: 0, excellent: 0, good: 0, book: 0, inaccuracy: 0, mistake: 0, miss: 0, blunder: 0 };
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
    bril: RULES,
  });

  let inBook = !game.initialFen;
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
    const sac = isSacrifice(new Chess(fens[i - 1]), afterBoard, mv.captured, mv.color);
    inBook = inBook && i <= BOOK_MAX_PLY && loss < BOOK_LOSS && isBookFen(fens[i]);
    if (inBook) cls = "book";
    else if (isBrilliant({ sac, isBest, loss, wBefore, wAfter, ply: i })) cls = "brilliant";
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
