/* Turns an engine verdict into human teaching: what went wrong, what to look for, and why the answer works. */
import { Chess, type Move, type Square } from "chess.js";

const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const NAME: Record<string, string> = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
const FILES = "abcdefgh";

export type Motif = "mate" | "fork" | "free" | "winsMaterial" | "sacrifice" | "check" | "defence" | "quiet";

export interface MoveFacts {
  move: Move;
  motif: Motif;
  mateIn?: number;
  targets: { square: string; piece: string }[]; // what the move hits
  defenders: string[]; // own pieces protecting the destination
  attackedBy: string[]; // enemy pieces attacking the destination
}

function tryMove(c: Chess, m: string) {
  try {
    return c.move(m.length >= 4 && /^[a-h][1-8][a-h][1-8]/.test(m) ? { from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] || "q" } : m);
  } catch {
    return null;
  }
}

const zone = (sq: string) => {
  const f = FILES.indexOf(sq[0]);
  return f <= 2 ? "queenside" : f >= 5 ? "kingside" : "centre";
};

/** Pieces of `color` attacked by the piece standing on `from` in position `c`. */
function hits(c: Chess, from: string, them: "w" | "b") {
  const out: { square: string; piece: string }[] = [];
  for (const row of c.board())
    for (const p of row) {
      if (!p || p.color !== them) continue;
      const atk = c.attackers(p.square as Square, them === "w" ? "b" : "w");
      if (atk.includes(from as Square)) out.push({ square: p.square, piece: p.type });
    }
  return out;
}

export function analyseMove(fen: string, uciOrSan: string, line?: string[]): MoveFacts | null {
  const c = new Chess(fen);
  const before = new Chess(fen);
  const mv = tryMove(c, uciOrSan);
  if (!mv) return null;
  const me = mv.color;
  const them = me === "w" ? "b" : "w";
  const mateIdx = line?.findIndex((s) => s.includes("#")) ?? -1;
  const mateIn = c.isCheckmate() ? 1 : mateIdx >= 0 && mateIdx % 2 === 0 ? mateIdx / 2 + 1 : undefined;
  const targets = hits(c, mv.to, them).filter((t) => t.piece !== "p" || !before.attackers(t.square as Square, them).length);
  const defenders = c.attackers(mv.to as Square, me).filter((s) => s !== mv.to).map((s) => NAME[c.get(s)!.type]);
  const attackedBy = c.attackers(mv.to as Square, them).map((s) => NAME[c.get(s)!.type]);
  const valuable = hits(c, mv.to, them).filter((t) => VALUE[t.piece] > VALUE[mv.piece] || t.piece === "k" || !c.attackers(t.square as Square, them).length);

  let motif: Motif = "quiet";
  const capturedFree = mv.captured && before.attackers(mv.to as Square, them).length === 0;
  if (mateIn) motif = "mate";
  else if (valuable.length >= 2) motif = "fork";
  else if (capturedFree) motif = "free";
  else if (attackedBy.length && VALUE[mv.piece] > VALUE[mv.captured ?? "p"] + 1 && !defenders.length) motif = "sacrifice";
  else if (mv.captured && VALUE[mv.captured] > VALUE[mv.piece]) motif = "winsMaterial";
  else if (attackedBy.length && VALUE[mv.piece] > (mv.captured ? VALUE[mv.captured] : 0) + 1) motif = "sacrifice";
  else if (c.inCheck()) motif = "check";
  else if (mv.captured) motif = "winsMaterial";
  return { move: mv, motif, mateIn, targets: valuable, defenders, attackedBy };
}

const sideName = (c: "w" | "b") => (c === "w" ? "White" : "Black");

/* ---------- what went wrong ---------- */
export function diagnose(fen: string, playedSan: string, refute?: string[], prevThreat?: boolean): string {
  const c = new Chess(fen);
  const mv = tryMove(c, playedSan);
  if (!mv) return `In the game you played ${playedSan}.`;
  if (!refute?.length) return `You played ${playedSan}. It isn't a blunder of one move — it lets the position slip. Look for a stronger, more forcing idea.`;
  const reply = analyseMove(c.fen(), refute[0], refute);
  const who = mv.color === "w" ? "Black" : "White";
  if (!reply) return `${playedSan} allowed ${refute[0]}.`;
  if (reply.motif === "mate") return `${playedSan} walked into a forced mate: ${who} plays ${refute.slice(0, 5).join(" ")}.`;
  const r = reply.move;
  if (r.captured && (reply.motif === "free" || reply.motif === "winsMaterial"))
    return `${playedSan} left your ${NAME[r.captured]} on ${r.to} ${reply.motif === "free" ? "undefended" : "under-protected"} — ${who} simply takes it with ${r.san}.`;
  if (reply.motif === "fork")
    return `${playedSan} allowed ${r.san}, a ${NAME[r.piece]} fork hitting your ${reply.targets.map((t) => NAME[t.piece]).join(" and ")}.`;
  if (r.san.includes("+")) return `${playedSan} allowed ${r.san}! — a check that wins time and material.`;
  if (prevThreat) return `${playedSan} ignored your opponent's threat. ${who} follows up with ${refute.slice(0, 3).join(" ")}.`;
  return `${playedSan} lets ${who} take over with ${refute.slice(0, 3).join(" ")}.`;
}

/* ---------- progressive hints (never the move itself) ---------- */
export function hints(fen: string, best: string, line?: string[]) {
  const f = analyseMove(fen, best, line);
  if (!f) return [{ text: "Checks, captures, threats — look at the most forcing moves first." }];
  const mv = f.move;
  const idea: Record<Motif, string> = {
    mate: f.mateIn === 1 ? "There's checkmate in one. Look at every check you have." : `There's a forced mate in ${f.mateIn}. Start with checks — even ones that seem to lose material.`,
    fork: "One move can attack two things at once. Which of your pieces can hit two targets?",
    free: "Something of theirs is loose. Find the enemy piece that isn't defended.",
    winsMaterial: "You can win material. Compare what you capture with what can capture back.",
    sacrifice: "The best move gives something up. Look for a sacrifice that opens their king or wins it back with interest.",
    check: "Forcing moves first: a check here changes everything.",
    defence: "First stop their threat — what does your opponent want to do next?",
    quiet: "No tactic here. Find your worst-placed piece and the plan that improves it — or what your opponent is threatening.",
  };
  const zoneSq = f.targets[0]?.square ?? mv.to;
  return [
    { text: idea[f.motif] },
    { text: `Focus on the ${zone(zoneSq)} — the key square is ${zoneSq}.`, square: zoneSq },
    { text: `Use your ${NAME[mv.piece]}.`, square: mv.from },
  ];
}

/* ---------- why the answer works ---------- */
export function explainBest(fen: string, best: string, line?: string[]): string {
  const f = analyseMove(fen, best, line);
  if (!f) return "";
  const mv = f.move;
  const by = sideName(mv.color);
  const cap = mv.captured ? ` takes the ${NAME[mv.captured]}` : ` goes to ${mv.to}`;
  const base = `${mv.san}: the ${NAME[mv.piece]}${cap}`;
  switch (f.motif) {
    case "mate":
      return f.mateIn === 1
        ? `${base} — checkmate. ${f.defenders.length ? `It's protected by your ${f.defenders[0]}, ` : ""}and the king has no square to run to.`
        : `${base} — the start of a forced mate in ${f.mateIn}: ${line?.slice(0, (f.mateIn ?? 1) * 2 - 1).join(" ")}. Every move is forcing, so ${by === "White" ? "Black" : "White"} never gets a free move.`;
    case "fork":
      return `${base} and attacks the ${f.targets.map((t) => `${NAME[t.piece]} on ${t.square}`).join(" and the ")} at the same time. They can only save one.`;
    case "free":
      return `${base} for free — nothing defended it. Always scan for loose pieces: "loose pieces drop off".`;
    case "winsMaterial":
      return `${base}, winning material: what you capture is worth more than what you can lose.`;
    case "sacrifice":
      return `${base}. It looks like it hangs, but taking it costs more than it wins${line?.length && line.length > 1 ? ` — the point is ${line.slice(1, 4).join(" ")}` : ""}.`;
    case "check":
      return `${base} with check, so your opponent has no time to fix their position${line?.length && line.length > 1 ? `: ${line.slice(1, 4).join(" ")}` : ""}.`;
    default:
      return `${base}. A quiet move that improves your position${line?.length && line.length > 1 ? ` — the engine's plan continues ${line.slice(1, 4).join(" ")}` : ""}.`;
  }
}

/** Why the opponent's previous move was a mistake, if it was. */
export function opponentError(prevFen: string | undefined, prevSan: string | undefined, best: string, line?: string[]) {
  if (!prevFen || !prevSan) return null;
  const after = new Chess(prevFen);
  if (!tryMove(after, prevSan)) return null;
  const f = analyseMove(after.fen(), best, line);
  if (!f) return null;
  const why: Partial<Record<Motif, string>> = {
    mate: f.mateIn === 1 ? "it ignored your threat and allowed checkmate in one" : "it weakened their king so much that a forced mate now works",
    fork: "it put two pieces where a single move can attack both",
    free: `it left the ${f.move.captured ? NAME[f.move.captured] : "piece"} on ${f.move.to} without protection`,
    winsMaterial: "it left material under-protected",
    sacrifice: "it removed a key defender, so a sacrifice now works",
    check: "it left their king exposed to checks",
  };
  const w = why[f.motif];
  return w ? `Your opponent's ${prevSan} was a mistake: ${w}.` : null;
}

export const LESSON: Record<string, string> = {
  "Missed mate": "Before every move, look at all your checks — the strongest players never skip this.",
  "Allowed mate": "Keep a defender near your king and give it an escape square (luft) at a calm moment.",
  "Hung material": "Before you let go of a piece, ask: what does this move leave undefended?",
  "Missed tactic": "Checks, captures, threats — in that order, for you and for your opponent.",
  "Opening error": "Develop, castle and fight for the centre before you start an attack.",
  "Endgame technique": "In endgames, activate your king and create a passed pawn.",
  Positional: "Find your worst piece and improve it; trade your bad pieces for their good ones.",
};
