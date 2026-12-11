"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Platform, PlayerData, TimeClass } from "@/lib/types";
import { usePlayer } from "@/lib/usePlayer";
import { analyze, score } from "@/lib/analytics";
import { styleReport } from "@/lib/style";
import { TIME_CLASS_COLOR, TIME_CLASS_LABEL, fmtDate, fmtPct, fmtNum } from "@/lib/format";
import { Avatar } from "../Avatar";
import { LogoMark } from "../Logo";
import { Share, X } from "../icons";

export function Recap({ platform, username }: { platform: Platform; username: string }) {
  const { state } = usePlayer(platform, username);
  if (state.status === "loading")
    return (
      <Frame>
        <div className="grid h-full place-items-center">
          <div className="text-center">
            <LogoMark className="mx-auto h-12 w-12 animate-pulse" />
            <div className="mt-4 font-display text-3xl">Wrapping your chess…</div>
          </div>
        </div>
      </Frame>
    );
  if (state.status === "error") return <div className="mx-auto max-w-md px-4 py-24 text-center text-muted">{state.error}</div>;
  return <Story data={state.data} />;
}

function Frame({ children }: { children: ReactNode }) {
  return <div className="fixed inset-0 z-50 bg-bg">{children}</div>;
}

const HOURS = (h: number) => (h === 0 ? "midnight" : h < 12 ? `${h}am` : h === 12 ? "noon" : `${h - 12}pm`);
const DAYS = ["Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays", "Sundays"];

function Story({ data }: { data: PlayerData }) {
  const p = data.profile;
  const a = useMemo(() => analyze(data.games), [data.games]);
  const style = useMemo(() => styleReport(data.games), [data.games]);
  const [i, setI] = useState(0);
  const back = `/${p.platform}/${encodeURIComponent(p.username)}`;

  const slides = useMemo(() => {
    const out: { bg: string; node: ReactNode }[] = [];
    const g = data.games;
    if (!g.length) return out;
    const from = a.span.from;
    const minutes = g.reduce((s, x) => s + (x.base ? (x.base * 2 + (x.inc ?? 0) * x.moves.length) / 60 / 1.6 : x.timeClass === "daily" ? 0 : 8), 0);

    out.push({
      bg: "radial-gradient(120% 80% at 50% 0%, rgb(232 180 79 / 0.35), transparent 60%)",
      node: (
        <>
          <Avatar src={p.avatar} name={p.username} size={88} className="mx-auto" />
          <Big>
            {p.username}&apos;s
            <br />
            <span className="gold-text italic">chess, wrapped</span>
          </Big>
          <Small>Since {fmtDate(from, { month: "long", year: "numeric" })}</Small>
        </>
      ),
    });

    out.push({
      bg: "radial-gradient(100% 70% at 0% 100%, rgb(52 211 153 / 0.25), transparent 60%)",
      node: (
        <>
          <Small>You played</Small>
          <Huge>{fmtNum(a.total.n)}</Huge>
          <Small>games{minutes > 60 ? ` · about ${fmtNum(Math.round(minutes / 60))} hours at the board` : ""}</Small>
          <div className="mx-auto mt-10 flex max-w-xs justify-between text-center">
            <Num v={a.total.win} l="wins" c="var(--win)" />
            <Num v={a.total.draw} l="draws" c="var(--draw)" />
            <Num v={a.total.loss} l="losses" c="var(--loss)" />
          </div>
        </>
      ),
    });

    const moved = data.history
      .map((h) => {
        const pts = h.points.filter((x) => x.t >= from);
        if (pts.length < 3) return null;
        const peak = pts.reduce((m, x) => (x.rating > m.rating ? x : m), pts[0]);
        return { key: h.key as TimeClass, start: pts[0].rating, end: pts[pts.length - 1].rating, peak, n: pts.length };
      })
      .filter((x): x is NonNullable<typeof x> => !!x)
      .sort((x, y) => y.n - x.n)[0];
    if (moved)
      out.push({
        bg: `radial-gradient(100% 70% at 100% 0%, ${TIME_CLASS_COLOR[moved.key]}40, transparent 60%)`,
        node: (
          <>
            <Small>Your {TIME_CLASS_LABEL[moved.key].toLowerCase()} rating</Small>
            <Huge>
              {moved.end - moved.start >= 0 ? "+" : ""}
              {moved.end - moved.start}
            </Huge>
            <Small>
              {moved.start} → {moved.end}
            </Small>
            <p className="mt-10 text-lg">
              Peak <span className="font-semibold text-gold">{moved.peak.rating}</span> on {fmtDate(moved.peak.t, { month: "short", day: "numeric" })}
            </p>
          </>
        ),
      });

    const sig = [...a.openings].sort((x, y) => y.n - x.n)[0];
    if (sig)
      out.push({
        bg: "radial-gradient(100% 70% at 50% 100%, rgb(167 139 250 / 0.3), transparent 60%)",
        node: (
          <>
            <Small>Your signature opening</Small>
            <Big>{sig.family}</Big>
            <Small>
              as {sig.color} · {sig.n} games · {fmtPct(score(sig))} score
            </Small>
          </>
        ),
      });

    const best = a.bestWins[0];
    if (best)
      out.push({
        bg: "radial-gradient(100% 70% at 50% 0%, rgb(232 180 79 / 0.35), transparent 60%)",
        node: (
          <>
            <Small>Your best win</Small>
            <Big>
              {best.opponent.title && <span className="text-gold">{best.opponent.title} </span>}
              {best.opponent.username}
            </Big>
            <Small>
              rated {best.opponent.rating} · {fmtDate(best.endTime, { month: "short", day: "numeric" })}
            </Small>
            <Link href={`${back}/game/${encodeURIComponent(best.id)}`} onClick={(e) => e.stopPropagation()} className="mt-8 inline-block rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-black">
              Relive it
            </Link>
          </>
        ),
      });

    const nemesis = [...a.opponents].filter((o) => o.rec.loss >= 2 && o.rec.loss > o.rec.win).sort((x, y) => y.rec.loss - x.rec.loss)[0];
    if (nemesis)
      out.push({
        bg: "radial-gradient(100% 70% at 0% 0%, rgb(248 113 113 / 0.3), transparent 60%)",
        node: (
          <>
            <Small>Your nemesis</Small>
            <Big>{nemesis.username}</Big>
            <Small>
              {nemesis.rec.win}–{nemesis.rec.draw}–{nemesis.rec.loss} in {nemesis.rec.n} games
            </Small>
            <Link href={`/${p.platform}/${encodeURIComponent(nemesis.username)}/scout`} onClick={(e) => e.stopPropagation()} className="mt-8 inline-block rounded-full border border-line-strong px-5 py-2.5 text-sm font-semibold">
              Scout them
            </Link>
          </>
        ),
      });

    out.push({
      bg: "radial-gradient(100% 70% at 100% 100%, rgb(250 204 21 / 0.25), transparent 60%)",
      node: (
        <>
          <Small>Longest win streak</Small>
          <Huge>{a.streaks.longestWin}</Huge>
          <Small>in a row · longest unbeaten run {a.streaks.longestUnbeaten}</Small>
        </>
      ),
    });

    const hours = a.hourly.map((r, h) => ({ h, r })).filter((x) => x.r.n >= 5);
    const peakH = [...hours].sort((x, y) => y.r.n - x.r.n)[0];
    const bestH = [...hours].sort((x, y) => score(y.r) - score(x.r))[0];
    const byDay = Array.from({ length: 7 }, (_, d) => a.heat[d].reduce((s, r) => s + r.n, 0));
    const busyDay = byDay.indexOf(Math.max(...byDay));
    if (peakH)
      out.push({
        bg: "radial-gradient(100% 70% at 50% 100%, rgb(34 211 238 / 0.25), transparent 60%)",
        node: (
          <>
            <Small>You play most around</Small>
            <Big>{HOURS(peakH.h)}</Big>
            <Small>and most on {DAYS[busyDay]}</Small>
            {bestH && bestH.h !== peakH.h && (
              <p className="mt-10 text-lg">
                But you play best around <span className="font-semibold text-gold">{HOURS(bestH.h)}</span> ({fmtPct(score(bestH.r))})
              </p>
            )}
          </>
        ),
      });

    if (style)
      out.push({
        bg: "radial-gradient(120% 80% at 50% 0%, rgb(232 180 79 / 0.3), transparent 60%)",
        node: (
          <>
            <Small>Your playstyle</Small>
            <Big>
              <span className="gold-text italic">{style.archetype.name}</span>
            </Big>
            <Small>Like {style.archetype.gm}</Small>
          </>
        ),
      });

    out.push({
      bg: "radial-gradient(120% 80% at 50% 50%, rgb(232 180 79 / 0.25), transparent 60%)",
      node: (
        <>
          <LogoMark className="mx-auto h-12 w-12" />
          <Big>That&apos;s a wrap.</Big>
          <Small>Now go and fix your mistakes.</Small>
          <div className="mt-8 flex justify-center gap-3" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => {
                const url = window.location.href;
                if (navigator.share) navigator.share({ title: `${p.username}'s chess, wrapped`, url }).catch(() => {});
                else navigator.clipboard?.writeText(url);
              }}
              className="flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-black"
            >
              <Share className="h-4 w-4" /> Share
            </button>
            <Link href={`${back}/coach`} className="rounded-full border border-line-strong px-5 py-2.5 text-sm font-semibold">
              Open coach
            </Link>
          </div>
        </>
      ),
    });
    return out;
  }, [a, data, p, style, back]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") setI((x) => Math.min(slides.length - 1, x + 1));
      if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [slides.length]);

  if (!slides.length) return <div className="mx-auto max-w-md px-4 py-24 text-center text-muted">No games to wrap yet.</div>;
  const s = slides[i];

  return (
    <Frame>
      <div className="relative mx-auto flex h-full max-w-md flex-col transition-[background] duration-700" style={{ background: s.bg }}>
        <div className="flex gap-1 px-3 pt-[max(12px,env(safe-area-inset-top))]">
          {slides.map((_, k) => (
            <div key={k} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/15">
              <div className={`h-full bg-white transition-all duration-300 ${k <= i ? "w-full" : "w-0"}`} />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between px-4 py-3">
          <span className="flex items-center gap-2 text-xs font-semibold">
            <LogoMark className="h-5 w-5" /> ChessLens
          </span>
          <Link href={back} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full bg-white/10">
            <X className="h-4 w-4" />
          </Link>
        </div>
        <div
          className="relative flex-1 select-none"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            if (e.clientX - r.left < r.width * 0.33) setI((x) => Math.max(0, x - 1));
            else setI((x) => Math.min(slides.length - 1, x + 1));
          }}
        >
          <div key={i} className="rise absolute inset-0 flex flex-col justify-center px-8 pb-24 text-center">
            {s.node}
          </div>
        </div>
        <div className="pb-[max(16px,env(safe-area-inset-bottom))] text-center text-[length:calc(11px*var(--ts))] text-white/40">Tap to continue</div>
      </div>
    </Frame>
  );
}

const Huge = ({ children }: { children: ReactNode }) => <div className="my-3 font-display text-[length:calc(112px*var(--ts))] leading-none tracking-tight tnum">{children}</div>;
const Big = ({ children }: { children: ReactNode }) => <div className="my-4 font-display text-[length:calc(52px*var(--ts))] leading-[1.02] tracking-tight">{children}</div>;
const Small = ({ children }: { children: ReactNode }) => <div className="text-lg text-white/70">{children}</div>;
const Num = ({ v, l, c }: { v: number; l: string; c: string }) => (
  <div>
    <div className="text-4xl font-semibold tnum" style={{ color: c }}>
      {fmtNum(v)}
    </div>
    <div className="text-xs text-white/60">{l}</div>
  </div>
);
