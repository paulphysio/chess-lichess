"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Game } from "@/lib/types";
import { buildPlies } from "@/lib/replay";
import { fmtDate, fmtTimeControl, signed } from "@/lib/format";
import { Board } from "./Board";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, External, Flip, Pause, Play, X } from "../icons";
import { TitleBadge } from "../ui";

export function GameViewer({ game, player, onClose }: { game: Game; player: string; onClose: () => void }) {
  const { start, startMaterial, plies, error } = useMemo(() => buildPlies(game.moves, game.initialFen), [game]);
  const [idx, setIdx] = useState(plies.length); // start at final position
  const [orientation, setOrientation] = useState<"white" | "black">(game.color);
  const [playing, setPlaying] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const go = useCallback((i: number) => setIdx(Math.max(0, Math.min(plies.length, i))), [plies.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") (setPlaying(false), go(idx - 1));
      else if (e.key === "ArrowRight") (setPlaying(false), go(idx + 1));
      else if (e.key === "ArrowUp" || e.key === "Home") (e.preventDefault(), setPlaying(false), go(0));
      else if (e.key === "ArrowDown" || e.key === "End") (e.preventDefault(), setPlaying(false), go(plies.length));
      else if (e.key === " ") (e.preventDefault(), togglePlay());
      else if (e.key.toLowerCase() === "f") setOrientation((o) => (o === "white" ? "black" : "white"));
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  });

  useEffect(() => {
    if (!playing) return;
    if (idx >= plies.length) {
      setPlaying(false);
      return;
    }
    const t = setTimeout(() => setIdx((i) => i + 1), 700);
    return () => clearTimeout(t);
  }, [playing, idx, plies.length]);

  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-ply="${idx}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [idx]);

  function togglePlay() {
    if (!playing && idx >= plies.length) setIdx(0);
    setPlaying((p) => !p);
  }

  const cur = idx === 0 ? null : plies[idx - 1];
  const fen = cur?.fen ?? start;
  const mat = cur?.material ?? startMaterial;

  const me = { name: player, rating: game.rating, color: game.color, title: undefined as string | undefined };
  const opp = { name: game.opponent.username, rating: game.opponent.rating, color: game.color === "white" ? "black" : "white", title: game.opponent.title };
  const top = orientation === game.color ? opp : me;
  const bottom = orientation === game.color ? me : opp;
  const matFor = (c: string) => (c === "white" ? mat : -mat);

  const resultText = game.result === "win" ? `${player} won` : game.result === "loss" ? `${game.opponent.username} won` : "Draw";
  const score = game.result === "draw" ? "½–½" : (game.result === "win") === (game.color === "white") ? "1–0" : "0–1";

  const pairs: { n: number; w?: number; b?: number }[] = [];
  const blackFirst = start.split(" ")[1] === "b";
  const startNum = Number(start.split(" ")[5] ?? 1);
  plies.forEach((_, i) => {
    const k = i + (blackFirst ? 1 : 0);
    const row = Math.floor(k / 2);
    if (!pairs[row]) pairs[row] = { n: startNum + row };
    if (k % 2 === 0) pairs[row].w = i + 1;
    else pairs[row].b = i + 1;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-6" role="dialog" aria-modal aria-label="Game replay">
      <div className="absolute inset-0 bg-black/75 backdrop-blur-md" onClick={onClose} style={{ animation: "fade .2s both" }} />
      <div
        className="relative flex max-h-full w-full max-w-5xl flex-col overflow-hidden border border-line-strong bg-surface shadow-2xl sm:rounded-3xl lg:flex-row"
        style={{ animation: "pop .25s cubic-bezier(.2,.9,.3,1.2) both" }}
      >
        <style>{`@keyframes fade{from{opacity:0}}@keyframes pop{from{opacity:0;transform:scale(.96) translateY(10px)}}`}</style>

        {/* Board column */}
        <div className="flex flex-col gap-2 bg-surface-2/50 p-4 sm:p-5 lg:w-[min(560px,60vh+40px)]">
          <PlayerBar {...top} diff={matFor(top.color)} />
          <div className="mx-auto w-full max-w-[min(520px,60vh)]">
            <Board fen={fen} orientation={orientation} lastMove={cur ? { from: cur.from, to: cur.to } : undefined} check={cur?.check} id={`viewer-${game.id}`} />
          </div>
          <PlayerBar {...bottom} diff={matFor(bottom.color)} />
          <div className="mt-1 flex items-center justify-center gap-1">
            <Ctl onClick={() => (setPlaying(false), go(0))} label="First move">
              <ChevronsLeft />
            </Ctl>
            <Ctl onClick={() => (setPlaying(false), go(idx - 1))} label="Previous move">
              <ChevronLeft />
            </Ctl>
            <button
              onClick={togglePlay}
              className="mx-1 grid h-11 w-14 place-items-center rounded-xl bg-gold text-black transition hover:brightness-110 active:scale-95"
              aria-label={playing ? "Pause" : "Play"}
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
            <Ctl onClick={() => (setPlaying(false), go(idx + 1))} label="Next move">
              <ChevronRight />
            </Ctl>
            <Ctl onClick={() => (setPlaying(false), go(plies.length))} label="Last move">
              <ChevronsRight />
            </Ctl>
            <Ctl onClick={() => setOrientation((o) => (o === "white" ? "black" : "white"))} label="Flip board">
              <Flip />
            </Ctl>
          </div>
        </div>

        {/* Info column */}
        <div className="flex min-h-0 flex-1 flex-col border-t border-line lg:border-l lg:border-t-0">
          <div className="flex items-start gap-3 border-b border-line p-5">
            <div className="min-w-0 flex-1">
              <div className="eyebrow">
                {game.timeClass} · {fmtTimeControl(game.timeControl)} · {game.rated ? "rated" : "casual"}
              </div>
              <h3 className="mt-1.5 truncate font-display text-2xl leading-tight">{game.opening.name}</h3>
              <div className="mt-1 text-xs text-muted">
                {game.opening.eco && <span className="font-mono text-faint">{game.opening.eco} · </span>}
                {fmtDate(game.endTime, { weekday: "short", month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}
              </div>
            </div>
            <button onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-muted hover:bg-surface-3 hover:text-text" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex items-center gap-3 border-b border-line px-5 py-3">
            <span className="font-mono text-lg font-semibold">{score}</span>
            <span className={`text-sm ${game.result === "win" ? "text-win" : game.result === "loss" ? "text-loss" : "text-draw"}`}>{resultText}</span>
            <span className="text-sm text-muted">· {game.termination}</span>
            {game.ratingDiff != null && (
              <span className={`ml-auto text-sm font-medium tnum ${game.ratingDiff >= 0 ? "text-win" : "text-loss"}`}>{signed(game.ratingDiff)}</span>
            )}
          </div>

          {(game.accuracy != null || game.opponentAccuracy != null) && (
            <div className="grid grid-cols-2 gap-3 border-b border-line px-5 py-3 text-center">
              <div className="rounded-xl bg-surface-2 py-2">
                <div className="text-lg font-semibold tnum">{game.accuracy?.toFixed(1) ?? "—"}%</div>
                <div className="truncate text-[11px] text-muted">{player} accuracy</div>
              </div>
              <div className="rounded-xl bg-surface-2 py-2">
                <div className="text-lg font-semibold tnum">{game.opponentAccuracy?.toFixed(1) ?? "—"}%</div>
                <div className="truncate text-[11px] text-muted">{game.opponent.username} accuracy</div>
              </div>
            </div>
          )}

          <div ref={listRef} className="scroll-thin min-h-[160px] flex-1 overflow-y-auto px-3 py-3 lg:max-h-none">
            {plies.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted">No moves were played.</div>
            ) : (
              <div className="grid grid-cols-[40px_1fr_1fr] gap-y-0.5 font-mono text-[13px]">
                <button data-ply={0} onClick={() => go(0)} className={`col-span-3 mb-1 rounded-md px-2 py-1 text-left text-xs ${idx === 0 ? "bg-gold/20 text-gold" : "text-faint hover:text-text"}`}>
                  Start position
                </button>
                {pairs.map((p) => (
                  <MoveRow key={p.n} p={p} plies={plies} idx={idx} go={(i) => (setPlaying(false), go(i))} />
                ))}
              </div>
            )}
            {error && <div className="mt-3 text-xs text-loss">{error}</div>}
          </div>

          <div className="flex items-center gap-3 border-t border-line px-5 py-3 text-xs text-faint">
            <span className="hidden sm:inline">
              <Kbd>←</Kbd> <Kbd>→</Kbd> step · <Kbd>space</Kbd> play · <Kbd>F</Kbd> flip
            </span>
            <a href={game.url} target="_blank" rel="noreferrer" className="ml-auto inline-flex items-center gap-1.5 font-medium text-gold hover:underline">
              Open original <External className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

function MoveRow({ p, plies, idx, go }: { p: { n: number; w?: number; b?: number }; plies: { san: string }[]; idx: number; go: (i: number) => void }) {
  const cell = (i?: number) =>
    i ? (
      <button
        data-ply={i}
        onClick={() => go(i)}
        className={`rounded-md px-2 py-1 text-left transition ${idx === i ? "bg-gold/20 font-semibold text-gold" : "hover:bg-surface-3"}`}
      >
        {plies[i - 1].san}
      </button>
    ) : (
      <span className="px-2 py-1 text-faint">…</span>
    );
  return (
    <>
      <span className="py-1 pr-2 text-right text-faint">{p.n}.</span>
      {cell(p.w)}
      {cell(p.b)}
    </>
  );
}

function PlayerBar({ name, rating, color, title, diff }: { name: string; rating?: number; color: string; title?: string; diff: number }) {
  return (
    <div className="flex items-center gap-2.5 px-1">
      <span className={`h-5 w-5 rounded-md ring-1 ring-line-strong ${color === "white" ? "bg-[#ece7dc]" : "bg-[#24272c]"}`} />
      <TitleBadge title={title} />
      <span className="truncate text-sm font-medium">{name}</span>
      {rating && <span className="text-xs text-muted tnum">{rating}</span>}
      {diff > 0 && <span className="ml-auto rounded bg-surface-3 px-1.5 text-xs font-medium text-muted tnum">+{diff}</span>}
    </div>
  );
}

function Ctl({ children, onClick, label }: { children: React.ReactNode; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className="grid h-11 w-11 place-items-center rounded-xl text-muted transition hover:bg-surface-3 hover:text-text active:scale-95 [&>svg]:h-5 [&>svg]:w-5">
      {children}
    </button>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded border border-line px-1 font-mono text-[10px] text-muted">{children}</kbd>;
}
