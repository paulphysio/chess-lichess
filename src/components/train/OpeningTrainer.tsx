"use client";

import { useEffect, useMemo, useState } from "react";
import { useFitOnOpen } from "@/lib/useFitOnOpen";
import { Chess } from "chess.js";
import type { Me } from "@/lib/storage";
import { usePlayer } from "@/lib/usePlayer";
import { OPENINGS, allLines, type ONode, type Opening } from "@/lib/openings";
import { Board, type BoardArrow } from "../board/Board";
import { Guided, MoveStrip, type Ply } from "./Guided";
import { getEngine } from "@/lib/engine";
import { nullFen, readThreat, score, type Threat } from "@/lib/guide";

const PREVIEW = ["rgb(251 146 60 / 0.92)", "rgb(251 146 60 / 0.62)", "rgb(251 146 60 / 0.42)"];
const RED = "rgb(248 113 113 / 0.9)";
import { Button, Meter, Segmented } from "../ui";
import { ArrowLeft, ArrowRight, Check, ChevronRight, Lightbulb, RotateCcw } from "../icons";

const KEY = "chesslens:openings";
type Progress = Record<string, string[]>; // opening id -> finished lines ("e4 e5 Nf3 ...")

function loadProgress(): Progress {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}
function saveProgress(p: Progress) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {}
}

export function OpeningTrainer({ me }: { me: Me }) {
  const [open, setOpen] = useState<Opening | null>(null);
  const [progress, setProgress] = useState<Progress>({});
  useEffect(() => setProgress(loadProgress()), []);
  const { state } = usePlayer(me.platform, me.username, { lite: true });

  const mine = useMemo(() => {
    if (state.status !== "ready") return new Set<string>();
    const names = state.data.games.map((g) => `${g.color}|${g.opening.name}`);
    return new Set(OPENINGS.filter((op) => names.some((n) => n.startsWith(op.side) && op.match.some((m) => n.toLowerCase().includes(m.toLowerCase())))).map((o) => o.id));
  }, [state]);

  const finish = (id: string, line: string) => {
    const next = { ...progress, [id]: [...new Set([...(progress[id] ?? []), line])] };
    setProgress(next);
    saveProgress(next);
  };

  if (open) return <Course key={open.id} op={open} done={progress[open.id] ?? []} onFinish={(l) => finish(open.id, l)} onBack={() => setOpen(null)} />;

  const group = (side: "white" | "black") => OPENINGS.filter((o) => o.side === side).sort((a, b) => Number(mine.has(b.id)) - Number(mine.has(a.id)));

  return (
    <div className="mt-6">
      <p className="max-w-xl text-muted">
        Learn the <span className="text-text">idea</span> behind every move, not just the moves. Your opponent varies their replies, and when they make a classic mistake, you&apos;ll learn why it&apos;s a mistake and how to punish it.
      </p>
      {(["white", "black"] as const).map((side) => (
        <section key={side} className="mt-8">
          <div className="eyebrow mb-2">As {side}</div>
          <div className="divide-y divide-line border-y border-line">
            {group(side).map((op) => {
              const total = allLines(op).length;
              const d = (progress[op.id] ?? []).length;
              return (
                <button key={op.id} onClick={() => setOpen(op)} className="group flex w-full items-center gap-4 py-4 text-left">
                  <span className={`h-9 w-9 shrink-0 rounded-full ring-2 ring-line-strong ${side === "white" ? "bg-[#eceae4]" : "bg-[#24272c]"}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{op.name}</span>
                      {mine.has(op.id) && <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[length:calc(10px*var(--ts))] font-semibold text-gold">You play this</span>}
                    </div>
                    <div className="mt-0.5 line-clamp-2 text-xs text-muted">{op.tagline}</div>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="w-24">
                        <Meter value={d} max={total} height={4} color={d >= total ? "var(--win)" : "var(--gold)"} />
                      </div>
                      <span className="text-[length:calc(11px*var(--ts))] text-faint tnum">
                        {d}/{total} lines
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-faint transition group-hover:translate-x-0.5" />
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

type Event = { who: "you" | "them"; node: ONode };

function pick(nodes: ONode[], path: string[], done: Set<string>) {
  // prefer replies that lead to lines the user hasn't finished yet
  const unfinished = nodes.filter((n) => linesUnder(n, [...path, n.san]).some((l) => !done.has(l)));
  const pool = unfinished.length ? unfinished : nodes;
  const total = pool.reduce((s, n) => s + (n.w ?? 1), 0);
  let r = Math.random() * total;
  for (const n of pool) if ((r -= n.w ?? 1) <= 0) return n;
  return pool[0];
}
function linesUnder(n: ONode, path: string[]): string[] {
  if (!n.next?.length) return [path.join(" ")];
  return n.next.flatMap((c) => linesUnder(c, [...path, c.san]));
}

function Course({ op, done, onFinish, onBack }: { op: Opening; done: string[]; onFinish: (line: string) => void; onBack: () => void }) {
  const doneSet = useMemo(() => new Set(done), [done]);
  const [mode, setMode] = useState<"learn" | "test">("learn");
  const [path, setPath] = useState<ONode[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showMove, setShowMove] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const [round, setRound] = useState(0);

  const sans = path.map((n) => n.san);
  const { fen, last } = useMemo(() => {
    const c = new Chess();
    let lm: { from: string; to: string } | undefined;
    for (const s of sans) {
      const m = c.move(s);
      lm = { from: m.from, to: m.to };
    }
    return { fen: c.fen(), last: lm };
  }, [sans.join(" ")]); // eslint-disable-line react-hooks/exhaustive-deps

  const options = path.length ? (path[path.length - 1].next ?? []) : op.root;
  const userTurn = (path.length % 2 === 0) === (op.side === "white");
  const finished = path.length > 0 && options.length === 0;
  const expected = userTurn ? options[0] : undefined;

  // opponent replies automatically
  useEffect(() => {
    if (finished || userTurn || !options.length) return;
    const t = setTimeout(() => {
      const n = pick(options, sans, doneSet);
      setPath((p) => [...p, n]);
      setEvents((e) => [...e.slice(-1), { who: "them", node: n }]);
    }, path.length === 0 ? 1200 : mode === "learn" ? 2400 : 1100);
    return () => clearTimeout(t);
  }, [path, round]); // eslint-disable-line react-hooks/exhaustive-deps

  // engine: what does the opponent want right now?
  const [threat, setThreat] = useState<{ fen: string; t: Threat | null } | null>(null);
  useEffect(() => {
    if (!userTurn || finished || path.length === 0) return;
    const nf = nullFen(fen);
    if (!nf) return;
    let live = true;
    const eng = getEngine();
    const me = op.side === "white" ? "w" : "b";
    Promise.all([eng.analyse(fen, { depth: 11, movetime: 600 }), eng.analyse(nf, { depth: 10, movetime: 450 })])
      .then(([main, nul]) => {
        if (live) setThreat({ fen, t: readThreat(fen, nul.lines[0], -score(main.lines[0], me), me === "w" ? "b" : "w") });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [fen, userTurn, finished]); // eslint-disable-line react-hooks/exhaustive-deps
  const curThreat = threat?.fen === fen ? threat.t : null;

  const bookPlies: Ply[] = useMemo(() => {
    const c = new Chess();
    return path.map((n, i) => {
      const m = c.move(n.san);
      return { san: m.san, from: m.from, to: m.to, by: (i % 2 === 0) === (op.side === "white") ? "you" : "them", mistake: !!n.mistake, book: true };
    });
  }, [sans.join(" ")]); // eslint-disable-line react-hooks/exhaustive-deps
  const bookUserMoves = bookPlies.filter((p) => p.by === "you").length;

  const expectedMove = useMemo(() => {
    if (!expected) return null;
    try {
      return new Chess(fen).move(expected.san);
    } catch {
      return null;
    }
  }, [expected, fen]);

  const tryMove = (from: string, to: string) => {
    if (!userTurn || !expected || finished) return false;
    const c = new Chess(fen);
    let mv;
    try {
      mv = c.move({ from, to, promotion: "q" });
    } catch {
      return false;
    }
    setSel(null);
    if (mv.san === expected.san || (expectedMove && mv.lan === expectedMove.lan)) {
      setPath((p) => [...p, expected]);
      setEvents((e) => [...e.slice(-1), { who: "you", node: expected }]);
      setWrong(null);
      setShowHint(false);
      setShowMove(false);
      return true;
    }
    setWrong(mv.san);
    if (mode === "test") setShowHint(true);
    return false;
  };

  const targets = useMemo(() => {
    if (!sel || !userTurn) return [];
    try {
      return new Chess(fen).moves({ square: sel as never, verbose: true }).map((m) => m.to as string);
    } catch {
      return [];
    }
  }, [sel, fen, userTurn]);
  const onSquare = (sq: string) => {
    if (!userTurn || finished) return;
    if (sel && targets.includes(sq)) return void tryMove(sel, sq);
    const p = new Chess(fen).get(sq as never);
    setSel(p && p.color === (op.side === "white" ? "w" : "b") ? sq : null);
  };

  const restart = () => {
    setPath([]);
    setEvents([]);
    setWrong(null);
    setShowHint(false);
    setShowMove(false);
    setRound((r) => r + 1);
  };

  const total = allLines(op).length;
  const moveNo = (i: number) => (i % 2 === 0 ? `${i / 2 + 1}.` : `${Math.floor(i / 2) + 1}…`);
  const previewing = !finished && !userTurn && path.length > 0 && options.length > 0;
  const arrows: BoardArrow[] = [];
  if (showMove && expectedMove) arrows.push({ from: expectedMove.from, to: expectedMove.to, color: "rgb(232 180 79 / 0.85)" });
  if (userTurn && curThreat?.real) arrows.push({ from: curThreat.from, to: curThreat.to, color: RED });
  const previews = previewing
    ? (options
        .map((n) => {
          try {
            const m = new Chess(fen).move(n.san);
            return { node: n, from: m.from, to: m.to };
          } catch {
            return null;
          }
        })
        .filter(Boolean)
        .slice(0, 3) as { node: ONode; from: string; to: string }[])
    : [];
  previews.forEach((p, i) => arrows.push({ from: p.from, to: p.to, color: PREVIEW[i] }));

  const header = (
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface" aria-label="Back to openings">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">{op.name}</div>
          <div className="text-xs text-muted tnum">
            {done.length}/{total} lines learned · you play {op.side}
          </div>
        </div>
        <Segmented
          size="sm"
          value={mode}
          onChange={setMode}
          options={[
            { value: "learn", label: "Learn" },
            { value: "test", label: "Test" },
          ]}
        />
      </div>
  );

  const fitRef = useFitOnOpen<HTMLDivElement>();
  if (finished) {
    const length = Math.max(6, 15 - bookUserMoves);
    return (
      <div className="mt-6">
        {header}
        <Guided
          key={`${round}-${sans.join(" ")}`}
          side={op.side}
          startFen={fen}
          prefix={bookPlies}
          goal="plan"
          length={length}
          mistakeRate={0.22}
          mode={mode}
          onDone={() => onFinish(sans.join(" "))}
          intro={
            <div className="mb-5 rounded-xl bg-surface p-4">
              <div className="eyebrow mb-1 text-gold">Out of book, now play the plan</div>
              <p className="text-sm text-muted">
                You know the theory. The coach plays on to move {bookUserMoves + length}: orange arrows show what your opponent might do, red ones their threats, and clues guide you, never the move itself.
              </p>
            </div>
          }
          doneSlot={(r) => (
            <div className="fade border-t border-line pt-6">
              <div className="font-display text-3xl tracking-tight">
                Line learned<span className="text-gold">.</span>
              </div>
              <p className="mt-2 text-sm text-muted tnum">
                {r.firstTry}/{r.moves} moves after the book found on the first try.
              </p>
              <StructureLesson op={op} />
              <div className="mt-6 flex flex-wrap gap-3">
                <Button onClick={restart}>
                  {done.length >= total ? (
                    <>
                      <RotateCcw className="h-4 w-4" /> Practise again
                    </>
                  ) : (
                    <>
                      Next line <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
                <Button variant="ghost" onClick={onBack}>
                  Other openings
                </Button>
              </div>
            </div>
          )}
        />
      </div>
    );
  }

  return (
    <div ref={fitRef} className="mt-6 scroll-mt-20">
      {header}

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,520px)_1fr] lg:gap-10">
        <div>
          <div className="-mx-4 sm:mx-0">
            <Board id="opening" fen={fen} orientation={op.side} lastMove={last} rounded={false} arrows={arrows} onMove={userTurn ? tryMove : undefined} onSquareClick={onSquare} selected={sel} hints={targets} />
          </div>
          <MoveStrip plies={bookPlies} moveNo={(i) => (i % 2 === 0 ? moveNo(i) : "")} />
        </div>

        <div className="min-w-0">
          <div className="space-y-4">
            {events.map((e, i) => (
              <div key={`${path.length}-${i}`} className="fade">
                {e.who === "them" ? (
                  <div className={e.node.mistake ? "rounded-xl bg-loss/10 p-4" : ""}>
                    <div className={`eyebrow mb-1 ${e.node.mistake ? "text-loss" : ""}`}>{e.node.mistake ? `Mistake: they played ${e.node.san}?` : `They played ${e.node.san}`}</div>
                    <p className="text-[length:calc(15px*var(--ts))] leading-relaxed">{e.node.why}</p>
                  </div>
                ) : (
                  <div>
                    <div className="eyebrow mb-1 flex items-center gap-1.5 text-win">
                      <Check className="h-3.5 w-3.5" /> {e.node.san}
                    </div>
                    <p className="text-[length:calc(15px*var(--ts))] leading-relaxed text-muted">{e.node.why}</p>
                  </div>
                )}
              </div>
            ))}
          </div>

          {previews.length > 0 && (
            <div className="fade mt-5">
              <div className="eyebrow mb-2">What they might play</div>
              <ul className="space-y-2">
                {previews.map((p, i) => (
                  <li key={p.node.san} className="flex gap-2.5 text-[length:calc(15px*var(--ts))]">
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: PREVIEW[i] }} />
                    <span>
                      <span className="font-mono font-semibold">{p.node.san}:</span>{" "}
                      <span className="text-muted">{p.node.mistake ? "a tempting move that's actually a mistake. If they play it, you'll learn how to punish it." : p.node.why}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {userTurn && curThreat && (
            <div className="fade mt-5 flex gap-2.5">
              <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: curThreat.real ? RED : "var(--faint)" }} />
              <p className="text-[length:calc(15px*var(--ts))] leading-relaxed">
                {curThreat.real ? (
                  <>
                    <span className="font-semibold text-loss">Threat: </span>
                    they want <span className="font-mono font-semibold">{curThreat.san}</span>, which {curThreat.text}.
                  </>
                ) : (
                  <>
                    <span className="font-semibold">Their idea: </span>
                    <span className="text-muted">
                      next they&apos;d like <span className="font-mono">{curThreat.san}</span>, which {curThreat.text}.
                    </span>
                  </>
                )}
              </p>
            </div>
          )}
          {userTurn && expected && (
            <div className="mt-5 border-t border-line pt-5">
              <div className="font-display text-2xl tracking-tight">Your move</div>
              {(mode === "learn" || showHint) && (
                <p className="fade mt-2 flex gap-2 text-[length:calc(15px*var(--ts))]">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  {expected.idea}
                </p>
              )}
              {wrong && (
                <p className="fade mt-3 text-sm text-loss">
                  {wrong} isn&apos;t the move in this line{mode === "learn" ? ", re-read the idea above." : "."}
                </p>
              )}
              <div className="mt-4 flex flex-wrap gap-3">
                {mode === "test" && !showHint && (
                  <Button variant="ghost" size="sm" onClick={() => setShowHint(true)}>
                    <Lightbulb className="h-3.5 w-3.5" /> Hint
                  </Button>
                )}
                {!showMove && (wrong || mode === "learn") && (
                  <Button variant="quiet" size="sm" onClick={() => setShowMove(true)}>
                    Show the move
                  </Button>
                )}
              </div>
            </div>
          )}
          {!userTurn && previews.length === 0 && <p className="mt-5 text-sm text-faint">Opponent is thinking…</p>}
          {path.length === 0 && (
            <div className="mt-2">
              <StructureLesson op={op} compact />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StructureLesson({ op, compact }: { op: Opening; compact?: boolean }) {
  const s = op.structure;
  return (
    <div className={compact ? "" : "mt-6"}>
      <div className="eyebrow mb-2">Structure · {s.name}</div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <div className="mb-1.5 text-sm font-semibold text-gold">Your plan</div>
          <ul className="space-y-1.5 text-sm text-muted">
            {s.you.map((t) => (
              <li key={t} className="flex gap-2">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gold" />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="mb-1.5 text-sm font-semibold">Their plan</div>
          <ul className="space-y-1.5 text-sm text-muted">
            {s.them.map((t) => (
              <li key={t} className="flex gap-2">
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-faint" />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="mt-3 text-sm">
        <span className="font-semibold">Pawn breaks: </span>
        <span className="text-muted">{s.breaks}</span>
      </p>
    </div>
  );
}
