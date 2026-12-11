"use client";

import { useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";
import type { Me } from "@/lib/storage";
import { usePlayer } from "@/lib/usePlayer";
import { OPENINGS, allLines, type ONode, type Opening } from "@/lib/openings";
import { Board } from "../board/Board";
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
        Learn the <span className="text-text">idea</span> behind every move, not just the moves. Your opponent varies their replies — and when they make a classic mistake, you&apos;ll learn why it&apos;s a mistake and how to punish it.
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
                      {mine.has(op.id) && <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-semibold text-gold">You play this</span>}
                    </div>
                    <div className="mt-0.5 line-clamp-2 text-xs text-muted">{op.tagline}</div>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="w-24">
                        <Meter value={d} max={total} height={4} color={d >= total ? "var(--win)" : "var(--gold)"} />
                      </div>
                      <span className="text-[11px] text-faint tnum">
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
    }, path.length === 0 ? 400 : 900);
    return () => clearTimeout(t);
  }, [path, round]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (finished) onFinish(sans.join(" "));
  }, [finished]); // eslint-disable-line react-hooks/exhaustive-deps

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
  const arrows = showMove && expectedMove ? [{ from: expectedMove.from, to: expectedMove.to, color: "rgb(232 180 79 / 0.85)" }] : [];

  return (
    <div className="mt-6">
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

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,520px)_1fr] lg:gap-10">
        <div>
          <div className="-mx-4 sm:mx-0">
            <Board id="opening" fen={fen} orientation={op.side} lastMove={last} rounded={false} arrows={arrows} onMove={userTurn && !finished ? tryMove : undefined} onSquareClick={onSquare} selected={sel} hints={targets} />
          </div>
          <div className="no-scrollbar mt-3 flex min-h-8 gap-1 overflow-x-auto font-mono text-sm">
            {path.map((n, i) => (
              <span key={i} className={`shrink-0 rounded-md px-1.5 py-1 ${n.mistake ? "text-loss" : i === path.length - 1 ? "bg-gold/15 text-gold" : "text-muted"}`}>
                {i % 2 === 0 && <span className="mr-0.5 text-faint">{moveNo(i)}</span>}
                {n.san}
                {n.mistake ? "?" : ""}
              </span>
            ))}
          </div>
        </div>

        <div className="min-w-0">
          <div className="space-y-4">
            {events.map((e, i) => (
              <div key={`${path.length}-${i}`} className="fade">
                {e.who === "them" ? (
                  <div className={e.node.mistake ? "rounded-xl bg-loss/10 p-4" : ""}>
                    <div className={`eyebrow mb-1 ${e.node.mistake ? "text-loss" : ""}`}>{e.node.mistake ? `Mistake: they played ${e.node.san}?` : `They played ${e.node.san}`}</div>
                    <p className="text-[15px] leading-relaxed">{e.node.why}</p>
                  </div>
                ) : (
                  <div>
                    <div className="eyebrow mb-1 flex items-center gap-1.5 text-win">
                      <Check className="h-3.5 w-3.5" /> {e.node.san}
                    </div>
                    <p className="text-[15px] leading-relaxed text-muted">{e.node.why}</p>
                  </div>
                )}
              </div>
            ))}
          </div>

          {!finished && userTurn && expected && (
            <div className="mt-5 border-t border-line pt-5">
              <div className="font-display text-2xl tracking-tight">Your move</div>
              {(mode === "learn" || showHint) && (
                <p className="fade mt-2 flex gap-2 text-[15px]">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                  {expected.idea}
                </p>
              )}
              {wrong && (
                <p className="fade mt-3 text-sm text-loss">
                  {wrong} isn&apos;t the move in this line{mode === "learn" ? " — re-read the idea above." : "."}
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
          {!finished && !userTurn && <p className="mt-5 text-sm text-faint">Opponent is thinking…</p>}

          {finished && (
            <div className="fade mt-6 border-t border-line pt-6">
              <div className="font-display text-3xl tracking-tight">
                Line learned<span className="text-gold">.</span>
              </div>
              <p className="mt-2 font-mono text-sm text-muted">
                {path.map((n, i) => `${i % 2 === 0 ? moveNo(i) : ""}${n.san}`).join(" ")}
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
          {!finished && path.length === 0 && (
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
