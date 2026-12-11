"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Chess } from "chess.js";
import type { Game, Platform } from "@/lib/types";
import { findCachedGame } from "@/lib/usePlayer";
import { engineBudget, getEngine } from "@/lib/engine";
import { CLS_META, reviewGame, type GameReview, type Phase } from "@/lib/review";
import { buildPlies } from "@/lib/replay";
import { cachedReview, puzzlesFromReview, reviewKey } from "@/lib/coach";
import { addPuzzles, getReview, saveReview, useMe, isMe as isMeFn } from "@/lib/storage";
import { fmtDate, fmtTimeControl, signed } from "@/lib/format";
import { Board } from "../board/Board";
import { Phases, phaseRanges } from "./Phases";
import { ClassTable, ClsIcon, EvalBar, EvalGraph, explain, fmtEval } from "./parts";
import { Button, Segmented, TitleBadge } from "../ui";
import { ArrowLeft, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, External, Flip, Lightbulb, Pause, Play, RotateCcw } from "../icons";

type Tab = "review" | "phases" | "moves";

export function ReviewView({ platform, username, id }: { platform: Platform; username: string; id: string }) {
  const [game, setGame] = useState<Game | null>(() => findCachedGame(platform, id) ?? null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (game) return;
    fetch(`/api/game/${platform}/${encodeURIComponent(username)}/${encodeURIComponent(id)}`)
      .then(async (r) => {
        const b = await r.json();
        if (!r.ok) setError(b.error ?? "Couldn't load this game");
        else setGame(b);
      })
      .catch(() => setError("Network error"));
  }, [game, platform, username, id]);

  if (error)
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="font-display text-4xl">Game unavailable</h1>
        <p className="mt-3 text-muted">{error}</p>
        <Button href={`/${platform}/${encodeURIComponent(username)}?tab=games`} className="mt-8">
          Back to games
        </Button>
      </div>
    );
  if (!game)
    return (
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="shimmer aspect-square w-full max-w-[560px] rounded-lg" />
      </div>
    );
  return <Loaded game={game} platform={platform} username={username} />;
}

export interface LegendMode {
  back: string;
  title: string;
  subtitle: string;
}

/** Full review for a game that isn't from Chess.com/Lichess (e.g. a legendary game). */
export function StaticReview({ game, username, legend }: { game: Game; username: string; legend: LegendMode }) {
  return <Loaded game={game} platform={"legend" as Platform} username={username} legend={legend} />;
}

function Loaded({ game, platform, username, legend }: { game: Game; platform: Platform; username: string; legend?: LegendMode }) {
  const me = useMe();
  const viewerIsPlayer = isMeFn(me, platform, username);
  const { start, plies } = useMemo(() => buildPlies(game.moves, game.initialFen), [game]);
  const [review, setReview] = useState<GameReview | null>(() => {
    const r = getReview<GameReview>(reviewKey(platform, game.id));
    return r && r.v === 3 && r.complete ? r : null;
  });
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [idx, setIdx] = useState(() => {
    if (typeof window === "undefined") return 0;
    const n = Number(new URLSearchParams(window.location.search).get("ply"));
    return Number.isFinite(n) && n > 0 ? Math.min(n, plies.length) : 0;
  });
  const [orientation, setOrientation] = useState<"white" | "black">(game.color);
  const [playing, setPlaying] = useState(false);
  const [showBest, setShowBest] = useState(true);
  const [tab, setTab] = useState<Tab>(() => {
    if (typeof window === "undefined") return "review";
    const t = new URLSearchParams(window.location.search).get("tab");
    return t === "phases" || t === "moves" ? t : "review";
  });
  const [phase, setPhase] = useState<Phase>("opening");
  const [retry, setRetry] = useState<null | { ply: number; status: "try" | "right" | "wrong"; fen: string; tried?: string }>(null);
  const [sel, setSel] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Run Stockfish unless we already have a full review.
  useEffect(() => {
    if (cachedReview(platform, game)) return;
    const token = { cancelled: false };
    const budget = engineBudget("review");
    setProgress({ done: 0, total: plies.length });
    reviewGame(game, {
      ...budget,
      signal: token,
      onProgress: (done, total, partial) => {
        setProgress({ done, total });
        setReview({ ...partial });
      },
    })
      .then((r) => {
        saveReview(reviewKey(platform, game.id), r);
        if (!legend) {
          const owner = `${platform}:${username.toLowerCase()}`;
          addPuzzles(owner, puzzlesFromReview(r, game, platform, owner));
        }
        setReview(r);
        setProgress(null);
      })
      .catch(() => {});
    return () => {
      token.cancelled = true;
      getEngine().cancel();
    };
  }, [game, platform, username, plies.length]);

  const go = useCallback((i: number) => {
    setRetry(null);
    setSel(null);
    setIdx(Math.max(0, Math.min(plies.length, i)));
  }, [plies.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === "ArrowLeft") (setPlaying(false), go(idx - 1));
      else if (e.key === "ArrowRight") (setPlaying(false), go(idx + 1));
      else if (e.key === "Home") go(0);
      else if (e.key === "End") go(plies.length);
      else if (e.key.toLowerCase() === "f") setOrientation((o) => (o === "white" ? "black" : "white"));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [idx, go, plies.length]);

  useEffect(() => {
    if (!playing) return;
    if (idx >= plies.length) return setPlaying(false);
    const t = setTimeout(() => setIdx((i) => i + 1), 900);
    return () => clearTimeout(t);
  }, [playing, idx, plies.length]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-ply="${idx}"]`)?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [idx, tab]);

  // Swipe left/right on the board to step through moves.
  const touch = useRef<{ x: number; y: number } | null>(null);

  // Keep the phase picker in step with the board.
  const curPhase = idx > 0 ? review?.plies[idx - 1]?.phase : undefined;
  useEffect(() => {
    if (curPhase) setPhase(curPhase);
  }, [curPhase]);

  const cur = idx === 0 ? null : plies[idx - 1];
  const pr = idx > 0 ? review?.plies[idx - 1] : undefined;
  const evalNow = idx === 0 ? review?.startEv ?? 0 : pr?.ev ?? (review?.plies[review.plies.length - 1]?.ev ?? 0);
  const mateNow = pr?.mate;
  const myColor = game.color === "white" ? "w" : "b";

  // Best-move arrow: show what should have been played at this move.
  const arrows =
    showBest && pr && pr.best && !CLS_META[pr.cls].good ? [{ from: pr.best.slice(0, 2), to: pr.best.slice(2, 4), color: "rgb(74 222 128 / 0.9)" }] : [];

  const players = {
    white: game.color === "white" ? { name: username, rating: game.rating } : { name: game.opponent.username, rating: game.opponent.rating, title: game.opponent.title },
    black: game.color === "black" ? { name: username, rating: game.rating } : { name: game.opponent.username, rating: game.opponent.rating, title: game.opponent.title },
  };
  const top = orientation === "white" ? players.black : players.white;
  const bottom = orientation === "white" ? players.white : players.black;
  const topColor = orientation === "white" ? "black" : "white";
  const bottomColor = orientation;
  const clockAt = (color: "white" | "black") => {
    if (!game.clocks) return undefined;
    const parity = color === "white" ? 0 : 1;
    for (let i = idx - 1; i >= 0; i--) if (i % 2 === parity) return game.clocks[i];
    return game.base;
  };

  // Retry the critical move
  const startRetry = () => {
    if (!pr || idx === 0) return;
    setRetry({ ply: idx, status: "try", fen: idx >= 2 ? plies[idx - 2].fen : start });
    setSel(null);
  };
  const tryMove = (from: string, to: string) => {
    if (!retry || !pr?.best) return false;
    const c = new Chess(retry.fen);
    let mv;
    try {
      mv = c.move({ from, to, promotion: "q" });
    } catch {
      return false;
    }
    const ok = `${mv.from}${mv.to}` === pr.best.slice(0, 4);
    setRetry({ ...retry, status: ok ? "right" : "wrong", fen: c.fen(), tried: mv.san });
    setSel(null);
    return true;
  };
  const retryHints = useMemo(() => {
    if (!retry || retry.status !== "try" || !sel) return [];
    try {
      return new Chess(retry.fen).moves({ square: sel as never, verbose: true }).map((m) => m.to);
    } catch {
      return [];
    }
  }, [retry, sel]);
  const onSquare = (sq: string) => {
    if (!retry || retry.status !== "try") return;
    if (sel && (retryHints as string[]).includes(sq)) return void tryMove(sel, sq);
    const c = new Chess(retry.fen);
    const p = c.get(sq as never);
    setSel(p && p.color === c.turn() ? sq : null);
  };

  const boardFen = retry ? retry.fen : cur?.fen ?? start;
  const ex = pr ? explain(pr, { isMe: pr.color === myColor && viewerIsPlayer }) : null;
  const pct = progress ? Math.round((progress.done / Math.max(1, progress.total)) * 100) : 100;
  const side = (c: "w" | "b") => (c === "w" ? review?.white : review?.black);
  const meSide = side(myColor);
  const oppSide = side(myColor === "w" ? "b" : "w");

  const keyMoments =
    review?.plies
      .map((p, i) => ({ p, i: i + 1 }))
      .filter(({ p }) => ["brilliant", "great", "blunder", "mistake", "miss"].includes(p.cls))
      .slice(0, 14) ?? [];

  return (
    <div className="mx-auto max-w-6xl px-0 sm:px-6 sm:pt-6">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 sm:px-0">
        <Link href={legend?.back ?? `/${platform}/${encodeURIComponent(username)}?tab=games`} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface text-muted" aria-label="Back">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{legend?.title ?? game.opening.name}</div>
          <div className="truncate text-xs text-muted">
            {legend ? (
              legend.subtitle
            ) : (
              <>
                <span className="capitalize">{game.timeClass}</span> · {fmtTimeControl(game.timeControl)} · {fmtDate(game.endTime)}
              </>
            )}
          </div>
        </div>
        {!legend && <a href={game.url} target="_blank" rel="noreferrer" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface text-muted" aria-label="Open original">
          <External className="h-4 w-4" />
        </a>}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,560px)_1fr] lg:gap-10">
        {/* Board column */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <PlayerLine {...top} clock={clockAt(topColor)} color={topColor} />
          <div
            className="flex gap-1.5 px-1.5 sm:px-0"
            onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
            onTouchEnd={(e) => {
              if (!touch.current || retry) return;
              const dx = e.changedTouches[0].clientX - touch.current.x;
              const dy = e.changedTouches[0].clientY - touch.current.y;
              if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(idx + (dx < 0 ? 1 : -1));
              touch.current = null;
            }}
          >
            <EvalBar cp={evalNow} mate={mateNow} orientation={orientation} />
            <div className="min-w-0 flex-1">
              <Board
                fen={boardFen}
                orientation={orientation}
                lastMove={retry ? undefined : cur ? { from: cur.from, to: cur.to } : undefined}
                check={retry ? undefined : cur?.check}
                arrows={retry ? (retry.status !== "try" && pr?.best ? [{ from: pr.best.slice(0, 2), to: pr.best.slice(2, 4) }] : []) : arrows}
                badge={!retry && pr && cur ? { square: cur.to, cls: pr.cls } : undefined}
                onMove={retry?.status === "try" ? tryMove : undefined}
                onSquareClick={retry?.status === "try" ? onSquare : undefined}
                selected={sel}
                hints={retryHints}
                id={`review-${game.id}`}
              />
            </div>
          </div>
          <PlayerLine {...bottom} clock={clockAt(bottomColor)} color={bottomColor} />

          {/* Controls */}
          <div className="mt-1 flex items-center justify-between px-3 sm:px-0">
            <Ctl label="Flip board" onClick={() => setOrientation((o) => (o === "white" ? "black" : "white"))}>
              <Flip />
            </Ctl>
            <div className="flex items-center gap-1">
              <Ctl label="Start" onClick={() => (setPlaying(false), go(0))}>
                <ChevronsLeft />
              </Ctl>
              <Ctl label="Previous" onClick={() => (setPlaying(false), go(idx - 1))} big>
                <ChevronLeft />
              </Ctl>
              <button
                onClick={() => {
                  if (!playing && idx >= plies.length) go(0);
                  setPlaying((p) => !p);
                }}
                className="grid h-12 w-12 place-items-center rounded-full bg-surface-2 text-text active:scale-95"
                aria-label={playing ? "Pause" : "Play"}
              >
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
              <Ctl label="Next" onClick={() => (setPlaying(false), go(idx + 1))} big>
                <ChevronRight />
              </Ctl>
              <Ctl label="End" onClick={() => (setPlaying(false), go(plies.length))}>
                <ChevronsRight />
              </Ctl>
            </div>
            <Ctl label={showBest ? "Hide best move" : "Show best move"} onClick={() => setShowBest((s) => !s)} active={showBest}>
              <Lightbulb />
            </Ctl>
          </div>
        </div>

        {/* Analysis column */}
        <div className="min-w-0 px-4 sm:px-0">
          {progress && (
            <div className="mb-5">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-muted">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute h-full w-full animate-ping rounded-full bg-gold opacity-70" />
                    <span className="relative h-2 w-2 rounded-full bg-gold" />
                  </span>
                  Stockfish is reviewing this game
                </span>
                <span className="tnum text-muted">{pct}%</span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full bg-gold transition-[width]" style={{ width: `${pct}%` }} />
              </div>
            </div>
          )}

          {/* Coach bubble for the current move */}
          <div className="min-h-[92px] border-b border-line pb-5">
            {retry ? (
              <RetryPanel retry={retry} pr={pr!} onAgain={startRetry} onExit={() => go(idx)} />
            ) : pr && ex ? (
              <div key={idx} className="fade">
                <div className="flex items-center gap-3">
                  <ClsIcon cls={pr.cls} size={28} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold" style={{ color: CLS_META[pr.cls].color }}>
                      {ex.title}
                    </div>
                    <div className="text-xs text-muted tnum">
                      {Math.ceil(idx / 2)}
                      {pr.color === "w" ? "." : "..."} · <span className="capitalize">{pr.phase}</span> · eval {fmtEval(pr.ev, pr.mate)} {pr.clock != null && <>· {Math.round(pr.clock)}s left</>}
                    </div>
                  </div>
                </div>
                {ex.body && <p className="mt-3 text-[length:calc(15px*var(--ts))] leading-relaxed text-text/90">{ex.body}</p>}
                {!CLS_META[pr.cls].good && pr.best && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button size="sm" onClick={startRetry}>
                      <RotateCcw className="h-3.5 w-3.5" /> Find the better move
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setShowBest((s) => !s)}>
                      {showBest ? "Hide" : "Show"} best: {pr.bestSan}
                    </Button>
                  </div>
                )}
              </div>
            ) : idx === 0 ? (
              <div className="text-sm text-muted">
                {review?.complete ? "Tap a key moment below, swipe the board or use the arrows to step through the game." : "Step through the game while the analysis runs."}
              </div>
            ) : (
              <div className="text-sm text-muted">Analysing this move…</div>
            )}
          </div>

          {review && review.plies.length > 1 && (
            <div className="border-b border-line py-5">
              <EvalGraph review={review} index={idx} onSelect={go} />
            </div>
          )}

          <div className="py-5">
            <Segmented value={tab} onChange={setTab} options={[{ value: "review", label: "Summary" }, { value: "phases", label: "By phase" }, { value: "moves", label: "Moves" }]} />
          </div>

          {tab === "review" && review && (
            <div className="space-y-8 pb-6">
              <div className="grid grid-cols-2 gap-4">
                <AccuracyBlock name={username} acc={review.complete ? meSide?.acc : undefined} color={game.color} highlight pending={!review.complete} />
                <AccuracyBlock name={game.opponent.username} acc={review.complete ? oppSide?.acc : undefined} color={game.color === "white" ? "black" : "white"} pending={!review.complete} />
              </div>
              {meSide && review.complete && (
                <div>
                  <div className="eyebrow mb-3">{viewerIsPlayer ? "Your" : `${username}'s`} accuracy by phase · tap for details</div>
                  <div className="grid grid-cols-3 gap-3">
                    {(["opening", "middlegame", "endgame"] as const).map((ph) => {
                      const v = meSide.phaseAcc[ph];
                      const tone = v == null ? "var(--faint)" : v >= 85 ? "var(--win)" : v >= 70 ? "var(--gold)" : "var(--loss)";
                      return (
                        <button
                          key={ph}
                          className="text-left"
                          onClick={() => {
                            const r = phaseRanges(review)[ph];
                            setPhase(ph);
                            setTab("phases");
                            if (r) go(r.from);
                          }}
                        >
                          <div className="text-xl font-semibold tnum" style={{ color: tone }}>
                            {v == null ? "—" : v.toFixed(0)}
                          </div>
                          <div className="text-xs capitalize text-muted underline decoration-line-strong underline-offset-4">{ph}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {keyMoments.length > 0 && (
                <div>
                  <div className="eyebrow mb-2">Key moments</div>
                  <div className="divide-y divide-line">
                    {keyMoments.map(({ p, i }) => (
                      <button key={i} onClick={() => go(i)} className={`flex w-full items-center gap-3 py-2.5 text-left text-sm ${idx === i ? "text-gold" : ""}`}>
                        <ClsIcon cls={p.cls} size={22} />
                        <span className="w-12 shrink-0 font-mono text-xs text-faint">
                          {Math.ceil(i / 2)}
                          {p.color === "w" ? "." : "…"}
                        </span>
                        <span className="font-mono font-semibold">{p.san}</span>
                        <span className="truncate text-xs text-muted">{p.color === myColor ? username : game.opponent.username}</span>
                        {p.theme && <span className="ml-auto shrink-0 text-[length:calc(11px*var(--ts))] text-faint">{p.theme}</span>}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <ClassTable review={review} whiteName={players.white.name} blackName={players.black.name} />
              <div className="text-xs text-faint">
                Stockfish 19 · depth {review.depth || "…"} · {game.result === "win" ? `${username} won` : game.result === "loss" ? `${game.opponent.username} won` : "Draw"} by{" "}
                {game.termination.toLowerCase()}
                {game.ratingDiff != null && <> · {signed(game.ratingDiff)}</>}
              </div>
            </div>
          )}
          {tab === "phases" && review && (
            <Phases
              review={review}
              phase={phase}
              onPhase={setPhase}
              myColor={myColor}
              myName={username}
              oppName={game.opponent.username}
              viewerIsPlayer={viewerIsPlayer}
              idx={idx}
              go={go}
            />
          )}
          {tab !== "moves" && !review && <div className="text-sm text-muted">Starting engine…</div>}

          {tab === "moves" && (
            <div ref={listRef} className="grid grid-cols-[36px_1fr_1fr] gap-y-0.5 pb-6 font-mono text-sm">
              {Array.from({ length: Math.ceil(plies.length / 2) }, (_, r) => (
                <MoveRow key={r} n={r + 1} w={r * 2 + 1} b={r * 2 + 2} plies={plies} review={review} idx={idx} go={go} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MoveRow({ n, w, b, plies, review, idx, go }: { n: number; w: number; b: number; plies: { san: string }[]; review: GameReview | null; idx: number; go: (i: number) => void }) {
  const cell = (i: number) => {
    if (i > plies.length) return <span />;
    const r = review?.plies[i - 1];
    const bad = r && !CLS_META[r.cls].good;
    return (
      <button data-ply={i} onClick={() => go(i)} className={`flex items-center gap-1.5 rounded-md px-2 py-1.5 text-left ${idx === i ? "bg-gold/15 text-gold" : "hover:bg-surface-2"}`}>
        {r && (bad || r.cls === "brilliant" || r.cls === "great") && <ClsIcon cls={r.cls} size={14} />}
        {plies[i - 1].san}
      </button>
    );
  };
  return (
    <>
      <span className="py-1.5 text-right text-faint">{n}.</span>
      {cell(w)}
      {cell(b)}
    </>
  );
}

function AccuracyBlock({ name, acc, color, highlight, pending }: { name: string; acc?: number; color: string; highlight?: boolean; pending?: boolean }) {
  return (
    <div>
      <div className="flex items-center gap-2 text-xs text-muted">
        <span className={`h-3 w-3 rounded-sm ring-1 ring-line-strong ${color === "white" ? "bg-[#eceae4]" : "bg-[#24272c]"}`} />
        <span className="truncate">{name}</span>
      </div>
      <div className={`mt-1 text-4xl font-semibold tracking-tight tnum ${highlight ? "text-gold" : ""}`}>{acc != null ? acc.toFixed(1) : pending ? <span className="animate-pulse text-faint">··</span> : "—"}</div>
      <div className="text-[length:calc(11px*var(--ts))] text-faint">{pending ? "calculating…" : "accuracy"}</div>
    </div>
  );
}

function PlayerLine({ name, rating, title, clock, color }: { name: string; rating?: number; title?: string; clock?: number; color: string }) {
  const fmt = (s: number) => {
    if (s >= 3600) return `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return s < 20 ? `${m}:${sec.toFixed(1).padStart(4, "0")}` : `${m}:${String(Math.floor(sec)).padStart(2, "0")}`;
  };
  return (
    <div className="flex h-10 items-center gap-2 px-4 sm:px-0">
      <span className={`h-4 w-4 rounded-[4px] ring-1 ring-line-strong ${color === "white" ? "bg-[#eceae4]" : "bg-[#24272c]"}`} />
      <TitleBadge title={title} />
      <span className="truncate text-sm font-medium">{name}</span>
      {rating && <span className="text-xs text-muted tnum">{rating}</span>}
      {clock != null && (
        <span className={`ml-auto rounded-md px-2 py-0.5 font-mono text-xs tnum ${clock < 20 ? "bg-loss/15 text-loss" : "bg-surface text-muted"}`}>{fmt(clock)}</span>
      )}
    </div>
  );
}

function Ctl({ children, onClick, label, big, active }: { children: React.ReactNode; onClick: () => void; label: string; big?: boolean; active?: boolean }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`grid place-items-center rounded-full transition active:scale-90 ${big ? "h-12 w-12 [&>svg]:h-6 [&>svg]:w-6" : "h-10 w-10 [&>svg]:h-5 [&>svg]:w-5"} ${
        active ? "text-gold" : "text-muted hover:text-text"
      }`}
    >
      {children}
    </button>
  );
}

function RetryPanel({
  retry,
  pr,
  onAgain,
  onExit,
}: {
  retry: { status: "try" | "right" | "wrong"; tried?: string };
  pr: { bestSan?: string; line?: string[] };
  onAgain: () => void;
  onExit: () => void;
}) {
  if (retry.status === "try")
    return (
      <div className="fade">
        <div className="font-semibold text-gold">Your turn, find the better move</div>
        <p className="mt-1.5 text-sm text-muted">Drag a piece, or tap a piece and then its destination.</p>
        <button onClick={onExit} className="mt-3 text-xs text-muted underline">
          Cancel
        </button>
      </div>
    );
  return (
    <div className="fade">
      <div className={`font-semibold ${retry.status === "right" ? "text-win" : "text-loss"}`}>
        {retry.status === "right" ? `Correct, ${retry.tried} is best!` : `${retry.tried} isn't it.`}
      </div>
      <p className="mt-1.5 text-sm text-muted">
        {retry.status === "right" ? `Line: ${pr.line?.slice(0, 5).join(" ")}` : "The arrow shows the engine move."}
      </p>
      <div className="mt-3 flex gap-2">
        {retry.status === "wrong" && (
          <Button size="sm" onClick={onAgain}>
            Try again
          </Button>
        )}
        <Button size="sm" variant="ghost" onClick={onExit}>
          Back to game
        </Button>
      </div>
    </div>
  );
}
