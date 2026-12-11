"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Chess } from "chess.js";
import { asGame, gameStat, LEGEND_GAMES, legendOf, legendSide, sanList, type LegendGame } from "@/lib/legends";
import { coachHints } from "@/lib/guide";
import { StaticReview } from "../review/ReviewView";
import { Board } from "../board/Board";
import { Button, Segmented } from "../ui";
import { ArrowLeft, ArrowRight, Check, Eye, Lightbulb, RotateCcw, Share, X } from "../icons";
import { MoveStrip, type Ply } from "../train/Guided";

export function LegendGameView({ id }: { id: string }) {
  const g = LEGEND_GAMES.find((x) => x.id === id)!;
  const l = legendOf(g.legend);
  const s = gameStat(g.id);
  const [mode, setMode] = useState<"guess" | "review">("guess");
  const game = useMemo(() => asGame(g), [g]);
  const others = LEGEND_GAMES.filter((x) => x.id !== g.id && x.legend === g.legend);

  return (
    <div>
      <header className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
        <Link href="/legends" className="inline-flex items-center gap-1.5 text-xs text-muted">
          <ArrowLeft className="h-3.5 w-3.5" /> Legends
        </Link>
        <div className="rise mt-4 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <div className="kicker">
              {l.name} · {g.year}
            </div>
            <h1 className="mt-2 font-display text-[length:calc(40px*var(--ts))] leading-[1.02] tracking-tight sm:text-6xl">{g.title}</h1>
            <div className="mt-2 text-sm text-muted">
              {g.white} – {g.black} · {g.event} · {g.result.replace("1/2-1/2", "½–½")}
            </div>
            <p className="mt-4 max-w-2xl text-[length:calc(15px*var(--ts))] leading-relaxed">{g.story}</p>
          </div>
          {s && (
            <div className="flex gap-6">
              <Stat label={`${l.name.split(" ").pop()} accuracy`} value={s.acc.toFixed(1)} gold />
              <Stat label="Opponent" value={s.oppAcc.toFixed(1)} />
              <Stat label="Moves" value={String(Math.ceil(s.plies / 2))} />
            </div>
          )}
        </div>
        <ShareRow g={g} acc={s?.acc} surname={l.name.split(" ").pop()!} />
        <div className="mt-6">
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: "guess", label: `Play as ${l.name.split(" ").pop()}` },
              { value: "review", label: "Engine review" },
            ]}
          />
        </div>
      </header>

      {mode === "guess" ? (
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Guess key={g.id} g={g} />
        </div>
      ) : (
        <div className="mt-2">
          <StaticReview game={game} username={l.name} legend={{ back: "/legends", title: g.title, subtitle: `${g.event} · ${g.year}` }} />
        </div>
      )}

      <div className="mx-auto max-w-6xl px-4 pb-10 sm:px-6">
        <div className="mt-10 border-t border-line pt-6">
          <div className="eyebrow mb-2 text-gold">What {l.name.split(" ").pop()} teaches</div>
          <p className="max-w-2xl text-[length:calc(15px*var(--ts))] leading-relaxed">{l.lesson}</p>
          {others.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {others.map((o) => (
                <Link key={o.id} href={`/legends/${o.id}`} className="rounded-full bg-surface px-3 py-1.5 text-xs transition hover:bg-surface-2">
                  {o.title} <span className="text-faint">· {o.year}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, gold }: { label: string; value: string; gold?: boolean }) {
  return (
    <div>
      <div className={`text-3xl font-semibold tnum ${gold ? "text-gold" : ""}`}>{value}</div>
      <div className="text-[length:calc(10px*var(--ts))] uppercase tracking-wider text-faint">{label}</div>
    </div>
  );
}

/* ---------- Guess the move ---------- */

function Guess({ g }: { g: LegendGame }) {
  const l = legendOf(g.legend);
  const short = l.name.split(" ").pop()!;
  const side = legendSide(g);
  const me = side === "white" ? "w" : "b";
  const moves = useMemo(() => {
    const c = new Chess();
    const out: { san: string; from: string; to: string; uci: string; fen: string; color: string }[] = [];
    for (const s of sanList(g.pgn)) {
      const fen = c.fen();
      const m = c.move(s);
      out.push({ san: m.san, from: m.from, to: m.to, uci: m.from + m.to + (m.promotion ?? ""), fen, color: m.color });
    }
    return out;
  }, [g]);
  const total = moves.filter((m) => m.color === me).length;

  const [idx, setIdx] = useState(0); // moves played so far
  const [found, setFound] = useState(0);
  const [tries, setTries] = useState(0);
  const [level, setLevel] = useState(0);
  const [msg, setMsg] = useState<{ tone: "good" | "bad" | "info"; text: string } | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [reveal, setReveal] = useState(false);
  const [round, setRound] = useState(0);

  const done = idx >= moves.length;
  const cur = moves[idx];
  const fen = done ? finalFen(moves) : cur.fen;
  const yourTurn = !done && cur.color === me;

  // opponent moves play themselves
  useEffect(() => {
    if (done || yourTurn) return;
    const t = setTimeout(() => setIdx((i) => i + 1), idx === 0 ? 600 : 900);
    return () => clearTimeout(t);
  }, [idx, done, yourTurn, round]);

  const hints = useMemo(() => (yourTurn ? coachHints(cur.fen, cur.uci) : []), [yourTurn, cur]);

  const advance = (credit: boolean) => {
    if (credit) setFound((f) => f + 1);
    setTries(0);
    setLevel(0);
    setReveal(false);
    setSel(null);
    setIdx((i) => i + 1);
  };

  const tryMove = (from: string, to: string) => {
    if (!yourTurn) return false;
    const c = new Chess(cur.fen);
    let m;
    try {
      m = c.move({ from, to, promotion: "q" });
    } catch {
      return false;
    }
    setSel(null);
    if (m.san === cur.san || m.from + m.to === cur.uci.slice(0, 4)) {
      setMsg({ tone: "good", text: tries === 0 ? `Exactly what ${short} played: ${cur.san}.` : `Yes, ${cur.san}. You found it.` });
      advance(tries === 0);
      return true;
    }
    const t = tries + 1;
    setTries(t);
    setLevel((lv) => Math.max(lv, Math.min(3, t)));
    setMsg({ tone: "bad", text: t >= 3 ? `${m.san} isn't it. ${short} played ${cur.san}.` : `${m.san} isn't what ${short} played. ${t === 1 ? "Here's a clue." : "Another clue."}` });
    if (t >= 3) {
      setReveal(true);
      setTimeout(() => advance(false), 1600);
    }
    return false;
  };

  const targets = useMemo(() => {
    if (!sel || !yourTurn) return [];
    return new Chess(cur.fen).moves({ square: sel as never, verbose: true }).map((m) => m.to as string);
  }, [sel, yourTurn, cur]);
  const onSquare = (sq: string) => {
    if (!yourTurn) return;
    if (sel && targets.includes(sq)) return void tryMove(sel, sq);
    const p = new Chess(cur.fen).get(sq as never);
    setSel(p && p.color === me ? sq : null);
  };

  const plies: Ply[] = moves.slice(0, idx).map((m) => ({ san: m.san, from: m.from, to: m.to, by: m.color === me ? "you" : "them" }));
  const last = plies[plies.length - 1];
  const marks: Record<string, string> = {};
  if (yourTurn && level >= 2 && hints[1]?.square) marks[hints[1].square] = "#e8b44f";
  if (yourTurn && level >= 3 && hints[2]?.square) marks[hints[2].square] = "#60a5fa";
  const arrows = yourTurn && reveal ? [{ from: cur.from, to: cur.to, color: "rgb(232 180 79 / 0.9)" }] : [];
  const pct = total ? Math.round((found / total) * 100) : 0;
  const asked = moves.slice(0, idx).filter((m) => m.color === me).length;

  return (
    <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,520px)_1fr] lg:gap-10">
      <div>
        <div className="-mx-4 sm:mx-0">
          <Board id="legend" fen={fen} orientation={side} lastMove={last ? { from: last.from, to: last.to } : undefined} rounded={false} arrows={arrows} marks={marks} onMove={yourTurn ? tryMove : undefined} onSquareClick={onSquare} selected={sel} hints={targets} />
        </div>
        <MoveStrip plies={plies} moveNo={(i) => (i % 2 === 0 ? `${i / 2 + 1}.` : "")} />
      </div>
      <div className="min-w-0">
        <div className="flex items-baseline justify-between">
          <div className="text-sm text-muted">
            You are <span className="text-text">{l.name}</span>, playing {side}
          </div>
          <div className="text-sm tnum">
            <span className="font-semibold text-gold">{found}</span>
            <span className="text-faint">/{asked}</span>
          </div>
        </div>

        {msg && (
          <p key={`${idx}-${tries}`} className={`fade mt-4 flex gap-2 text-[length:calc(15px*var(--ts))] ${msg.tone === "good" ? "text-win" : msg.tone === "bad" ? "text-loss" : ""}`}>
            {msg.tone === "good" ? <Check className="mt-0.5 h-4 w-4 shrink-0" /> : msg.tone === "bad" ? <X className="mt-0.5 h-4 w-4 shrink-0" /> : <Eye className="mt-0.5 h-4 w-4 shrink-0 text-gold" />}
            {msg.text}
          </p>
        )}

        {yourTurn && (
          <div className="mt-5 border-t border-line pt-5">
            <div className="font-display text-2xl tracking-tight">What did {short} play?</div>
            <div className="mt-2 space-y-2">
              {hints.slice(0, level).map((h, i) => (
                <p key={i} className="fade flex gap-2 text-[length:calc(15px*var(--ts))]">
                  <Lightbulb className={`mt-0.5 h-4 w-4 shrink-0 ${i < 2 ? "text-gold" : "text-[#60a5fa]"}`} />
                  {h.text}
                </p>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              {level < 3 && (
                <Button variant="ghost" size="sm" onClick={() => setLevel((x) => x + 1)}>
                  <Lightbulb className="h-3.5 w-3.5" /> {level === 0 ? "Clue" : "Another clue"}
                </Button>
              )}
              <Button
                variant="quiet"
                size="sm"
                onClick={() => {
                  if (reveal) return;
                  setReveal(true);
                  setMsg({ tone: "info", text: `${short} played ${cur.san}.` });
                  setTimeout(() => advance(false), 1400);
                }}
              >
                <Eye className="h-3.5 w-3.5" /> Show me
              </Button>
            </div>
          </div>
        )}
        {!done && !yourTurn && <p className="mt-5 text-sm text-faint">{idx === 0 ? "The game begins…" : "Opponent moves…"}</p>}

        {done && (
          <div className="fade mt-6 border-t border-line pt-6">
            <div className="font-display text-3xl tracking-tight">
              You matched {short} on <span className="text-gold">{pct}%</span> of moves<span className="text-gold">.</span>
            </div>
            <p className="mt-2 text-sm text-muted">
              {pct >= 70 ? `You see the board like ${short}.` : pct >= 40 ? `Strong, you found many of ${short}'s ideas.` : `${short}'s moves are hard to find. Replay it and watch for the ideas behind them.`} Open the engine review to see where the brilliant moves were.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                onClick={() => {
                  setIdx(0);
                  setFound(0);
                  setMsg(null);
                  setRound((r) => r + 1);
                }}
              >
                <RotateCcw className="h-4 w-4" /> Play again
              </Button>
              <Button href="/legends" variant="ghost">
                More legends <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function finalFen(moves: { fen: string; san: string }[]) {
  const c = new Chess(moves[moves.length - 1].fen);
  c.move(moves[moves.length - 1].san);
  return c.fen();
}

function XLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function ShareRow({ g, acc, surname }: { g: LegendGame; acc?: number; surname: string }) {
  const [copied, setCopied] = useState(false);
  const url = () => `${window.location.origin}/legends/${g.id}`;
  const text = `${g.title}: ${g.white} vs ${g.black}, ${g.year}.${acc ? ` ${surname} played it at ${acc.toFixed(1)}% accuracy.` : ""} Can you find the moves?`;
  return (
    <div className="mt-5 flex flex-wrap gap-2">
      <a
        href="#"
        onClick={(e) => {
          e.preventDefault();
          window.open(`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url())}`, "_blank", "noopener");
        }}
        className="inline-flex items-center gap-2 rounded-full bg-text px-4 py-2 text-xs font-semibold text-bg transition active:scale-95"
      >
        <XLogo className="h-3.5 w-3.5" /> Post on X
      </a>
      <button
        onClick={async () => {
          const data = { title: g.title, text, url: url() };
          try {
            if (navigator.share) await navigator.share(data);
            else {
              await navigator.clipboard.writeText(`${text} ${url()}`);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }
          } catch {}
        }}
        className="inline-flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-xs font-medium text-muted transition hover:text-text active:scale-95"
      >
        {copied ? <Check className="h-3.5 w-3.5" /> : <Share className="h-3.5 w-3.5" />} {copied ? "Copied" : "Share"}
      </button>
    </div>
  );
}
