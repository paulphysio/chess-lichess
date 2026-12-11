"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Game, Platform, PlayerData, TimeClass } from "@/lib/types";
import { analyze } from "@/lib/analytics";
import { usePlayer } from "@/lib/usePlayer";
import { PLATFORM_LABEL, TIME_CLASS_LABEL, fmtDate } from "@/lib/format";
import { pushRecent } from "../SearchBox";
import { ProfileHeader } from "./ProfileHeader";
import { RatingCards } from "./RatingCards";
import { RatingChart } from "../charts/RatingChart";
import { ColorCard, HabitsSection, Insights, KeyNumbers, OpeningsCard, OpponentsSection, SummaryCard, TerminationCard } from "./Sections";
import { GamesList } from "./GamesList";
import { GameViewer } from "../board/GameViewer";
import { Card, CardHeader } from "../ui";
import { Activity } from "../icons";
import { DashboardSkeleton } from "./Skeleton";

const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "openings", label: "Openings" },
  { id: "habits", label: "Habits" },
  { id: "rivals", label: "Rivals" },
  { id: "games", label: "Games" },
];

export function Dashboard({ platform, username }: { platform: Platform; username: string }) {
  const { state, refresh } = usePlayer(platform, username);

  useEffect(() => {
    if (state.status === "ready") pushRecent({ platform, username: state.data.profile.username });
  }, [state, platform]);

  if (state.status === "loading") return <DashboardSkeleton platform={platform} username={username} />;
  if (state.status === "error") return <ErrorState platform={platform} username={username} error={state.error} code={state.code} onRetry={refresh} />;
  return <Loaded data={state.data} onRefresh={refresh} />;
}

function Loaded({ data, onRefresh }: { data: PlayerData; onRefresh: () => void }) {
  const [tc, setTc] = useState<string>("all");
  const [ratedOnly, setRatedOnly] = useState(false);
  const [viewing, setViewing] = useState<Game | null>(null);
  const [activeSection, setActiveSection] = useState("overview");

  const classes = useMemo(() => {
    const m = new Map<TimeClass, number>();
    for (const g of data.games) m.set(g.timeClass, (m.get(g.timeClass) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [data.games]);

  const games = useMemo(
    () => data.games.filter((g) => (tc === "all" || g.timeClass === tc) && (!ratedOnly || g.rated)),
    [data.games, tc, ratedOnly],
  );
  const a = useMemo(() => analyze(games), [games]);
  const history = tc === "all" ? data.history : data.history.filter((h) => h.key === tc);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((x, y) => x.boundingClientRect.top - y.boundingClientRect.top);
        if (vis[0]) setActiveSection(vis[0].target.id);
      },
      { rootMargin: "-140px 0px -60% 0px" },
    );
    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, []);

  const p = data.profile;
  const chartNote =
    p.platform === "chesscom"
      ? `Chess.com doesn't publish rating history, so this is rebuilt from ${data.sampleNote}.`
      : "Full rating history from Lichess.";

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
      <ProfileHeader data={data} onRefresh={onRefresh} />

      <div className="mt-4">
        <RatingCards data={data} active={tc} onSelect={setTc} />
      </div>

      {/* Sticky filter + section nav */}
      <div className="sticky top-16 z-30 -mx-4 mt-6 border-b border-line bg-bg/80 px-4 backdrop-blur-xl sm:-mx-6 sm:px-6">
        <div className="flex flex-wrap items-center gap-3 py-3">
          <div className="scroll-thin flex max-w-full gap-1 overflow-x-auto rounded-xl bg-surface-2 p-1 text-sm">
            <FilterChip active={tc === "all"} onClick={() => setTc("all")} label="All" count={data.games.length} />
            {classes.map(([k, n]) => (
              <FilterChip key={k} active={tc === k} onClick={() => setTc(k)} label={TIME_CLASS_LABEL[k]} count={n} />
            ))}
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted select-none">
            <span className={`relative h-5 w-9 rounded-full transition ${ratedOnly ? "bg-gold" : "bg-surface-3"}`}>
              <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${ratedOnly ? "left-[18px]" : "left-0.5"}`} />
            </span>
            <input type="checkbox" className="sr-only" checked={ratedOnly} onChange={(e) => setRatedOnly(e.target.checked)} />
            Rated only
          </label>
          <nav className="ml-auto hidden items-center gap-1 text-sm lg:flex">
            {SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className={`rounded-lg px-3 py-1.5 transition ${activeSection === s.id ? "bg-surface-2 text-text" : "text-muted hover:text-text"}`}
              >
                {s.label}
              </a>
            ))}
          </nav>
        </div>
      </div>

      <p className="mt-4 text-xs text-faint">
        Analysing {a.total.n} {tc === "all" ? "" : TIME_CLASS_LABEL[tc as TimeClass].toLowerCase() + " "}games
        {a.span.from ? ` from ${fmtDate(a.span.from)} to ${fmtDate(a.span.to)}` : ""} · sample: {data.sampleNote} on {PLATFORM_LABEL[p.platform]}.
      </p>

      {a.total.n === 0 ? (
        <Card className="mt-4">
          <div className="py-10 text-center text-sm text-muted">No recent standard games to analyse for this filter.</div>
        </Card>
      ) : (
        <>
          <section id="overview" className="scroll-mt-36 pt-4">
            <div className="grid gap-4 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader icon={<Activity />} title="Rating history" subtitle="Hover for details · click legend to toggle" />
                <RatingChart key={tc} series={history} note={chartNote} />
              </Card>
              <SummaryCard a={a} />
            </div>
            <div className="mt-4">
              <KeyNumbers a={a} />
            </div>
            <div className="mt-4">
              <Insights a={a} />
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <ColorCard a={a} />
              <TerminationCard a={a} />
            </div>
          </section>

          <section id="openings" className="scroll-mt-36 pt-10">
            <SectionTitle kicker="02" title="Openings" />
            <OpeningsCard a={a} onOpen={setViewing} />
          </section>

          <section id="habits" className="scroll-mt-36 pt-10">
            <SectionTitle kicker="03" title="Habits & tendencies" />
            <HabitsSection a={a} />
          </section>

          <section id="rivals" className="scroll-mt-36 pt-10">
            <SectionTitle kicker="04" title="Rivals" />
            <OpponentsSection a={a} platform={p.platform} onOpen={setViewing} />
          </section>

          <section id="games" className="scroll-mt-36 pt-10">
            <SectionTitle kicker="05" title="Game log" />
            <GamesList games={games} onOpen={setViewing} />
          </section>
        </>
      )}

      {viewing && <GameViewer game={viewing} player={p.username} onClose={() => setViewing(null)} />}
    </div>
  );
}

function SectionTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="mb-4 flex items-baseline gap-3">
      <span className="font-mono text-xs text-gold">{kicker}</span>
      <h2 className="font-display text-3xl tracking-tight">{title}</h2>
    </div>
  );
}

function FilterChip({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count: number }) {
  return (
    <button
      onClick={onClick}
      className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${active ? "bg-surface text-text shadow" : "text-muted hover:text-text"}`}
    >
      {label}
      <span className={`text-[10px] tnum ${active ? "text-gold" : "text-faint"}`}>{count}</span>
    </button>
  );
}

function ErrorState({ platform, username, error, code, onRetry }: { platform: Platform; username: string; error: string; code: number; onRetry: () => void }) {
  const other: Platform = platform === "chesscom" ? "lichess" : "chesscom";
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <div className="mx-auto mb-6 grid h-16 w-16 place-items-center rounded-2xl border border-line bg-surface text-3xl">♚</div>
      <h1 className="font-display text-4xl">{code === 404 ? "Player not found" : "Couldn't load player"}</h1>
      <p className="mt-3 text-muted">
        {code === 404 ? (
          <>
            We couldn&apos;t find <span className="text-text">{username}</span> on {PLATFORM_LABEL[platform]}.
          </>
        ) : (
          error
        )}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {code === 404 ? (
          <Link href={`/${other}/${encodeURIComponent(username)}`} className="rounded-xl bg-gold px-5 py-2.5 text-sm font-semibold text-black">
            Try {PLATFORM_LABEL[other]} instead
          </Link>
        ) : (
          <button onClick={onRetry} className="rounded-xl bg-gold px-5 py-2.5 text-sm font-semibold text-black">
            Try again
          </button>
        )}
        <Link href="/" className="rounded-xl border border-line-strong px-5 py-2.5 text-sm">
          New search
        </Link>
      </div>
    </div>
  );
}
