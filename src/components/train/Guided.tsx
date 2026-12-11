"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Chess } from "chess.js";
import { getEngine, type EngineLine } from "@/lib/engine";
import { applyUci, chooseReply, coachHints, describe, judge, nullFen, readThreat, score, type Hint, type Threat, type Verdict } from "@/lib/guide";
import { diagnose, explainBest, opponentError } from "@/lib/teach";
import { pvToSan } from "@/lib/review";
import { GOAL_TEXT, type Goal } from "@/lib/lessons";
import { Board, type BoardArrow } from "../board/Board";
import { Button, Meter } from "../ui";
import { Check, Eye, Lightbulb, Target, X } from "../icons";

export interface Ply {
  san: string;
  from: string;
  to: string;
  by: "you" | "them";
  mistake?: boolean;
  verdict?: Verdict;
  book?: boolean;
}

export interface GuidedResult {
  success: boolean;
  reason: string;
  moves: number;
  firstTry: number;
  plies: Ply[];
}

interface Turn {
  fen: string;
  lines: EngineLine[];
  best: number;
  hints: Hint[];
  threat: Threat | null;
  lastOpp?: { san: string; text: string; mistake: boolean };
  oppMistake?: string | null;
}
interface Cand {
  san: string;
  from: string;
  to: string;
  text: string;
}
type Stage = "think" | "you" | "check" | "preview" | "done";

const CAND_COLORS = ["rgb(251 146 60 / 0.92)", "rgb(251 146 60 / 0.62)", "rgb(251 146 60 / 0.42)"];
const THREAT = "rgb(248 113 113 / 0.9)";
const GOLD = "rgb(232 180 79 / 0.9)";
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function budget() {
  const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 4 : 4;
  const mobile = typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches;
  const strong = cores >= 8 && !mobile;
  return { main: { depth: strong ? 16 : 13, movetime: strong ? 1500 : 1000 }, nul: { depth: strong ? 12 : 10, movetime: strong ? 600 : 450, multipv: 1 } };
}

export function Guided({
  side,
  startFen,
  prefix = [],
  goal,
  length,
  mistakeRate,
  mode,
  header,
  intro,
  onDone,
  doneSlot,
}: {
  side: "white" | "black";
  startFen: string;
  prefix?: Ply[];
  goal: Goal;
  length: number;
  mistakeRate: number;
  mode: "learn" | "test";
  header?: ReactNode;
  /** shown only until the first move */
  intro?: ReactNode;
  onDone?: (r: GuidedResult) => void;
  doneSlot?: (r: GuidedResult) => ReactNode;
}) {
  const me = side === "white" ? "w" : "b";
  const them = me === "w" ? "b" : "w";
  const [fen, setFen] = useState(startFen);
  const [plies, setPlies] = useState<Ply[]>([]);
  const [stage, setStage] = useState<Stage>("think");
  const [turn, setTurn] = useState<Turn | null>(null);
  const [cands, setCands] = useState<Cand[]>([]);
  const [fb, setFb] = useState<{ tone: "good" | "ok" | "bad"; title: string; text: string; arrow?: BoardArrow } | null>(null);
  const [level, setLevel] = useState(mode === "learn" ? 1 : 0);
  const [showMove, setShowMove] = useState(false);
  const [tries, setTries] = useState(0);
  const [sel, setSel] = useState<string | null>(null);
  const [result, setResult] = useState<GuidedResult | null>(null);

  const gen = useRef(0);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const pliesRef = useRef<Ply[]>([]);
  const triesRef = useRef(0);
  const stats = useRef({ moves: 0, firstTry: 0 });
  const B = useMemo(budget, []);

  const pushPly = (p: Ply) => {
    pliesRef.current = [...pliesRef.current, p];
    setPlies(pliesRef.current);
  };

  const finish = (success: boolean, reason: string) => {
    const r: GuidedResult = { success, reason, moves: stats.current.moves, firstTry: stats.current.firstTry, plies: pliesRef.current };
    setStage("done");
    setResult(r);
    onDone?.(r);
  };

  const finishByState = (c: Chess) => {
    if (c.isCheckmate()) return finish(c.turn() !== me, c.turn() !== me ? "Checkmate!" : "You were checkmated.");
    if (goal === "draw") return finish(true, "Draw secured.");
    return finish(goal === "plan", c.isStalemate() ? "Stalemate — the game is drawn." : "The game is drawn.");
  };

  async function userTurn(f: string, g: number, lastOpp?: { fenBefore: string; san: string; text: string; mistake: boolean }) {
    const c = new Chess(f);
    if (c.isGameOver()) return finishByState(c);
    setStage("think");
    const eng = getEngine();
    const nf = nullFen(f);
    const [main, nul] = await Promise.all([eng.analyse(f, { ...B.main, multipv: 3 }), nf ? eng.analyse(nf, B.nul) : Promise.resolve(null)]);
    if (g !== gen.current) return;
    const lines = main.lines;
    const best = score(lines[0], me);
    const bestUci = lines[0]?.pv[0];
    const bestSans = pvToSan(f, lines[0]?.pv ?? [], 6);
    const threat = nul ? readThreat(f, nul.lines[0], -best, them) : null;
    let oppMistake: string | null = null;
    if (lastOpp?.mistake && bestUci)
      oppMistake = opponentError(lastOpp.fenBefore, lastOpp.san, bestUci, bestSans) ?? `Their ${lastOpp.san} was inaccurate — it gives you a chance. Find the move that makes them pay.`;
    setTurn({ fen: f, lines, best, hints: bestUci ? coachHints(f, bestUci, bestSans) : [], threat, lastOpp, oppMistake });
    setLevel(modeRef.current === "learn" ? 1 : 0);
    setShowMove(false);
    setTries(0);
    triesRef.current = 0;
    setStage("you");
  }

  async function theirTurn(f: string, lines: EngineLine[], g: number) {
    const c = new Chess(f);
    if (c.isGameOver()) return finishByState(c);
    const top = lines.filter((l) => score(lines[0], them) - score(l, them) <= 150).slice(0, 3);
    const cs = top
      .map((l) => {
        const r = applyUci(f, l.pv[0]);
        return r ? { san: r.mv.san, from: r.mv.from, to: r.mv.to, text: describe(f, l.pv[0], pvToSan(f, l.pv, 4)).text } : null;
      })
      .filter(Boolean) as Cand[];
    setCands(cs);
    setStage("preview");
    await sleep(modeRef.current === "learn" ? 2400 : 1200);
    if (g !== gen.current) return;
    const pick = chooseReply(lines, them, mistakeRate);
    const l = lines[pick.index] ?? lines[0];
    const r = applyUci(f, l.pv[0]);
    if (!r) return;
    const text = describe(f, l.pv[0], pvToSan(f, l.pv, 4)).text;
    pushPly({ san: r.mv.san, from: r.mv.from, to: r.mv.to, by: "them", mistake: pick.mistake });
    setFen(r.c.fen());
    setCands([]);
    await userTurn(r.c.fen(), g, { fenBefore: f, san: r.mv.san, text, mistake: pick.mistake });
  }

  // kick off
  useEffect(() => {
    const g = ++gen.current;
    const c = new Chess(startFen);
    (async () => {
      if (c.turn() === me) await userTurn(startFen, g);
      else {
        setStage("think");
        const res = await getEngine().analyse(startFen, { ...B.main, multipv: 4 });
        if (g === gen.current) await theirTurn(startFen, res.lines, g);
      }
    })().catch(() => {});
    return () => {
      gen.current++;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function judgeMove(t: Turn, uci: string, san: string, c: Chess, promo: boolean) {
    const g = gen.current;
    setStage("check");
    setFb(null);
    const after = c.fen();
    setFen(after);
    const isBest = t.lines[0]?.pv[0] === uci;
    const accept = (v: Verdict) => {
      stats.current.moves += 1;
      if (triesRef.current === 0) stats.current.firstTry += 1;
      const mv = applyUci(t.fen, uci)!.mv;
      pushPly({ san, from: mv.from, to: mv.to, by: "you", verdict: v });
    };

    if (c.isCheckmate()) {
      accept("best");
      setFb({ tone: "good", title: "Checkmate", text: "The king is attacked and has no escape." });
      return finish(true, "Checkmate!");
    }
    if (c.isDraw()) {
      if (goal === "draw") {
        accept("good");
        return finish(true, "Draw secured.");
      }
      if (t.best >= 250) {
        setFb({ tone: "bad", title: c.isStalemate() ? "Stalemate!" : `${san} throws away the win`, text: c.isStalemate() ? `${san} leaves their king with no legal move while not in check — that's a draw. Always leave the king a square until you can mate.` : `${san} lets the game end in a draw.` });
        setTries((x) => x + 1);
        triesRef.current += 1;
        await sleep(1500);
        if (g !== gen.current) return;
        setFen(t.fen);
        setStage("you");
        return;
      }
      accept("good");
      return finishByState(c);
    }

    const res = await getEngine().analyse(after, { ...B.main, multipv: 4 });
    if (g !== gen.current) return;
    const afterScore = score(res.lines[0], me);
    const v = judge(t.best, afterScore, goal, isBest);
    const bestUci = t.lines[0]?.pv[0];
    const bestLine = pvToSan(t.fen, t.lines[0]?.pv ?? [], 6);

    if (v === "bad") {
      const refute = pvToSan(after, res.lines[0]?.pv ?? [], 5);
      const r0 = res.lines[0]?.pv[0] ? applyUci(after, res.lines[0].pv[0]) : null;
      const text = goal === "mate" && t.best >= 9000 && afterScore >= 250 ? `${san} keeps the advantage but lets the king out of the box. Mate gets further away — keep shrinking its space.` : diagnose(t.fen, san, refute, t.threat?.real);
      setFb({ tone: "bad", title: `${san} doesn't work`, text, arrow: r0 ? { from: r0.mv.from, to: r0.mv.to, color: THREAT } : undefined });
      triesRef.current += 1;
      setTries(triesRef.current);
      if (triesRef.current >= 2) setLevel((l) => Math.max(l, 2));
      await sleep(1800);
      if (g !== gen.current) return;
      setFen(t.fen);
      setFb((f) => (f ? { ...f, arrow: undefined } : f));
      setStage("you");
      return;
    }

    accept(v);
    const bestSan = bestLine[0];
    if (v === "best") setFb({ tone: "good", title: "Best move", text: explainBest(t.fen, uci, bestLine) });
    else if (v === "good") setFb({ tone: "good", title: "Good move", text: `${san} ${describe(t.fen, uci).text}.${bestSan ? ` The engine's first choice was ${bestSan}, but yours is just as good in practice.` : ""}` });
    else
      setFb({
        tone: "ok",
        title: "Playable",
        text: `${san} is fine, but ${bestSan ?? "another move"} was stronger: it ${bestUci ? describe(t.fen, bestUci, bestLine).text : "kept more pressure"}.`,
      });

    const n = stats.current.moves;
    if (goal === "promote" && promo && afterScore >= 300) return finish(true, "New queen — and the win.");
    if ((goal === "plan" || goal === "draw" || goal === "win") && n >= length) {
      if (goal === "win") return finish(afterScore >= 300, afterScore >= 300 ? "Winning position reached." : "The attack fizzled out.");
      return finish(true, goal === "draw" ? "You held the draw." : "Plan completed.");
    }
    if ((goal === "mate" || goal === "promote") && n >= length) return finish(false, goal === "mate" ? "Too slow — keep the box shrinking every move." : "Out of moves — the pawn needed to run faster.");
    await theirTurn(after, res.lines, g);
  }

  const tryMove = (from: string, to: string) => {
    if (stage !== "you" || !turn) return false;
    const c = new Chess(turn.fen);
    let mv;
    try {
      mv = c.move({ from, to, promotion: "q" });
    } catch {
      return false;
    }
    setSel(null);
    void judgeMove(turn, mv.from + mv.to + (mv.promotion ?? ""), mv.san, c, !!mv.promotion);
    return true;
  };

  const targets = useMemo(() => {
    if (!sel || stage !== "you") return [];
    try {
      return new Chess(fen).moves({ square: sel as never, verbose: true }).map((m) => m.to as string);
    } catch {
      return [];
    }
  }, [sel, fen, stage]);
  const onSquare = (sq: string) => {
    if (stage !== "you") return;
    if (sel && targets.includes(sq)) return void tryMove(sel, sq);
    const p = new Chess(fen).get(sq as never);
    setSel(p && p.color === me ? sq : null);
  };

  /* ---------- board decorations ---------- */
  const arrows: BoardArrow[] = [];
  const marks: Record<string, string> = {};
  if (stage === "preview") cands.forEach((c, i) => arrows.push({ from: c.from, to: c.to, color: CAND_COLORS[i] }));
  if (fb?.arrow) arrows.push(fb.arrow);
  if (stage === "you" && turn) {
    if (turn.threat?.real) arrows.push({ from: turn.threat.from, to: turn.threat.to, color: THREAT });
    if (showMove && turn.lines[0]?.pv[0]) {
      const r = applyUci(turn.fen, turn.lines[0].pv[0]);
      if (r) arrows.push({ from: r.mv.from, to: r.mv.to, color: GOLD });
    }
    if (level >= 2 && turn.hints[1]?.square) marks[turn.hints[1].square] = "#e8b44f";
    if (level >= 3 && turn.hints[2]?.square) marks[turn.hints[2].square] = "#60a5fa";
  }
  const all = [...prefix, ...plies];
  const last = all[all.length - 1];
  const inCheck = useMemo(() => {
    const c = new Chess(fen);
    if (!c.inCheck()) return undefined;
    for (const row of c.board()) for (const p of row) if (p && p.type === "k" && p.color === c.turn()) return p.square as string;
  }, [fen]);
  const startPly = useMemo(() => {
    const p = startFen.split(" ");
    return (Number(p[5]) - 1) * 2 + (p[1] === "b" ? 1 : 0) - prefix.length;
  }, [startFen, prefix.length]);
  const moveNo = (i: number) => {
    const k = startPly + i;
    return k % 2 === 0 ? `${k / 2 + 1}.` : i === 0 ? `${Math.floor(k / 2) + 1}…` : "";
  };
  const counted = goal === "plan" || goal === "draw" || goal === "win";

  return (
    <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,520px)_1fr] lg:gap-10">
      <div>
        <div className="-mx-4 sm:mx-0">
          <Board
            id="guided"
            fen={fen}
            orientation={side}
            lastMove={last && stage !== "check" ? { from: last.from, to: last.to } : undefined}
            check={inCheck}
            rounded={false}
            arrows={arrows}
            marks={marks}
            onMove={stage === "you" ? tryMove : undefined}
            onSquareClick={onSquare}
            selected={sel}
            hints={targets}
          />
        </div>
        <MoveStrip plies={all} moveNo={moveNo} />
      </div>

      <div className="min-w-0">
        {intro && stats.current.moves === 0 && stage !== "done" && intro}
        <div className="flex items-center gap-3">
          <Target className="h-4 w-4 shrink-0 text-gold" />
          <div className="min-w-0 flex-1 text-sm">{GOAL_TEXT[goal](length)}</div>
          <span className="shrink-0 text-xs text-faint tnum">
            {stats.current.moves}/{length}
          </span>
        </div>
        <div className="mt-2">
          <Meter value={stats.current.moves} max={length} height={3} color={counted ? "var(--gold)" : "var(--win)"} />
        </div>

        <div className="mt-5 space-y-4">
          {fb && (
            <div key={`fb-${plies.length}-${fb.title}`} className={`fade rounded-xl p-4 ${fb.tone === "bad" ? "bg-loss/10" : fb.tone === "ok" ? "bg-gold/10" : "bg-win/10"}`}>
              <div className={`eyebrow mb-1 flex items-center gap-1.5 ${fb.tone === "bad" ? "text-loss" : fb.tone === "ok" ? "text-gold" : "text-win"}`}>
                {fb.tone === "bad" ? <X className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />} {fb.title}
              </div>
              <p className="text-[length:calc(15px*var(--ts))] leading-relaxed">{fb.text}</p>
              {fb.tone === "bad" && <p className="mt-2 text-xs text-muted">Taking it back — try again.</p>}
            </div>
          )}

          {stage === "preview" && cands.length > 0 && (
            <div className="fade">
              <div className="eyebrow mb-2">What they might play</div>
              <ul className="space-y-2">
                {cands.map((c, i) => (
                  <li key={c.san} className="flex gap-2.5 text-[length:calc(15px*var(--ts))]">
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CAND_COLORS[i] }} />
                    <span>
                      <span className="font-mono font-semibold">{c.san}</span> <span className="text-muted">— {c.text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(stage === "you" || stage === "check") && turn && (
            <>
              {turn.lastOpp && (
                <div className={`fade ${turn.lastOpp.mistake ? "rounded-xl bg-loss/10 p-4" : ""}`}>
                  <div className={`eyebrow mb-1 ${turn.lastOpp.mistake ? "text-loss" : ""}`}>{turn.lastOpp.mistake ? `Mistake: they played ${turn.lastOpp.san}?` : `They played ${turn.lastOpp.san}`}</div>
                  <p className="text-[length:calc(15px*var(--ts))] leading-relaxed">
                    {cap(turn.lastOpp.text)}.{turn.oppMistake ? ` ${turn.oppMistake}` : ""}
                  </p>
                </div>
              )}
              {turn.threat && (
                <div className="fade flex gap-2.5">
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: turn.threat.real ? THREAT : "var(--faint)" }} />
                  <p className="text-[length:calc(15px*var(--ts))] leading-relaxed">
                    {turn.threat.real ? (
                      <>
                        <span className="font-semibold text-loss">Threat: </span>
                        they want <span className="font-mono font-semibold">{turn.threat.san}</span>, which {turn.threat.text}. Deal with it.
                      </>
                    ) : (
                      <>
                        <span className="font-semibold">Their idea: </span>
                        <span className="text-muted">
                          if given time, <span className="font-mono">{turn.threat.san}</span> {turn.threat.text}. Nothing urgent.
                        </span>
                      </>
                    )}
                  </p>
                </div>
              )}

              <div className="border-t border-line pt-4">
                <div className="font-display text-2xl tracking-tight">{stage === "check" ? "Checking your move…" : "Your move"}</div>
                {stage === "you" && (
                  <>
                    <div className="mt-2 space-y-2">
                      {turn.hints.slice(0, level).map((h, i) => (
                        <p key={i} className="fade flex gap-2 text-[length:calc(15px*var(--ts))]">
                          <Lightbulb className={`mt-0.5 h-4 w-4 shrink-0 ${i === 0 ? "text-gold" : i === 1 ? "text-gold" : "text-[#60a5fa]"}`} />
                          {h.text}
                        </p>
                      ))}
                    </div>
                    <div className="mt-4 flex flex-wrap gap-3">
                      {level < turn.hints.length && (
                        <Button variant="ghost" size="sm" onClick={() => setLevel((l) => l + 1)}>
                          <Lightbulb className="h-3.5 w-3.5" /> {level === 0 ? "Hint" : "Another clue"}
                        </Button>
                      )}
                      {!showMove && (level >= 2 || tries >= 2) && (
                        <Button variant="quiet" size="sm" onClick={() => setShowMove(true)}>
                          <Eye className="h-3.5 w-3.5" /> Show me
                        </Button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </>
          )}

          {stage === "think" && <p className="text-sm text-faint">Coach is reading the position…</p>}
          {stage === "done" && result && doneSlot?.(result)}
        </div>
        {header && <div className="mt-8 border-t border-line pt-6">{header}</div>}
      </div>
    </div>
  );
}

export function MoveStrip({ plies, moveNo }: { plies: Ply[]; moveNo: (i: number) => string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollTo({ left: ref.current.scrollWidth, behavior: "smooth" });
  }, [plies.length]);
  return (
    <div ref={ref} className="no-scrollbar mt-3 flex min-h-8 gap-1 overflow-x-auto font-mono text-sm">
      {plies.map((n, i) => (
        <span
          key={i}
          className={`shrink-0 rounded-md px-1.5 py-1 ${n.mistake ? "text-loss" : i === plies.length - 1 ? "bg-gold/15 text-gold" : n.by === "you" && !n.book ? "text-text" : "text-muted"}`}
        >
          {moveNo(i) && <span className="mr-0.5 text-faint">{moveNo(i)}</span>}
          {n.san}
          {n.mistake ? "?" : n.verdict === "best" ? "!" : ""}
        </span>
      ))}
    </div>
  );
}
