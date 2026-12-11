"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Chess } from "chess.js";
import type { Me, Puzzle } from "@/lib/storage";
import { gradePuzzle, usePuzzles } from "@/lib/storage";
import { Board } from "../board/Board";
import { Button, Meter, Segmented, Stat } from "../ui";
import { ArrowRight, Check, Lightbulb, RotateCcw, X, Zap } from "../icons";

type Status = "try" | "right" | "wrong" | "shown";

export function Trainer({ me }: { me: Me }) {
  const owner = `${me.platform}:${me.username.toLowerCase()}`;
  const all = usePuzzles(owner);
  const [mode, setMode] = useState<"due" | "all">("due");
  // freeze the queue for the session so grading doesn't reshuffle it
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

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6">
      <header className="pt-8 sm:pt-12">
        <div className="kicker">Train</div>
        <h1 className="mt-2 font-display text-[40px] leading-[1.02] tracking-tight sm:text-6xl">
          Your mistakes, <span className="gold-text italic">fixed</span>.
        </h1>
        <p className={`mt-3 max-w-xl text-muted ${all.length ? "hidden sm:block" : ""}`}>Every position here comes from your own games. Find the move you missed. Get it right and it comes back later; miss it and you&apos;ll see it again tomorrow.</p>
      </header>

      {all.length === 0 ? (
        <div className="mt-10 border-t border-line pt-10">
          <div className="flex items-start gap-4">
            <Zap className="mt-1 h-6 w-6 shrink-0 text-gold" />
            <div>
              <div className="text-lg font-semibold">No puzzles yet</div>
              <p className="mt-1 max-w-md text-sm text-muted">Review a game or run a deep scan from Coach. Each mistake you made becomes a puzzle here automatically.</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <Button href="/coach">Run deep scan</Button>
                <Button href="/games" variant="ghost">
                  Review a game
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-3 gap-4 border-y border-line py-5">
            <Stat label="Due now" value={due} accent={due ? "var(--gold)" : undefined} />
            <Stat label="Collected" value={all.length} />
            <Stat label="Mastered" value={mastered} accent="var(--win)" />
          </div>
          <div className="mt-5 flex items-center gap-3">
            <Segmented
              size="sm"
              value={mode}
              onChange={(m) => {
                setMode(m);
                setPos(0);
              }}
              options={[
                { value: "due", label: "Due", count: due },
                { value: "all", label: "Practice all", count: all.length },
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
              <div className="font-display text-4xl">
                {pos > 0 ? (
                  <>
                    Session done<span className="text-gold">.</span>
                  </>
                ) : (
                  "All caught up"
                )}
              </div>
              <p className="mt-2 text-muted">
                {pos > 0 ? `${solvedNow}/${pos} solved. ` : ""}
                {mode === "due" ? "Nothing else is due. Practise everything, or play and review more games." : ""}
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
                <Button href="/games" variant="ghost">
                  Review games
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function PuzzleView({ p, me, index, total, onGraded, onNext }: { p: Puzzle; me: Me; index: number; total: number; onGraded: (ok: boolean) => void; onNext: () => void }) {
  const chess = useMemo(() => new Chess(p.fen), [p.fen]);
  const turn = chess.turn() === "w" ? "white" : "black";
  const [fen, setFen] = useState(p.fen);
  const [status, setStatus] = useState<Status>("try");
  const [tries, setTries] = useState(0);
  const [tried, setTried] = useState<string | null>(null);
  const [last, setLast] = useState<{ from: string; to: string } | undefined>();
  const [sel, setSel] = useState<string | null>(null);
  const [hint, setHint] = useState(false);
  const best = p.solution[0];

  const hints = useMemo(() => {
    if (status !== "try" || !sel) return [];
    try {
      return new Chess(p.fen).moves({ square: sel as never, verbose: true }).map((m) => m.to);
    } catch {
      return [];
    }
  }, [sel, status, p.fen]);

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
    setTried(mv.san);
    const ok = mv.lan.slice(0, 4) === best.slice(0, 4) || c.isCheckmate();
    if (ok) {
      setStatus("right");
      onGraded(tries === 0 && !hint);
    } else {
      setTries((t) => t + 1);
      setStatus("wrong");
    }
    return true;
  };

  const onSquare = (sq: string) => {
    if (status !== "try") return;
    if (sel && (hints as string[]).includes(sq)) return void attempt(sel, sq);
    const piece = new Chess(p.fen).get(sq as never);
    setSel(piece && piece.color === chess.turn() ? sq : null);
  };

  const reset = () => {
    setFen(p.fen);
    setLast(undefined);
    setStatus("try");
    setTried(null);
  };
  const reveal = () => {
    setFen(p.fen);
    setLast(undefined);
    setStatus("shown");
    onGraded(false);
  };

  const showArrow = status === "shown" || status === "right" || hint;
  const parts = p.id.split(":");
  const ply = Number(parts[parts.length - 1]);

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,560px)_1fr] lg:gap-10">
      <div className="-mx-4 sm:mx-0">
        <Board
          id="trainer"
          fen={fen}
          orientation={turn}
          lastMove={last}
          rounded={false}
          arrows={showArrow ? [{ from: best.slice(0, 2), to: best.slice(2, 4), color: status === "right" ? "rgb(52 211 153 / 0.85)" : "rgb(232 180 79 / 0.85)" }] : []}
          onMove={status === "try" ? attempt : undefined}
          onSquareClick={onSquare}
          selected={sel}
          hints={hints}
        />
      </div>

      <div className="flex flex-col">
        <div className="flex items-center gap-3 text-xs text-muted">
          <span className="tnum">
            {index + 1} / {total}
          </span>
          <div className="flex-1">
            <Meter value={index} max={Math.max(1, total)} height={4} />
          </div>
          <span className="rounded-full bg-surface px-2.5 py-1">{p.theme}</span>
        </div>

        <div className="mt-6 flex items-center gap-3">
          <span className={`h-4 w-4 rounded-full ring-2 ring-line-strong ${turn === "white" ? "bg-[#eceae4]" : "bg-[#24272c]"}`} />
          <span className="font-display text-3xl tracking-tight">
            {status === "right" ? "Correct!" : status === "wrong" ? "Not quite" : status === "shown" ? "The answer" : `${turn === "white" ? "White" : "Black"} to play`}
          </span>
        </div>

        <div className="mt-3 min-h-[96px] text-[15px] leading-relaxed">
          {status === "try" && (
            <p className="text-muted">
              In the game you played <span className="font-mono font-semibold text-loss">{p.played}</span> here
              {p.swing >= 25 ? ", a serious mistake" : ""}. Find the better move.
            </p>
          )}
          {status === "wrong" && (
            <p className="text-muted">
              <span className="font-mono font-semibold text-loss">{tried}</span> isn&apos;t the best. Look for checks, captures and threats first.
            </p>
          )}
          {(status === "right" || status === "shown") && (
            <div className="fade">
              <p>
                {status === "right" ? (
                  <>
                    <span className="font-mono font-semibold text-win">{tried}</span> is the move.
                  </>
                ) : (
                  <>
                    The best move was <span className="font-mono font-semibold text-win">{p.solutionSan[0]}</span>.
                  </>
                )}
              </p>
              {p.solutionSan.length > 1 && (
                <p className="mt-2 text-sm text-muted">
                  Main line: <span className="font-mono text-text">{p.solutionSan.join(" ")}</span>
                </p>
              )}
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          {status === "try" && (
            <>
              {!hint && (
                <Button variant="ghost" onClick={() => setHint(true)}>
                  <Lightbulb className="h-4 w-4" /> Hint
                </Button>
              )}
              <Button variant="quiet" onClick={reveal}>
                Show answer
              </Button>
            </>
          )}
          {status === "wrong" && (
            <>
              <Button onClick={reset}>
                <RotateCcw className="h-4 w-4" /> Try again
              </Button>
              <Button variant="quiet" onClick={reveal}>
                Show answer
              </Button>
            </>
          )}
          {(status === "right" || status === "shown") && (
            <Button onClick={onNext} size="lg">
              Next <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>

        <div className="mt-auto flex items-center gap-4 border-t border-line pt-4 text-xs text-muted lg:mt-10">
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
