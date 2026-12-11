import { Chess } from "chess.js";
import type { Game } from "./types";

export interface PositionalHabit {
  key: string;
  title: string;
  value: string;
  status: "good" | "ok" | "bad";
  principle: string;
  fix: string;
}

export interface StyleReport {
  sample: number;
  habits: PositionalHabit[];
  axes: { key: string; label: string; value: number }[];
  archetype: { name: string; gm: string; blurb: string; study: string; studyWhy: string };
  raw: Record<string, number>;
}

interface Features {
  castleMove: number | null;
  earlyQueen: boolean;
  undeveloped: number;
  centerPawns: number;
  doubled: number;
  isolated: number;
  oppositeCastle: boolean;
  aggressive: number; // checks+captures
  myMoves: number;
  queensOff20: boolean;
  advancedPieces: number;
  reachedEndgame: boolean;
}

const HOME: Record<"w" | "b", string[]> = { w: ["b1", "g1", "c1", "f1"], b: ["b8", "g8", "c8", "f8"] };

function pawnStructure(c: Chess, color: "w" | "b") {
  const files = Array(8).fill(0);
  for (const row of c.board()) for (const sq of row) if (sq && sq.type === "p" && sq.color === color) files[sq.square.charCodeAt(0) - 97]++;
  let doubled = 0,
    isolated = 0;
  files.forEach((n, f) => {
    if (n > 1) doubled += n - 1;
    if (n > 0 && !(files[f - 1] > 0) && !(files[f + 1] > 0)) isolated += n;
  });
  return { doubled, isolated };
}

function features(g: Game): Features | null {
  if (g.initialFen || g.moves.length < 30) return null;
  const me = g.color === "white" ? "w" : "b";
  const c = new Chess();
  const f: Features = {
    castleMove: null,
    earlyQueen: false,
    undeveloped: 0,
    centerPawns: 0,
    doubled: 0,
    isolated: 0,
    oppositeCastle: false,
    aggressive: 0,
    myMoves: 0,
    queensOff20: false,
    advancedPieces: 0,
    reachedEndgame: false,
  };
  let myCastle: "k" | "q" | null = null,
    oppCastle: "k" | "q" | null = null;
  let structTaken = false;
  for (let i = 0; i < g.moves.length; i++) {
    let m;
    try {
      m = c.move(g.moves[i]);
    } catch {
      break;
    }
    const moveNo = Math.floor(i / 2) + 1;
    const mine = m.color === me;
    if (mine) {
      f.myMoves++;
      if (m.san.includes("+") || m.captured) f.aggressive++;
      if (m.piece === "q" && moveNo <= 5) f.earlyQueen = true;
      if (m.flags.includes("k") || m.flags.includes("q")) {
        myCastle = m.flags.includes("k") ? "k" : "q";
        f.castleMove = moveNo;
      }
      if (moveNo === 10) {
        f.undeveloped = HOME[me].filter((sq) => {
          const p = c.get(sq as never);
          return p && p.color === me && (p.type === "n" || p.type === "b");
        }).length;
        const centre = me === "w" ? ["d4", "e4", "d5", "e5"] : ["d5", "e5", "d4", "e4"];
        f.centerPawns = centre.filter((sq) => {
          const p = c.get(sq as never);
          return p && p.color === me && p.type === "p";
        }).length;
      }
      if (moveNo === 20) {
        let adv = 0;
        for (const row of c.board())
          for (const sq of row)
            if (sq && sq.color === me && "nbrq".includes(sq.type)) {
              const rank = Number(sq.square[1]);
              if ((me === "w" && rank >= 5) || (me === "b" && rank <= 4)) adv++;
            }
        f.advancedPieces = adv;
        const fen = c.fen().split(" ")[0];
        f.queensOff20 = !fen.includes("Q") && !fen.includes("q");
      }
      if (moveNo === 25 && !structTaken) {
        Object.assign(f, pawnStructure(c, me));
        structTaken = true;
      }
    } else if (m.flags.includes("k") || m.flags.includes("q")) oppCastle = m.flags.includes("k") ? "k" : "q";
    if (!f.reachedEndgame) {
      let mm = 0;
      for (const ch of c.fen().split(" ")[0]) if ("nbrqNBRQ".includes(ch)) mm++;
      if (mm <= 6) f.reachedEndgame = true;
    }
  }
  if (!structTaken) Object.assign(f, pawnStructure(c, me));
  f.oppositeCastle = !!myCastle && !!oppCastle && myCastle !== oppCastle;
  return f;
}

const clamp = (x: number) => Math.max(0, Math.min(100, Math.round(x)));
const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);

export function styleReport(games: Game[], opts: { avgLeftAtEnd?: number } = {}): StyleReport | null {
  const sample = games.slice(0, 160);
  const fs = sample.map(features).filter((f): f is Features => !!f);
  if (fs.length < 12) return null;

  const castled = fs.filter((f) => f.castleMove != null);
  const castleAvg = avg(castled.map((f) => f.castleMove!));
  const neverCastle = 1 - castled.length / fs.length;
  const earlyQ = fs.filter((f) => f.earlyQueen).length / fs.length;
  const undeveloped = avg(fs.map((f) => f.undeveloped));
  const center = avg(fs.map((f) => f.centerPawns));
  const doubled = avg(fs.map((f) => f.doubled));
  const isolated = avg(fs.map((f) => f.isolated));
  const advanced = avg(fs.map((f) => f.advancedPieces));
  const aggression = fs.reduce((s, f) => s + f.aggressive, 0) / Math.max(1, fs.reduce((s, f) => s + f.myMoves, 0));
  const oppCastle = fs.filter((f) => f.oppositeCastle).length / fs.length;
  const queensOff = fs.filter((f) => f.queensOff20).length / fs.length;
  const endgames = fs.filter((f) => f.reachedEndgame).length / fs.length;

  const status = (good: boolean, ok: boolean): PositionalHabit["status"] => (good ? "good" : ok ? "ok" : "bad");
  const pct = (x: number) => `${Math.round(x * 100)}%`;

  const habits: PositionalHabit[] = [
    {
      key: "castle",
      title: "King safety",
      value: castled.length ? `castles on move ${castleAvg.toFixed(1)} · never in ${pct(neverCastle)}` : "rarely castles",
      status: status(castleAvg <= 10 && neverCastle < 0.15, castleAvg <= 13 && neverCastle < 0.3),
      principle: "Strong players usually castle by move 8–10. An uncastled king in an open centre loses games before the middlegame starts.",
      fix: "Make castling part of your opening plan: develop the kingside knight and bishop first, then castle before launching anything.",
    },
    {
      key: "develop",
      title: "Development",
      value: `${undeveloped.toFixed(1)} minor pieces still at home on move 10`,
      status: status(undeveloped <= 0.6, undeveloped <= 1.2),
      principle: "Every move in the opening should bring a new piece into play. Pieces left on the back rank are pieces you play without.",
      fix: "Follow the rule: knights before bishops, no piece moves twice before all are out, and connect your rooks by move 12.",
    },
    {
      key: "queen",
      title: "Early queen sorties",
      value: `queen moves before move 6 in ${pct(earlyQ)} of games`,
      status: status(earlyQ <= 0.12, earlyQ <= 0.25),
      principle: "An early queen becomes a target — your opponent develops with tempo by attacking it.",
      fix: "Keep the queen home until your minor pieces are developed, unless it wins material by force.",
    },
    {
      key: "centre",
      title: "Central control",
      value: `${center.toFixed(1)} pawns on the central squares at move 10`,
      status: status(center >= 1.2, center >= 0.7),
      principle: "Pawns on d4/e4 (or d5/e5) give your pieces space and squares. Controlling the centre is the foundation of every plan.",
      fix: "Aim to place or support a pawn on d4/e4 (d5/e5 as Black). If you play hypermodern lines, make sure you challenge the centre with ...c5, ...f5 or ...e5 by move 8.",
    },
    {
      key: "structure",
      title: "Pawn structure",
      value: `${isolated.toFixed(1)} isolated · ${doubled.toFixed(1)} doubled pawns at move 25`,
      status: status(isolated <= 0.8 && doubled <= 0.5, isolated <= 1.4 && doubled <= 0.9),
      principle: "Isolated and doubled pawns are long-term weaknesses: they can't be defended by other pawns and give your opponent targets and outposts.",
      fix: "Before capturing, ask which way to recapture keeps your pawns connected. Prefer recapturing towards the centre.",
    },
    {
      key: "activity",
      title: "Piece activity",
      value: `${advanced.toFixed(1)} pieces in the enemy half at move 20`,
      status: status(advanced >= 1.6, advanced >= 1),
      principle: "Active pieces create threats; passive pieces only defend. Outposts on the 5th/6th rank (supported by a pawn) are worth more than material.",
      fix: "In every middlegame, find your worst piece and improve it. Look for outposts your opponent's pawns can no longer attack.",
    },
  ];

  const draws = sample.filter((g) => g.result === "draw").length / sample.length;
  const shortDecisive = sample.filter((g) => g.result !== "draw" && g.moves.length < 60).length / sample.length;
  const families = new Set(sample.map((g) => `${g.color}${g.opening.family}`)).size;
  const gambits = sample.filter((g) => /gambit/i.test(g.opening.name)).length / sample.length;
  const speed = opts.avgLeftAtEnd != null ? clamp(opts.avgLeftAtEnd * 1.4) : 50;

  const axes = [
    { key: "attack", label: "Aggression", value: clamp((aggression - 0.18) * 260 + oppCastle * 60 + gambits * 120) },
    { key: "tactics", label: "Tactics", value: clamp(shortDecisive * 160) },
    { key: "endgame", label: "Endgame", value: clamp(endgames * 110 + queensOff * 40) },
    { key: "solid", label: "Solidity", value: clamp(draws * 250 + (1 - isolated / 2) * 40 + (castleAvg && castleAvg <= 10 ? 15 : 0)) },
    { key: "speed", label: "Speed", value: speed },
    { key: "range", label: "Range", value: clamp((families / sample.length) * 260) },
  ];

  const ARCH: Record<string, StyleReport["archetype"]> = {
    attack: {
      name: "The Attacker",
      gm: "Mikhail Tal",
      blurb: "You go for the king. Checks, captures and sacrifices come naturally, and you thrive in chaos.",
      study: "Tigran Petrosian",
      studyWhy: "to learn prophylaxis — stopping your opponent's counterplay before your attack lands.",
    },
    tactics: {
      name: "The Tactician",
      gm: "Garry Kasparov",
      blurb: "Your games are short and decisive. You spot combinations and punish mistakes quickly.",
      study: "José Raúl Capablanca",
      studyWhy: "to win the long games too — simple, clean endgame technique.",
    },
    endgame: {
      name: "The Grinder",
      gm: "Magnus Carlsen",
      blurb: "You're happy to trade down and squeeze small edges. Long games favour you.",
      study: "Mikhail Tal",
      studyWhy: "to add sharp attacking ideas so you can win quickly when the chance appears.",
    },
    solid: {
      name: "The Rock",
      gm: "Tigran Petrosian",
      blurb: "You're hard to beat. Safe kings, sound structures and few unforced errors.",
      study: "Garry Kasparov",
      studyWhy: "to convert solidity into wins with dynamic, initiative-driven play.",
    },
    speed: {
      name: "The Blitzer",
      gm: "Hikaru Nakamura",
      blurb: "You move fast and trust your intuition, often leaving opponents in time trouble.",
      study: "Anatoly Karpov",
      studyWhy: "to slow down at critical moments and play the precise, positional move.",
    },
    range: {
      name: "The Universal",
      gm: "Viswanathan Anand",
      blurb: "You play everything — a wide repertoire and comfort in all kinds of positions.",
      study: "Vladimir Kramnik",
      studyWhy: "to build a deep, reliable core repertoire you know better than your opponents.",
    },
  };
  const top = [...axes].sort((a, b) => b.value - a.value)[0];

  return {
    sample: fs.length,
    habits,
    axes,
    archetype: ARCH[top.key],
    raw: { castleAvg, neverCastle, earlyQ, undeveloped, center, doubled, isolated, advanced, aggression, oppCastle, queensOff, endgames },
  };
}
