/* The coach's brain: turns engine lines into plain-language ideas, threats and hints that never give the move away. */
import { Chess, type Move, type Square } from "chess.js";
import type { EngineLine } from "./engine";
import { analyseMove, hints as tacticHints } from "./teach";

const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const NAME: Record<string, string> = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
const FILES = "abcdefgh";
type C = "w" | "b";
const opp = (c: C): C => (c === "w" ? "b" : "w");

export type Kind =
  | "mate" | "promote" | "fork" | "win" | "trade" | "capture" | "castle" | "pin" | "check" | "attack" | "defend" | "retreat"
  | "develop" | "centre" | "storm" | "space" | "luft" | "passer" | "rookFile" | "seventh" | "opposition" | "king" | "queen" | "improve";

/* ---------- scores ---------- */
/** Engine line score from `pov`'s side, mates mapped to ±(10000 − 10·N). */
export function score(l: EngineLine | undefined, pov: C): number {
  if (!l) return 0;
  const s = l.mate !== undefined ? (l.mate > 0 ? 10000 - l.mate * 10 : -10000 - l.mate * 10) : (l.cp ?? 0);
  return pov === "w" ? s : -s;
}
const cls = (s: number) => (s >= 250 ? 1 : s <= -250 ? -1 : 0);

export type Verdict = "best" | "good" | "ok" | "bad";
/** Judge a move by the score before (best play) and after it, both from the mover's side. */
export function judge(before: number, after: number, goal: string, isBest: boolean): Verdict {
  if (isBest) return "best";
  const loss = before - after;
  if (goal === "mate" && before >= 9000) {
    // keep a forced mate, and don't drift more than a few moves away from it
    if (after < 9000 || after < before - 40) return "bad";
    return after >= before - 10 ? "good" : "ok";
  }
  if (cls(after) < cls(before)) return "bad";
  if (cls(before) === 1) return loss <= 60 ? "good" : "ok";
  if (cls(before) === 0 && loss > 110) return "bad";
  if (cls(before) === -1 && loss > 200) return "bad";
  return loss <= 30 ? "good" : "ok";
}

/** Pick the opponent's reply from multipv lines: mostly good moves, sometimes a realistic mistake. */
export function chooseReply(lines: EngineLine[], them: C, mistakeRate: number): { index: number; mistake: boolean } {
  const s = lines.map((l) => score(l, them));
  const best = s[0];
  const good = s.map((v, i) => [v, i] as const).filter(([v]) => best - v <= 35 && cls(v) === cls(best)).map(([, i]) => i);
  const bad = s.map((v, i) => [v, i] as const).filter(([v]) => best - v >= 90 && best - v <= 500 && best < 9000).map(([, i]) => i);
  if (bad.length && Math.random() < mistakeRate) return { index: bad[0], mistake: true };
  const w = good.map((_, k) => [6, 3, 2, 1][k] ?? 1);
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let k = 0; k < good.length; k++) if ((r -= w[k]) <= 0) return { index: good[k], mistake: false };
  return { index: 0, mistake: false };
}

/* ---------- position helpers ---------- */
function play(fen: string, uci: string): { c: Chess; mv: Move } | null {
  const c = new Chess(fen);
  try {
    const mv = c.move(/^[a-h][1-8][a-h][1-8]/.test(uci) ? { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || "q" } : uci);
    return { c, mv };
  } catch {
    return null;
  }
}

/** Same position with the other side to move — to ask "what would they do if I passed?" */
export function nullFen(fen: string): string | null {
  const c = new Chess(fen);
  if (c.inCheck() || c.isGameOver()) return null;
  const p = fen.split(" ");
  p[1] = p[1] === "w" ? "b" : "w";
  p[3] = "-";
  const f = p.join(" ");
  try {
    const n = new Chess(f);
    return n.moves().length ? f : null;
  } catch {
    return null;
  }
}

const kingSq = (c: Chess, col: C) => {
  for (const row of c.board()) for (const p of row) if (p && p.type === "k" && p.color === col) return p.square as string;
  return "e1";
};
const dist = (a: string, b: string) => Math.max(Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), Math.abs(+a[1] - +b[1]));
const zoneOf = (sq: string) => {
  const f = FILES.indexOf(sq[0]);
  return f <= 2 ? "queenside" : f >= 5 ? "kingside" : "centre";
};
function pieceCount(c: Chess) {
  let n = 0;
  for (const row of c.board()) for (const p of row) if (p && p.type !== "p" && p.type !== "k") n++;
  return n;
}
const isEndgame = (c: Chess) => pieceCount(c) <= 4;

function isPassed(c: Chess, sq: string, col: C) {
  const f = FILES.indexOf(sq[0]);
  const r = +sq[1];
  for (const row of c.board())
    for (const p of row) {
      if (!p || p.type !== "p" || p.color === col) continue;
      const pf = FILES.indexOf(p.square[0]);
      const pr = +p.square[1];
      if (Math.abs(pf - f) <= 1 && (col === "w" ? pr > r : pr < r)) return false;
    }
  return true;
}

function fileState(c: Chess, file: string, col: C) {
  let mine = false;
  let theirs = false;
  for (let r = 1; r <= 8; r++) {
    const p = c.get(`${file}${r}` as Square);
    if (p?.type === "p") (p.color === col ? (mine = true) : (theirs = true));
  }
  return mine ? "closed" : theirs ? "half-open" : "open";
}

/** A slider on `sq` pins an enemy piece to something more valuable behind it. */
function pinOf(c: Chess, sq: string, col: C): { front: string; back: string } | null {
  const p = c.get(sq as Square);
  if (!p || !"brq".includes(p.type)) return null;
  const dirs: [number, number][] = [];
  if (p.type !== "b") dirs.push([1, 0], [-1, 0], [0, 1], [0, -1]);
  if (p.type !== "r") dirs.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
  for (const [df, dr] of dirs) {
    let f = FILES.indexOf(sq[0]) + df;
    let r = +sq[1] + dr;
    let first: { type: string } | null = null;
    while (f >= 0 && f < 8 && r >= 1 && r <= 8) {
      const q = c.get(`${FILES[f]}${r}` as Square);
      if (q) {
        if (q.color === col) break;
        if (!first) first = q;
        else {
          if (VALUE[q.type] > VALUE[first.type] && first.type !== "k" && first.type !== "p") return { front: NAME[first.type], back: NAME[q.type] };
          break;
        }
      }
      f += df;
      r += dr;
    }
  }
  return null;
}

/** Own pieces that are attacked and either undefended or attacked by something cheaper. */
function inDanger(c: Chess, col: C) {
  const out: string[] = [];
  for (const row of c.board())
    for (const p of row) {
      if (!p || p.color !== col || p.type === "k" || p.type === "p") continue;
      const atk = c.attackers(p.square as Square, opp(col));
      if (!atk.length) continue;
      const def = c.attackers(p.square as Square, col);
      if (!def.length || atk.some((a) => VALUE[c.get(a)!.type] < VALUE[p.type])) out.push(p.square);
    }
  return out;
}

/* ---------- describing a move ---------- */
export interface Described {
  kind: Kind;
  /** "develops the knight toward the centre" — third person, includes squares */
  text: string;
}

export function describe(fen: string, uci: string, line?: string[]): Described {
  const before = new Chess(fen);
  const r = play(fen, uci);
  if (!r) return { kind: "improve", text: "improves their position" };
  const { c, mv } = r;
  const col = mv.color as C;
  const them = opp(col);
  const P = NAME[mv.piece];
  const f = analyseMove(fen, uci, line);
  const endgame = isEndgame(before);

  if (c.isCheckmate()) return { kind: "mate", text: "delivers checkmate" };
  if (f?.motif === "mate") return { kind: "mate", text: `starts a forced mate in ${f.mateIn}` };
  if (mv.promotion) return { kind: "promote", text: `promotes the pawn to a ${NAME[mv.promotion]}` };
  if (mv.san.startsWith("O-O")) return { kind: "castle", text: `castles ${mv.san === "O-O-O" ? "queenside" : "kingside"}, tucking the king away and connecting the rooks` };
  if (f?.motif === "fork") return { kind: "fork", text: `forks the ${f.targets.map((t) => `${NAME[t.piece]} on ${t.square}`).join(" and the ")}` };

  if (mv.captured) {
    const cap = NAME[mv.captured];
    if (f?.motif === "free") return { kind: "win", text: `grabs the loose ${cap} on ${mv.to}` };
    if (VALUE[mv.captured] > VALUE[mv.piece] && mv.piece !== "k") return { kind: "win", text: `wins material: the ${P} takes the ${cap} on ${mv.to}` };
    if (VALUE[mv.captured] === VALUE[mv.piece] && mv.piece !== "p") return { kind: "trade", text: `trades ${P}s on ${mv.to}` };
    return { kind: "capture", text: `takes the ${cap} on ${mv.to}` };
  }

  const pin = pinOf(c, mv.to, col);
  if (pin) return { kind: "pin", text: `pins the ${pin.front} to the ${pin.back}` };
  if (c.inCheck()) return { kind: "check", text: `gives check${f?.targets.length ? ` and hits the ${NAME[f.targets.find((t) => t.piece !== "k")?.piece ?? "k"]}` : ""}` };

  const dangerBefore = inDanger(before, col);
  if (dangerBefore.includes(mv.from)) return { kind: "retreat", text: `moves the attacked ${P} to safety on ${mv.to}` };
  const dangerAfter = new Set(inDanger(c, col));
  const saved = dangerBefore.find((s) => !dangerAfter.has(s));
  if (saved) return { kind: "defend", text: `defends the ${NAME[before.get(saved as Square)!.type]} on ${saved}` };

  const attacked = f?.targets.filter((t) => t.piece !== "k") ?? [];
  if (attacked.length) return { kind: "attack", text: `attacks the ${NAME[attacked[0].piece]} on ${attacked[0].square}` };

  const rank = +mv.to[1];
  const rel = col === "w" ? rank : 9 - rank;
  const theirKing = kingSq(c, them);
  const myKing = kingSq(c, col);

  if (mv.piece === "p") {
    if (isPassed(c, mv.to, col)) return { kind: "passer", text: `pushes the passed pawn${rel >= 6 ? " — it is close to queening" : " toward promotion"}` };
    const fileIdx = FILES.indexOf(mv.to[0]);
    if ((mv.to[0] === "h" || mv.to[0] === "a") && rel === 3 && dist(mv.to, myKing) <= 2) return { kind: "luft", text: "makes an escape square (luft) for the king and controls a key square" };
    if (fileIdx >= 2 && fileIdx <= 5 && rel >= 3 && rel <= 5 && !endgame) return { kind: "centre", text: "fights for the centre with a pawn" };
    if (zoneOf(mv.to) === zoneOf(theirKing) && zoneOf(theirKing) !== "centre" && zoneOf(myKing) !== zoneOf(theirKing))
      return { kind: "storm", text: "throws a pawn at the enemy king to open lines" };
    return { kind: "space", text: `gains space on the ${zoneOf(mv.to)}` };
  }

  if (mv.piece === "k") {
    if (mv.to[0] === theirKing[0] || mv.to[1] === theirKing[1]) {
      if (dist(mv.to, theirKing) === 2) return { kind: "opposition", text: "takes the opposition — the kings face each other and the other side must give way" };
    }
    if (endgame) return { kind: "king", text: `activates the king toward the ${zoneOf(mv.to)}` };
    return { kind: "improve", text: `moves the king to ${mv.to}` };
  }

  if (mv.piece === "r") {
    const fromRel = col === "w" ? +mv.from[1] : 9 - +mv.from[1];
    if (rel === 7 && fromRel !== 7) return { kind: "seventh", text: "invades the 7th rank" };
    if (mv.from[0] !== mv.to[0]) {
      const st = fileState(c, mv.to[0], col);
      if (st !== "closed") return { kind: "rookFile", text: `puts the rook on the ${st} ${mv.to[0]}-file` };
    }
    if (rel >= 3 && fromRel < 3) return { kind: "improve", text: `lifts the rook to ${mv.to}, ready to swing across` };
  }

  const fromRel = col === "w" ? +mv.from[1] : 9 - +mv.from[1];
  if ((mv.piece === "n" || mv.piece === "b") && fromRel === 1 && !endgame) return { kind: "develop", text: `develops the ${P} to ${mv.to}` };
  if (mv.piece === "q" && dist(mv.to, theirKing) < dist(mv.from, theirKing) && dist(mv.to, theirKing) <= 3)
    return { kind: "queen", text: `brings the queen closer to the enemy king` };
  if (mv.piece === "n" && rel >= 5 && !c.attackers(mv.to as Square, them).length) return { kind: "improve", text: `plants the knight on the outpost ${mv.to}` };
  const central = "cdef".includes(mv.to[0]) && rank >= 3 && rank <= 6;
  return { kind: "improve", text: central ? `centralises the ${P} on ${mv.to}` : `repositions the ${P} to ${mv.to}` };
}

/* ---------- hints for the user (never the move) ---------- */
const IDEA: Partial<Record<Kind, string>> = {
  castle: "Your king is still in the centre. Make it safe before the position opens.",
  develop: "One of your pieces is still at home doing nothing. Bring it into the game.",
  centre: "Fight for the centre with a pawn — space there helps every piece.",
  storm: "Throw a pawn at their king to open lines for your pieces.",
  space: "Gain space with a pawn — think about where the pawn structure tells you to play.",
  luft: "Give your king some air — a back-rank accident can end the game.",
  passer: "Passed pawns must be pushed.",
  promote: "Your pawn is ready to become a queen.",
  rookFile: "Rooks belong on open (or half-open) files.",
  seventh: "A rook on the 7th rank attacks pawns from the side and traps the king.",
  opposition: "Take the opposition: put your king opposite theirs with one square between.",
  king: "In the endgame the king is a fighting piece. March it toward the action.",
  queen: "Bring your strongest piece closer to their king.",
  defend: "One of your pieces is in danger. Deal with that first.",
  retreat: "Something of yours is attacked. Save it — ideally to a square where it does more.",
  pin: "Pin a piece against something more valuable behind it.",
  attack: "Make a threat: attack something so they must react to you.",
  trade: "A trade helps you here — think about which of their pieces is most annoying.",
  capture: "There's a capture worth making. Count what you take and what comes back.",
  improve: "No tactic now. Find your worst-placed piece and give it a better square.",
};

export interface Hint {
  text: string;
  square?: string;
}

export function coachHints(fen: string, best: string, line?: string[]): Hint[] {
  const d = describe(fen, best, line);
  const tact = tacticHints(fen, best, line);
  const tactical = ["mate", "fork", "win", "check"].includes(d.kind) || (d.kind === "capture" && analyseMove(fen, best, line)?.motif !== "quiet");
  const first = tactical ? tact[0].text : (IDEA[d.kind] ?? tact[0].text);
  return [{ text: first }, tact[1], tact[2]];
}

/* ---------- what the opponent wants ---------- */
export interface Threat {
  san: string;
  from: string;
  to: string;
  text: string;
  /** a real threat (costs material/mate if ignored) vs just their next idea */
  real: boolean;
}

/** Given the current eval (from `them`'s side) and the engine's answer to the null-move position. */
export function readThreat(fen: string, nul: EngineLine | undefined, currentForThem: number, them: C): Threat | null {
  const nf = nullFen(fen);
  if (!nf || !nul?.pv[0]) return null;
  const r = play(nf, nul.pv[0]);
  if (!r) return null;
  const gain = score(nul, them) - currentForThem;
  const d = describe(nf, nul.pv[0], undefined);
  // only moves that hurt us count as threats — rescuing their own attacked piece is not a threat
  const hurts = ["mate", "fork", "win", "capture", "trade", "check", "pin", "attack", "promote", "passer", "seventh", "storm", "queen"].includes(d.kind);
  const real = (nul.mate !== undefined && score(nul, them) > 9000) || (gain >= 120 && hurts);
  if (!real && d.text.startsWith("moves the king")) return null; // an idle king shuffle teaches nothing
  return { san: r.mv.san, from: r.mv.from, to: r.mv.to, text: d.text, real };
}

export function uciToSan(fen: string, uci: string) {
  return play(fen, uci)?.mv.san ?? uci;
}
export function applyUci(fen: string, uci: string) {
  return play(fen, uci);
}
