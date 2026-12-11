"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Platform, PlayerData } from "@/lib/types";
import { analyze, score, type Analytics, WEEKDAYS } from "@/lib/analytics";
import { usePlayer } from "@/lib/usePlayer";
import { PLATFORM_LABEL, TIME_CLASS_COLOR, flagEmoji, fmtNum, fmtPct } from "@/lib/format";
import { PlatformToggle } from "../SearchBox";
import { Avatar } from "../Avatar";
import { GameRow } from "../GameRow";
import { Section, TitleBadge } from "../ui";
import { ArrowRight } from "../icons";

interface Who {
  platform: Platform;
  username: string;
}

const A_COL = "#e8b44f";
const B_COL = "#60a5fa";

function parse(s?: string): Who | null {
  if (!s) return null;
  const [p, u] = s.split(":");
  if ((p === "chesscom" || p === "lichess") && u) return { platform: p, username: decodeURIComponent(u) };
  return null;
}

export function Compare({ initialA, initialB }: { initialA?: string; initialB?: string }) {
  const router = useRouter();
  const a = parse(initialA);
  const b = parse(initialB);

  const set = (slot: "a" | "b", w: Who) => {
    const next = { a: slot === "a" ? w : a, b: slot === "b" ? w : b };
    const qs = new URLSearchParams();
    if (next.a) qs.set("a", `${next.a.platform}:${next.a.username}`);
    if (next.b) qs.set("b", `${next.b.platform}:${next.b.username}`);
    router.push(`/compare?${qs.toString()}`);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6">
      <header className="pt-8 sm:pt-12">
        <div className="kicker">Head to head</div>
        <h1 className="mt-2 font-display text-[length:calc(40px*var(--ts))] leading-[1.02] tracking-tight sm:text-6xl">Compare players</h1>
        <p className="mt-2 text-muted">Across Chess.com and Lichess, side by side.</p>
      </header>
      <div className="mt-6 grid grid-cols-1 items-center gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <PlayerInput key={`a-${initialA}`} value={a} color={A_COL} onSubmit={(w) => set("a", w)} />
        <span className="mx-auto font-display text-xl italic text-gold">vs</span>
        <PlayerInput key={`b-${initialB}`} value={b} color={B_COL} onSubmit={(w) => set("b", w)} />
      </div>
      {a && b ? <Loaded a={a} b={b} /> : <div className="py-16 text-center text-sm text-faint">Pick two players to compare.</div>}
    </div>
  );
}

function PlayerInput({ value, color, onSubmit }: { value: Who | null; color: string; onSubmit: (w: Who) => void }) {
  const [platform, setPlatform] = useState<Platform>(value?.platform ?? "chesscom");
  const [q, setQ] = useState(value?.username ?? "");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) onSubmit({ platform, username: q.trim() });
      }}
      className="flex w-full min-w-0 items-center gap-1 rounded-full bg-surface p-1 ring-1 ring-line focus-within:ring-line-strong"
      style={{ boxShadow: `inset 3px 0 0 ${color}` }}
    >
      <PlatformToggle value={platform} onChange={setPlatform} size="sm" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className="h-10 min-w-0 flex-1 bg-transparent px-2 text-base outline-none placeholder:text-faint sm:text-sm"
      />
      <button className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold text-black" aria-label="Load">
        <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  );
}

function Loaded({ a, b }: { a: Who; b: Who }) {
  const A = usePlayer(a.platform, a.username);
  const B = usePlayer(b.platform, b.username);
  if (A.state.status === "loading" || B.state.status === "loading")
    return (
      <div className="mt-10 space-y-4">
        <div className="shimmer h-20 rounded-xl" />
        <div className="shimmer h-64 rounded-xl" />
      </div>
    );
  const err = [A.state, B.state].find((s) => s.status === "error");
  if (err && err.status === "error") return <div className="py-12 text-center text-loss">{err.error}</div>;
  if (A.state.status !== "ready" || B.state.status !== "ready") return null;
  return <Comparison da={A.state.data} db={B.state.data} />;
}

function Comparison({ da, db }: { da: PlayerData; db: PlayerData }) {
  const aa = useMemo(() => analyze(da.games), [da.games]);
  const ab = useMemo(() => analyze(db.games), [db.games]);

  const h2h = useMemo(() => {
    if (da.profile.platform !== db.profile.platform) return [];
    const nb = db.profile.username.toLowerCase();
    return da.games.filter((g) => g.opponent.username.toLowerCase() === nb);
  }, [da, db]);

  const keys = ["bullet", "blitz", "rapid", "daily", "classical"] as const;
  const ratingRows = keys.map((k) => ({ k, a: da.ratings.find((r) => r.key === k), b: db.ratings.find((r) => r.key === k) })).filter((r) => r.a?.current || r.b?.current);

  const rows: { label: string; a: number | undefined; b: number | undefined; fmt: (n: number) => string; neutral?: boolean }[] = [
    { label: "Score", a: score(aa.total), b: score(ab.total), fmt: (n) => fmtPct(n) },
    { label: "As White", a: score(aa.byColor.white), b: score(ab.byColor.white), fmt: (n) => fmtPct(n) },
    { label: "As Black", a: score(aa.byColor.black), b: score(ab.byColor.black), fmt: (n) => fmtPct(n) },
    { label: "Performance", a: aa.performance, b: ab.performance, fmt: fmtNum },
    { label: "Avg opponent", a: aa.avgOpponent || undefined, b: ab.avgOpponent || undefined, fmt: fmtNum },
    { label: "Accuracy", a: aa.accuracy.avg, b: ab.accuracy.avg, fmt: (n) => `${n.toFixed(1)}%` },
    { label: "Best streak", a: aa.streaks.longestWin, b: ab.streaks.longestWin, fmt: fmtNum },
    { label: "Game length", a: aa.avgMoves, b: ab.avgMoves, fmt: (n) => `${Math.round(n)} mv`, neutral: true },
    { label: "Games / day", a: aa.total.n / Math.max(1, aa.days.size), b: ab.total.n / Math.max(1, ab.days.size), fmt: (n) => n.toFixed(1), neutral: true },
  ];
  const textRows = [
    { label: "Fav. as White", a: aa.openings.find((o) => o.color === "white")?.family, b: ab.openings.find((o) => o.color === "white")?.family },
    { label: "Fav. as Black", a: aa.openings.find((o) => o.color === "black")?.family, b: ab.openings.find((o) => o.color === "black")?.family },
    { label: "Busiest day", a: busiestDay(aa), b: busiestDay(ab) },
  ];

  return (
    <div className="mt-8">
      <div className="grid grid-cols-2 gap-4 border-y border-line py-6">
        <Head d={da} a={aa} color={A_COL} />
        <Head d={db} a={ab} color={B_COL} right />
      </div>

      {ratingRows.length > 0 && (
        <Section kicker="Ratings" title="Current ratings" sub={da.profile.platform !== db.profile.platform ? "Different platforms use different rating pools — compare with care." : undefined}>
          <div className="space-y-4">
            {ratingRows.map(({ k, a, b }) => {
              const max = Math.max(a?.current ?? 0, b?.current ?? 0, 1);
              const min = Math.min(a?.current ?? max, b?.current ?? max) * 0.8;
              const w = (v?: number) => (v ? `${Math.max(6, ((v - min) / (max - min || 1)) * 100)}%` : "0%");
              return (
                <div key={k} className="grid grid-cols-[1fr_56px_1fr] items-center gap-2 sm:grid-cols-[1fr_80px_1fr] sm:gap-3">
                  <div className="flex items-center justify-end gap-2">
                    <span className="text-sm font-semibold tnum">{fmtNum(a?.current)}</span>
                    <div className="h-2 w-full max-w-[240px] overflow-hidden rounded-full bg-surface-3">
                      <div className="ml-auto h-full rounded-full transition-[width] duration-700" style={{ width: w(a?.current), background: A_COL }} />
                    </div>
                  </div>
                  <div className="text-center text-[length:calc(11px*var(--ts))] capitalize" style={{ color: TIME_CLASS_COLOR[k] }}>
                    {k}
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-full max-w-[240px] overflow-hidden rounded-full bg-surface-3">
                      <div className="h-full rounded-full transition-[width] duration-700" style={{ width: w(b?.current), background: B_COL }} />
                    </div>
                    <span className="text-sm font-semibold tnum">{fmtNum(b?.current)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </Section>
      )}

      <Section kicker="Tale of the tape" title="Side by side" sub="From each player's recent games.">
        <div className="divide-y divide-line">
          {rows.map((r) => {
            const both = r.a != null && r.b != null && Number.isFinite(r.a) && Number.isFinite(r.b);
            const aWins = both && !r.neutral && r.a! > r.b!;
            const bWins = both && !r.neutral && r.b! > r.a!;
            return (
              <div key={r.label} className="grid grid-cols-[1fr_96px_1fr] items-center gap-2 py-3 sm:grid-cols-[1fr_160px_1fr]">
                <div className="text-right text-lg font-semibold tnum" style={aWins ? { color: A_COL } : undefined}>
                  {r.a != null && Number.isFinite(r.a) ? r.fmt(r.a) : "—"}
                </div>
                <div className="text-center text-xs text-muted">{r.label}</div>
                <div className="text-lg font-semibold tnum" style={bWins ? { color: B_COL } : undefined}>
                  {r.b != null && Number.isFinite(r.b) ? r.fmt(r.b) : "—"}
                </div>
              </div>
            );
          })}
          {textRows.map((r) => (
            <div key={r.label} className="grid grid-cols-[1fr_96px_1fr] items-center gap-2 py-3 sm:grid-cols-[1fr_160px_1fr]">
              <div className="truncate text-right text-sm">{r.a ?? "—"}</div>
              <div className="text-center text-xs text-muted">{r.label}</div>
              <div className="truncate text-sm">{r.b ?? "—"}</div>
            </div>
          ))}
        </div>
      </Section>

      {da.profile.platform === db.profile.platform && (
        <Section
          kicker="Direct encounters"
          title={h2h.length ? `${h2h.length} games between them` : "They haven't met recently"}
          sub={h2h.length ? `From ${da.profile.username}'s recent games.` : undefined}
        >
          {h2h.length > 0 && (
            <>
              <div className="mb-6 flex items-center justify-center gap-10 text-center">
                <Score n={h2h.filter((g) => g.result === "win").length} l={da.profile.username} c={A_COL} />
                <Score n={h2h.filter((g) => g.result === "draw").length} l="draws" c="var(--draw)" />
                <Score n={h2h.filter((g) => g.result === "loss").length} l={db.profile.username} c={B_COL} />
              </div>
              <div className="divide-y divide-line">
                {h2h.slice(0, 12).map((g) => (
                  <GameRow key={g.id} g={g} platform={da.profile.platform} username={da.profile.username} compact />
                ))}
              </div>
            </>
          )}
        </Section>
      )}
    </div>
  );
}

const Score = ({ n, l, c }: { n: number; l: string; c: string }) => (
  <div className="min-w-0">
    <div className="text-4xl font-semibold tnum" style={{ color: c }}>
      {n}
    </div>
    <div className="max-w-[100px] truncate text-xs text-muted">{l}</div>
  </div>
);

function busiestDay(a: Analytics) {
  const totals = a.heat.map((row) => row.reduce((s, c) => s + c.n, 0));
  const i = totals.indexOf(Math.max(...totals));
  return totals[i] ? WEEKDAYS[i] : "—";
}

function Head({ d, a, color, right }: { d: PlayerData; a: Analytics; color: string; right?: boolean }) {
  const p = d.profile;
  return (
    <Link href={`/${p.platform}/${encodeURIComponent(p.username)}`} className={`flex min-w-0 items-center gap-3 ${right ? "flex-row-reverse text-right" : ""}`}>
      <div className="rounded-full p-0.5" style={{ boxShadow: `0 0 0 2px ${color}` }}>
        <Avatar src={p.avatar} name={p.username} size={48} />
      </div>
      <div className="min-w-0">
        <div className={`flex items-center gap-1.5 font-semibold ${right ? "justify-end" : ""}`}>
          <TitleBadge title={p.title} />
          <span className="truncate">{p.username}</span>
          <span>{flagEmoji(p.countryCode)}</span>
        </div>
        <div className="truncate text-xs text-muted">
          {PLATFORM_LABEL[p.platform]} · {a.total.n} games
        </div>
      </div>
    </Link>
  );
}
