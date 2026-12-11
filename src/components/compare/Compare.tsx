"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Game, Platform, PlayerData } from "@/lib/types";
import { analyze, score, type Analytics, WEEKDAYS } from "@/lib/analytics";
import { usePlayer } from "@/lib/usePlayer";
import { PLATFORM_LABEL, TIME_CLASS_COLOR, flagEmoji, fmtNum, fmtPct } from "@/lib/format";
import { PlatformToggle } from "../SearchBox";
import { Avatar } from "../dashboard/ProfileHeader";
import { Card, CardHeader, ResultDot, TitleBadge } from "../ui";
import { ArrowRight, Swords } from "../icons";
import { GameViewer } from "../board/GameViewer";
import { Donut } from "../charts/small";

interface Who {
  platform: Platform;
  username: string;
}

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
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-10 sm:px-6">
      <div className="mb-8 text-center">
        <div className="font-mono text-xs text-gold">Head-to-head</div>
        <h1 className="mt-2 font-display text-5xl tracking-tight">Compare players</h1>
        <p className="mt-3 text-muted">Across Chess.com and Lichess, side by side.</p>
      </div>
      <div className="grid items-start gap-4 md:grid-cols-[1fr_auto_1fr]">
        <PlayerInput value={a} onSubmit={(w) => set("a", w)} />
        <div className="hidden h-[52px] place-items-center md:grid">
          <span className="grid h-10 w-10 place-items-center rounded-full border border-line-strong bg-surface font-display text-lg italic text-gold">vs</span>
        </div>
        <PlayerInput value={b} onSubmit={(w) => set("b", w)} />
      </div>
      {a && b ? <Loaded a={a} b={b} /> : <div className="mt-16 text-center text-sm text-faint">Pick two players to compare.</div>}
    </div>
  );
}

function PlayerInput({ value, onSubmit }: { value: Who | null; onSubmit: (w: Who) => void }) {
  const [platform, setPlatform] = useState<Platform>(value?.platform ?? "chesscom");
  const [q, setQ] = useState(value?.username ?? "");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim()) onSubmit({ platform, username: q.trim() });
      }}
      className="flex items-center gap-2 rounded-2xl border border-line-strong bg-surface p-1.5 focus-within:border-gold/50"
    >
      <PlatformToggle value={platform} onChange={setPlatform} size="sm" />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Username" className="h-10 min-w-0 flex-1 bg-transparent px-2 text-sm outline-none placeholder:text-faint" />
      <button className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold text-black" aria-label="Load">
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
      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <div className="card shimmer h-48" />
        <div className="card shimmer h-48" />
      </div>
    );
  const err = [A.state, B.state].find((s) => s.status === "error");
  if (err && err.status === "error") return <div className="mt-12 text-center text-loss">{err.error}</div>;
  if (A.state.status !== "ready" || B.state.status !== "ready") return null;
  return <Comparison da={A.state.data} db={B.state.data} />;
}

function Comparison({ da, db }: { da: PlayerData; db: PlayerData }) {
  const aa = useMemo(() => analyze(da.games), [da.games]);
  const ab = useMemo(() => analyze(db.games), [db.games]);
  const [viewing, setViewing] = useState<Game | null>(null);

  const h2h = useMemo(() => {
    if (da.profile.platform !== db.profile.platform) return [];
    const nb = db.profile.username.toLowerCase();
    return da.games.filter((g) => g.opponent.username.toLowerCase() === nb);
  }, [da, db]);

  const keys = ["bullet", "blitz", "rapid", "daily", "classical"] as const;
  const ratingRows = keys
    .map((k) => ({ k, a: da.ratings.find((r) => r.key === k), b: db.ratings.find((r) => r.key === k) }))
    .filter((r) => r.a || r.b);

  const rows: { label: string; a: number | undefined; b: number | undefined; fmt: (n: number) => string; neutral?: boolean }[] = [
    { label: "Score", a: score(aa.total), b: score(ab.total), fmt: (n) => fmtPct(n) },
    { label: "Score as White", a: score(aa.byColor.white), b: score(ab.byColor.white), fmt: (n) => fmtPct(n) },
    { label: "Score as Black", a: score(aa.byColor.black), b: score(ab.byColor.black), fmt: (n) => fmtPct(n) },
    { label: "Performance rating", a: aa.performance, b: ab.performance, fmt: fmtNum },
    { label: "Average opponent", a: aa.avgOpponent || undefined, b: ab.avgOpponent || undefined, fmt: fmtNum },
    { label: "Avg accuracy", a: aa.accuracy.avg, b: ab.accuracy.avg, fmt: (n) => `${n.toFixed(1)}%` },
    { label: "Longest win streak", a: aa.streaks.longestWin, b: ab.streaks.longestWin, fmt: fmtNum },
    { label: "Avg game length (moves)", a: aa.avgMoves, b: ab.avgMoves, fmt: fmtNum, neutral: true },
    { label: "Games / active day", a: aa.total.n / Math.max(1, aa.days.size), b: ab.total.n / Math.max(1, ab.days.size), fmt: (n) => n.toFixed(1), neutral: true },
  ];

  return (
    <div className="mt-8 space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <PlayerCard d={da} a={aa} accent="#e6b450" />
        <PlayerCard d={db} a={ab} accent="#60a5fa" />
      </div>

      {ratingRows.length > 0 && (
        <Card>
          <CardHeader title="Ratings" subtitle={da.profile.platform !== db.profile.platform ? "Different platforms use different rating pools — compare with care." : "Current rating by time control"} />
          <div className="space-y-4">
            {ratingRows.map(({ k, a, b }) => {
              const max = Math.max(a?.current ?? 0, b?.current ?? 0, 1);
              const min = Math.min(a?.current ?? max, b?.current ?? max) * 0.8;
              const w = (v?: number) => (v ? `${Math.max(6, ((v - min) / (max - min || 1)) * 100)}%` : "0%");
              return (
                <div key={k} className="grid grid-cols-[1fr_80px_1fr] items-center gap-3">
                  <div className="flex items-center justify-end gap-3">
                    <span className={`text-sm font-semibold tnum ${a && b && (a.current ?? 0) > (b.current ?? 0) ? "text-gold" : ""}`}>{fmtNum(a?.current)}</span>
                    <div className="h-2.5 w-full max-w-[260px] overflow-hidden rounded-full bg-surface-3">
                      <div className="ml-auto h-full rounded-full bg-[#e6b450] transition-[width] duration-700" style={{ width: w(a?.current) }} />
                    </div>
                  </div>
                  <div className="text-center text-xs capitalize" style={{ color: TIME_CLASS_COLOR[k] }}>
                    {k}
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-2.5 w-full max-w-[260px] overflow-hidden rounded-full bg-surface-3">
                      <div className="h-full rounded-full bg-[#60a5fa] transition-[width] duration-700" style={{ width: w(b?.current) }} />
                    </div>
                    <span className={`text-sm font-semibold tnum ${a && b && (b.current ?? 0) > (a.current ?? 0) ? "text-[#60a5fa]" : ""}`}>{fmtNum(b?.current)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <Card>
        <CardHeader title="Tale of the tape" subtitle="From each player's recent game sample" />
        <div className="divide-y divide-line">
          {rows.map((r) => {
            const both = r.a != null && r.b != null && Number.isFinite(r.a) && Number.isFinite(r.b);
            const aWins = both && !r.neutral && r.a! > r.b!;
            const bWins = both && !r.neutral && r.b! > r.a!;
            return (
              <div key={r.label} className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 py-3">
                <div className={`text-right text-lg font-semibold tnum ${aWins ? "text-gold" : ""}`}>{r.a != null && Number.isFinite(r.a) ? r.fmt(r.a) : "—"}</div>
                <div className="w-44 text-center text-xs text-muted">{r.label}</div>
                <div className={`text-lg font-semibold tnum ${bWins ? "text-[#60a5fa]" : ""}`}>{r.b != null && Number.isFinite(r.b) ? r.fmt(r.b) : "—"}</div>
              </div>
            );
          })}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 py-3">
            <div className="truncate text-right text-sm">{aa.openings.filter((o) => o.color === "white")[0]?.family ?? "—"}</div>
            <div className="w-44 text-center text-xs text-muted">Favourite as White</div>
            <div className="truncate text-sm">{ab.openings.filter((o) => o.color === "white")[0]?.family ?? "—"}</div>
          </div>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 py-3">
            <div className="truncate text-right text-sm">{aa.openings.filter((o) => o.color === "black")[0]?.family ?? "—"}</div>
            <div className="w-44 text-center text-xs text-muted">Favourite as Black</div>
            <div className="truncate text-sm">{ab.openings.filter((o) => o.color === "black")[0]?.family ?? "—"}</div>
          </div>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 py-3">
            <div className="text-right text-sm">{busiestDay(aa)}</div>
            <div className="w-44 text-center text-xs text-muted">Busiest day</div>
            <div className="text-sm">{busiestDay(ab)}</div>
          </div>
        </div>
      </Card>

      {da.profile.platform === db.profile.platform && (
        <Card>
          <CardHeader
            icon={<Swords />}
            title="Direct encounters"
            subtitle={h2h.length ? `${h2h.length} games between them in ${da.profile.username}'s recent sample` : "No games between these two in the recent sample"}
          />
          {h2h.length > 0 && (
            <>
              <div className="mb-5 flex items-center justify-center gap-8 text-center">
                <div>
                  <div className="text-3xl font-semibold text-gold tnum">{h2h.filter((g) => g.result === "win").length}</div>
                  <div className="text-xs text-muted">{da.profile.username}</div>
                </div>
                <div>
                  <div className="text-3xl font-semibold text-draw tnum">{h2h.filter((g) => g.result === "draw").length}</div>
                  <div className="text-xs text-muted">draws</div>
                </div>
                <div>
                  <div className="text-3xl font-semibold text-[#60a5fa] tnum">{h2h.filter((g) => g.result === "loss").length}</div>
                  <div className="text-xs text-muted">{db.profile.username}</div>
                </div>
              </div>
              <div className="-mx-2">
                {h2h.slice(0, 12).map((g) => (
                  <button key={g.id} onClick={() => setViewing(g)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-surface-2">
                    <ResultDot result={g.result} />
                    <span className="truncate text-muted">{g.opening.name}</span>
                    <span className="ml-auto shrink-0 text-xs capitalize text-faint">{g.timeClass}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </Card>
      )}
      {viewing && <GameViewer game={viewing} player={da.profile.username} onClose={() => setViewing(null)} />}
    </div>
  );
}

function busiestDay(a: Analytics) {
  const totals = a.heat.map((row) => row.reduce((s, c) => s + c.n, 0));
  const i = totals.indexOf(Math.max(...totals));
  return totals[i] ? WEEKDAYS[i] : "—";
}

function PlayerCard({ d, a, accent }: { d: PlayerData; a: Analytics; accent: string }) {
  const p = d.profile;
  return (
    <a href={`/${p.platform}/${encodeURIComponent(p.username)}`} className="card card-hover relative flex items-center gap-5 overflow-hidden p-5">
      <div className="absolute inset-x-0 top-0 h-0.5" style={{ background: accent }} />
      <Avatar src={p.avatar} name={p.username} size={64} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-lg font-semibold">
          <TitleBadge title={p.title} />
          <span className="truncate">{p.username}</span>
          <span>{flagEmoji(p.countryCode)}</span>
        </div>
        <div className="text-xs text-muted">{PLATFORM_LABEL[p.platform]} · {a.total.n} games sampled</div>
      </div>
      <Donut rec={a.total} size={84} label="score" />
    </a>
  );
}
