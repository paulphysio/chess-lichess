"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Chess } from "chess.js";
import type { Me, Puzzle } from "@/lib/storage";
import { gradePuzzle, usePuzzles } from "@/lib/storage";
import { LESSON, diagnose, explainBest, hints as makeHints, opponentError } from "@/lib/teach";
import { getEngine } from "@/lib/engine";
import { pvToSan } from "@/lib/review";
import { Board } from "../board/Board";
import { Button, Meter, Segmented, Stat } from "../ui";
import { ArrowRight, Book, Check, ChevronLeft, ChevronRight, Lightbulb, RotateCcw, X, Zap } from "../icons";
import { OpeningTrainer } from "./OpeningTrainer";
import { LessonTrainer } from "./LessonTrainer";

const TABS = ["mistakes", "openings", "middlegame", "endgame"] as const;
type Tab = (typeof TABS)[number];

type Status = "try" | "checking" | "right" | "wrong" | "shown";

export function Trainer({ me }: { me: Me }) {
  const [tab, setTabState] = useState<Tab>(() => {
    const t = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("tab") : null;
    return TABS.includes(t as Tab) ? (t as Tab) : "mistakes";
  });
  const setTab = (t: Tab) => {
    setTabState(t);
    window.history.replaceState(null, "", t === "mistakes" ? "/train" : `/train?tab=${t}`);
  };
  const title: Record<Tab, [string, string]> = {
    mistakes: ["Your mistakes, ", "fixed"],
    openings: ["Openings you ", "understand"],
    middlegame: ["Middlegames with a ", "plan"],
    endgame: ["Endgames you can ", "win"],
  };
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6">
      <header className="pt-8 sm:pt-12">
        <div className="kicker">Train</div>
        <h1 className="mt-2 font-display text-[length:calc(40px*var(--ts))] leading-[1.02] tracking-tight sm:text-6xl">
          {title[tab][0]}
          <span className="gold-text italic">{title[tab][1]}</span>.
        </h1>
        <div className="mt-5">
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: "mistakes", label: "Mistakes" },
              { value: "openings", label: "Openings" },
              { value: "middlegame", label: "Middlegame" },
              { value: "endgame", label: "Endgame" },
            ]}
          />
        </div>
      </header>
      {tab === "mistakes" ? (
        <Mistakes me={me} />
      ) : tab === "openings" ? (
        <OpeningTrainer me={me} />
      ) : (
        <LessonTrainer key={tab} kind={tab} />
      )}
    </div>
  );
}

function Mistakes({ me }: { me: Me }) {
  const owner = `${me.platform}:${me.username.toLowerCase()}`;
  const all = usePuzzles(owner);
  const [mode, setMode] = useState<"due" | "all">("due");
  const [session] = useState(() => Date.now());
  const queue = useMemo(() => {
    const list = mode === "due" ? all.filter((p) => p.due <= session) : [...all];
    return list.sort((a, b) => a.box - b.box || b.swing - a.swing).map((p) => p.id);
  }, [mode, session]); // eslint-disable-line react-hooks/exhaustive-deps
  const [pos, setPos] = useState(0);
  const [streak, setStreak] = useState(0);
  const [solvedNow, setSolvedNow] = useState(0);
  const due = all.filter((p) => p.due <= Date.now()).length;
  const mastered = all.filter((p) => p.box >= 4).length;
  const puzzle = all.find((p) => p.id === queue[pos]);

  if (all.length === 0)
    return (
      <div className="mt-8 border-t border-line pt-8">
        <p className="max-w-xl text-muted">Every position here comes from your own games. You&apos;ll see what went wrong, get clues about what to look for, and learn why the right move works.</p>
        <div className="mt-8 flex items-start gap-4">
          <Zap className="mt-1 h-6 w-6 shrink-0 text-gold" />
          <div>
            <div className="text-lg font-semibold">No positions yet</div>
            <p className="mt-1 max-w-md text-sm text-muted">Review a game or run a deep scan from Coach. Each mistake you made becomes a lesson here automatically.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Button href="/coach">Run deep scan</Button>
              <Button href="/games" variant="ghost">
                Review a game
              </Button>
            </div>
          </div>
        </div>
      </div>
    );

  return (
    <>
      <div className="mt-6 grid grid-cols-3 gap-4 border-y border-line py-4">
        <Stat label="Due now" value={due} accent={due ? "var(--gold)" : undefined} />
        <Stat label="Collected" value={all.length} />
        <Stat label="Mastered" value={mastered} accent="var(--win)" />
      </div>
      <div className="mt-4 flex items-center gap-3">
        <Segmented
          size="sm"
          value={mode}
          onChange={(m) => {
            setMode(m);
            setPos(0);
          }}
          options={[
            { value: "due", label: "Due", count: due },
            { value: "all", label: "Practise all", count: all.length },
          ]}
        />
        {streak > 1 && <span className="ml-auto text-sm font-semibold text-gold">🔥 {streak} in a row</span>}
      </div>

      {puzzle ? (
        <PuzzleView
          key={puzzle.id + pos}
          p={puzzle}
          me={me}
          index={pos}
          total={queue.length}
          onGraded={(ok) => {
            gradePuzzle(owner, puzzle.id, ok);
            setStreak((s) => (ok ? s + 1 : 0));
            if (ok) setSolvedNow((n) => n + 1);
          }}
          onNext={() => setPos((x) => x + 1)}
        />
      ) : (
        <div className="py-16 text-center">
          <div className="font-display text-4xl">{pos > 0 ? "Session done." : "All caught up"}</div>
          <p className="mt-2 text-muted">
            {pos > 0 ? `${solvedNow}/${pos} solved. ` : ""}
            {mode === "due" ? "Nothing else is due today." : ""}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            {mode === "due" && (
              <Button
                onClick={() => {
                  setMode("all");
                  setPos(0);
                }}
              >
                Practise all
              </Button>
            )}
            <Button href="/train?tab=openings" variant="ghost">
              <Book className="h-4 w-4" /> Train openings
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

const HINT_COLOR = "#e8b44f";

function PuzzleView({ p, me, index, total, onGraded, onNext }: { p: Puzzle; me: Me; index: number; total: number; onGraded: (ok: boolean) => void; onNext: () => void }) {
  const start = useMemo(() => new Chess(p.fen), [p.fen]);
  const turn = start.turn() === "w" ? "white" : "black";
  const best = p.solution[0];
  const clues = useMemo(() => makeHints(p.fen, best, p.solutionSan), [p.fen, best, p.solutionSan]);
  const story = useMemo(
    () => ({
      opp: opponentError(p.prevFen, p.prevSan, best, p.solutionSan),
      diag: diagnose(p.fen, p.played, p.refute),
      why: explainBest(p.fen, best, p.solutionSan),
    }),
    [p, best],
  );
  const [fen, setFen] = useState(p.fen);
  const [status, setStatus] = useState<Status>("try");
  const [clueLevel, setClueLevel] = useState(1); // the first clue (the idea) is always shown
  const [tries, setTries] = useState(0);
  const [tried, setTried] = useState<{ san: string; why?: string } | null>(null);
  const [last, setLast] = useState<{ from: string; to: string } | undefined>(p.prevUci ? { from: p.prevUci.slice(0, 2), to: p.prevUci.slice(2, 4) } : undefined);
  const [sel, setSel] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const [alt, setAlt] = useState(false);
  const [graded, setGraded] = useState(false);

  const grade = (ok: boolean) => {
    if (graded) return;
    setGraded(true);
    onGraded(ok);
  };

  const legalTargets = useMemo(() => {
    if (status !== "try" || !sel) return [];
    try {
      return new Chess(p.fen).moves({ square: sel as never, verbose: true }).map((m) => m.to as string);
    } catch {
      return [];
    }
  }, [sel, status, p.fen]);

  const lineFens = useMemo(() => {
    const c = new Chess(p.fen);
    const out: { fen: string; from: string; to: string; san: string }[] = [];
    for (const s of p.solutionSan) {
      try {
        const m = c.move(s);
        out.push({ fen: c.fen(), from: m.from, to: m.to, san: m.san });
      } catch {
        break;
      }
    }
    return out;
  }, [p.fen, p.solutionSan]);

  const goStep = (i: number) => {
    const k = Math.max(0, Math.min(lineFens.length, i));
    setStep(k);
    if (k === 0) {
      setFen(p.fen);
      setLast(undefined);
    } else {
      setFen(lineFens[k - 1].fen);
      setLast({ from: lineFens[k - 1].from, to: lineFens[k - 1].to });
    }
  };

  const attempt = (from: string, to: string) => {
    if (status !== "try") return false;
    const c = new Chess(p.fen);
    let mv;
    try {
      mv = c.move({ from, to, promotion: "q" });
    } catch {
      return false;
    }
    setSel(null);
    setFen(c.fen());
    setLast({ from, to });
    if (mv.lan.slice(0, 4) === best.slice(0, 4) || c.isCheckmate()) {
      setTried({ san: mv.san });
      setStatus("right");
      setStep(1);
      grade(tries === 0 && clueLevel <= 2);
      return true;
    }
    // Ask the engine: is it an equally good alternative? If not, how is it punished?
    setStatus("checking");
    const solver = start.turn();
    const eng = getEngine();
    const pov = (l: { cp?: number; mate?: number } | undefined) => {
      const white = l?.mate != null ? (l.mate > 0 ? 10000 : -10000) : (l?.cp ?? 0);
      return solver === "w" ? white : -white;
    };
    eng
      .analyse(p.fen, { depth: 12, movetime: 700 })
      .then(async (b) => {
        const a = await eng.analyse(c.fen(), { depth: 12, movetime: 700 });
        const bestScore = pov(b.lines[0]);
        const gotScore = pov(a.lines[0]);
        if (gotScore >= bestScore - 40 || (bestScore > 600 && gotScore > 500)) {
          setAlt(true);
          setTried({ san: mv.san });
          setStatus("right");
          grade(tries === 0 && clueLevel <= 2);
          return;
        }
        const refute = pvToSan(c.fen(), a.lines[0]?.pv ?? [], 4);
        setTried({ san: mv.san, why: diagnose(p.fen, mv.san, refute) });
        setTries((t) => t + 1);
        setStatus("wrong");
      })
      .catch(() => {
        setTried({ san: mv.san });
        setTries((t) => t + 1);
        setStatus("wrong");
      });
    return true;
  };

  const onSquare = (sq: string) => {
    if (status !== "try") return;
    if (sel && legalTargets.includes(sq)) return void attempt(sel, sq);
    const piece = new Chess(p.fen).get(sq as never);
    setSel(piece && piece.color === start.turn() ? sq : null);
  };

  const reset = () => {
    setFen(p.fen);
    setLast(undefined);
    setStatus("try");
    setTried(null);
    setClueLevel((l) => Math.min(clues.length, Math.max(l, 2)));
  };
  const reveal = () => {
    grade(false);
    setStatus("shown");
    goStep(1);
  };

  const done = status === "right" || status === "shown";
  const marks: Record<string, string> = {};
  if (status === "try" || status === "wrong") {
    if (clueLevel >= 2 && clues[1]?.square) marks[clues[1].square] = HINT_COLOR;
    if (clueLevel >= 3 && clues[2]?.square) marks[clues[2].square] = "#60a5fa";
  }
  const arrows = done && step === 1 && !alt ? [{ from: best.slice(0, 2), to: best.slice(2, 4), color: "rgb(52 211 153 / 0.85)" }] : [];
  const ply = Number(p.id.split(":").pop());

  return (
    <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,540px)_1fr] lg:gap-10">
      <div>
        <div className="mb-3 flex items-center gap-3 text-xs text-muted">
          <span className="tnum">
            {index + 1} / {total}
          </span>
          <div className="flex-1">
            <Meter value={index} max={Math.max(1, total)} height={4} />
          </div>
          <span className="rounded-full bg-surface px-2.5 py-1">{p.theme}</span>
        </div>
        <div className="-mx-4 sm:mx-0">
          <Board
            id="trainer"
            fen={fen}
            orientation={turn}
            lastMove={last}
            rounded={false}
            arrows={arrows}
            marks={marks}
            onMove={status === "try" ? attempt : undefined}
            onSquareClick={onSquare}
            selected={sel}
            hints={legalTargets}
          />
        </div>
        {done && lineFens.length > 1 && (
          <div className="mt-3 flex items-center gap-2">
            <button onClick={() => goStep(step - 1)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface" aria-label="Back">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="no-scrollbar flex min-w-0 flex-1 gap-1 overflow-x-auto font-mono text-sm">
              {lineFens.map((m, i) => (
                <button key={i} onClick={() => goStep(i + 1)} className={`shrink-0 rounded-md px-2 py-1 ${step === i + 1 ? "bg-gold/20 text-gold" : "text-muted"}`}>
                  {m.san}
                </button>
              ))}
            </div>
            <button onClick={() => goStep(step + 1)} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface" aria-label="Forward">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-col">
        <div className="flex items-center gap-3">
          <span className={`h-4 w-4 shrink-0 rounded-full ring-2 ring-line-strong ${turn === "white" ? "bg-[#eceae4]" : "bg-[#24272c]"}`} />
          <span className="font-display text-3xl tracking-tight">
            {status === "right" ? (alt ? "That works too!" : "Correct!") : status === "wrong" ? "Not quite" : status === "shown" ? "Here's the idea" : status === "checking" ? "Checking your move…" : `${turn === "white" ? "White" : "Black"} to play`}
          </span>
        </div>

        <div className="mt-5 space-y-3 text-[length:calc(15px*var(--ts))] leading-relaxed">
          {story.opp && (
            <p className="text-muted">
              <span className="font-semibold text-text">Their mistake. </span>
              {story.opp}
            </p>
          )}
          <p className="text-muted">
            <span className="font-semibold text-loss">What went wrong. </span>
            {story.diag}
          </p>
        </div>

        {!done && (
          <div className="mt-5 border-t border-line pt-5">
            <div className="eyebrow mb-3 flex items-center gap-2">
              <Lightbulb className="h-3.5 w-3.5 text-gold" /> What to look for
            </div>
            <ol className="space-y-2.5">
              {clues.slice(0, clueLevel).map((c, i) => (
                <li key={i} className="fade flex gap-3 text-[length:calc(15px*var(--ts))]">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-gold/15 text-[length:calc(11px*var(--ts))] font-bold text-gold">{i + 1}</span>
                  <span>{c.text}</span>
                </li>
              ))}
            </ol>
            {status === "wrong" && tried && (
              <div className="fade mt-4 rounded-xl bg-loss/10 p-4 text-sm">
                <div className="font-semibold text-loss">{tried.san} doesn&apos;t work</div>
                {tried.why && <p className="mt-1 text-muted">{tried.why}</p>}
              </div>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              {status === "wrong" && (
                <Button onClick={reset}>
                  <RotateCcw className="h-4 w-4" /> Try again
                </Button>
              )}
              {clueLevel < clues.length && (status === "try" || status === "wrong") && (
                <Button variant="ghost" onClick={() => setClueLevel((l) => l + 1)}>
                  <Lightbulb className="h-4 w-4" /> Another clue
                </Button>
              )}
              {(status === "try" || status === "wrong") && (
                <Button variant="quiet" onClick={reveal}>
                  Show me
                </Button>
              )}
            </div>
          </div>
        )}

        {done && (
          <div className="fade mt-5 border-t border-line pt-5">
            <div className="eyebrow mb-2 text-win">Why it works</div>
            <p className="text-[length:calc(15px*var(--ts))] leading-relaxed">{alt ? `${tried?.san} is just as strong as the engine's choice, ${p.solutionSan[0]}. ${story.why}` : story.why}</p>
            {lineFens.length > 1 && <p className="mt-2 text-sm text-muted">Step through the line under the board to see how it plays out.</p>}
            <div className="mt-5 rounded-xl bg-gold/10 p-4">
              <div className="eyebrow text-gold">Remember</div>
              <p className="mt-1 text-sm">{LESSON[p.theme] ?? LESSON["Missed tactic"]}</p>
            </div>
            <div className="mt-5">
              <Button onClick={onNext} size="lg">
                Next position <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        <div className="mt-8 flex items-center gap-4 border-t border-line pt-4 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            {p.solved > 0 ? <Check className="h-3.5 w-3.5 text-win" /> : <X className="h-3.5 w-3.5 text-faint" />}
            Solved {p.solved}/{p.attempts}
          </span>
          <span>Level {p.box}/5</span>
          <Link href={`/${me.platform}/${encodeURIComponent(me.username)}/game/${encodeURIComponent(p.gameId)}?ply=${ply + 1}`} className="ml-auto underline underline-offset-2">
            Open game
          </Link>
        </div>
      </div>
    </div>
  );
}
