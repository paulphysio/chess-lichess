"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Platform, PlayerData, TimeClass } from "@/lib/types";
import { analyze } from "@/lib/analytics";
import { usePlayer } from "@/lib/usePlayer";
import { PLATFORM_LABEL, TIME_CLASS_COLOR, TIME_CLASS_LABEL, countryName, flagEmoji, fmtDate, fmtDuration, fmtNum, signed, timeAgo } from "@/lib/format";
import { isMe, pushRecent, setMe, toggleWatch, useMe, useWatchlist } from "@/lib/storage";
import { Avatar } from "../Avatar";
import { PlatformIcon } from "../PlatformIcon";
import { Sparkline } from "../charts/small";
import { Segmented, TitleBadge, Button } from "../ui";
import { Cap, Check, Eye, Gift, Refresh, Share, Star, StarFill, Swords, Trophy, UserCheck, External } from "../icons";
import { OverviewTab } from "./OverviewTab";
import { OpeningsTab } from "./OpeningsTab";
import { HabitsTab } from "./HabitsTab";
import { GamesTab } from "./GamesTab";

type Tab = "overview" | "openings" | "habits" | "games";
const TABS: { value: Tab; label: string }[] = [
  { value: "overview", label: "Overview" },
  { value: "openings", label: "Openings" },
  { value: "habits", label: "Habits" },
  { value: "games", label: "Games" },
];

export function Profile({ platform, username }: { platform: Platform; username: string }) {
  const { state, refresh } = usePlayer(platform, username);
  useEffect(() => {
    if (state.status === "ready") pushRecent({ platform, username: state.data.profile.username });
  }, [state, platform]);

  if (state.status === "loading") return <ProfileSkeleton platform={platform} username={username} />;
  if (state.status === "error") return <ProfileError platform={platform} username={username} error={state.error} code={state.code} onRetry={refresh} />;
  return <Loaded data={state.data} onRefresh={refresh} />;
}

function Loaded({ data, onRefresh }: { data: PlayerData; onRefresh: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const tab = (TABS.find((t) => t.value === params.get("tab"))?.value ?? "overview") as Tab;
  const setTab = (t: Tab) => router.replace(`${pathname}${t === "overview" ? "" : `?tab=${t}`}`, { scroll: false });
  const [tc, setTc] = useState<string>("all");

  const classes = useMemo(() => {
    const m = new Map<TimeClass, number>();
    for (const g of data.games) m.set(g.timeClass, (m.get(g.timeClass) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [data.games]);
  const games = useMemo(() => (tc === "all" ? data.games : data.games.filter((g) => g.timeClass === tc)), [data.games, tc]);
  const a = useMemo(() => analyze(games), [games]);
  const p = data.profile;

  return (
    <div className="mx-auto max-w-6xl">
      <Hero data={data} onRefresh={onRefresh} />
      <RatingStrip data={data} active={tc} onSelect={setTc} />

      <div className="sticky top-14 z-30 border-b border-line bg-bg/85 px-4 backdrop-blur-xl sm:top-16 sm:px-6">
        <div className="no-scrollbar flex gap-6 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.value}
              onClick={() => setTab(t.value)}
              className={`relative shrink-0 py-3.5 text-sm font-medium transition ${tab === t.value ? "text-text" : "text-muted hover:text-text"}`}
            >
              {t.label}
              {tab === t.value && <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-gold" />}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 sm:px-6">
        {classes.length > 1 && (
          <div className="pt-5">
            <Segmented
              size="sm"
              value={tc}
              onChange={setTc}
              options={[{ value: "all", label: "All", count: data.games.length }, ...classes.map(([k, n]) => ({ value: k as string, label: TIME_CLASS_LABEL[k], count: n }))]}
            />
          </div>
        )}
        <p className="pt-3 text-[length:calc(11px*var(--ts))] text-faint">
          {a.total.n} {tc === "all" ? "" : `${tc} `}games{a.span.from ? ` · ${fmtDate(a.span.from, { month: "short", day: "numeric" })} – ${fmtDate(a.span.to, { month: "short", day: "numeric", year: "numeric" })}` : ""} ·{" "}
          {data.sampleNote}
        </p>

        {a.total.n === 0 ? (
          <div className="py-16 text-center text-sm text-muted">No recent standard games to analyse.</div>
        ) : (
          <div key={tab + tc} className="fade">
            {tab === "overview" && <OverviewTab data={data} a={a} games={games} tc={tc} />}
            {tab === "openings" && <OpeningsTab a={a} games={games} platform={p.platform} username={p.username} />}
            {tab === "habits" && <HabitsTab a={a} games={games} />}
            {tab === "games" && <GamesTab a={a} games={games} platform={p.platform} username={p.username} />}
          </div>
        )}
      </div>
    </div>
  );
}

function Hero({ data, onRefresh }: { data: PlayerData; onRefresh: () => void }) {
  const p = data.profile;
  const me = useMe();
  const watch = useWatchlist();
  const mine = isMe(me, p.platform, p.username);
  const following = watch.some((w) => w.platform === p.platform && w.username.toLowerCase() === p.username.toLowerCase());
  const [copied, setCopied] = useState(false);
  const online = p.lastOnline && Date.now() - p.lastOnline < 10 * 60 * 1000;
  const base = `/${p.platform}/${encodeURIComponent(p.username)}`;

  const facts = [
    p.joined && `Joined ${fmtDate(p.joined, { month: "short", year: "numeric" })}`,
    p.lastOnline && (online ? "Online now" : `Seen ${timeAgo(p.lastOnline)}`),
    p.totalGames && `${fmtNum(p.totalGames)} games`,
    p.followers != null && `${fmtNum(p.followers)} followers`,
    p.playTimeSeconds && `${fmtDuration(p.playTimeSeconds)} played`,
  ].filter(Boolean) as string[];

  return (
    <div className="px-4 pb-6 pt-6 sm:px-6 sm:pt-10">
      <div className="flex items-center gap-4 sm:gap-6">
        <div className="relative">
          <Avatar src={p.avatar} name={p.username} size={72} className="sm:!h-24 sm:!w-24" />
          {online && <span className="absolute bottom-0.5 right-0.5 h-4 w-4 rounded-full border-[3px] border-bg bg-win" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs text-muted">
            <PlatformIcon platform={p.platform} className="h-3.5 w-3.5" />
            {PLATFORM_LABEL[p.platform]}
            {p.countryCode && (
              <>
                <span className="text-faint">·</span>
                <span className="truncate">
                  {flagEmoji(p.countryCode)} {countryName(p.countryCode)}
                </span>
              </>
            )}
          </div>
          <h1 className="mt-1 flex items-center gap-2 text-[length:calc(28px*var(--ts))] font-semibold leading-tight tracking-tight sm:text-5xl">
            <TitleBadge title={p.title} />
            <span className="truncate">{p.username}</span>
          </h1>
          {p.displayName && p.displayName.toLowerCase() !== p.username.toLowerCase() && (
            <div className="truncate font-display text-lg italic text-muted sm:text-xl">{p.displayName}</div>
          )}
        </div>
      </div>

      {facts.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
          {facts.map((f, i) => (
            <span key={f} className={f === "Online now" ? "text-win" : ""}>
              {i > 0 && <span className="mr-3 text-faint">·</span>}
              {f}
            </span>
          ))}
        </div>
      )}

      <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        <button
          onClick={() => setMe(mine ? null : { platform: p.platform, username: p.username })}
          className={`flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-semibold transition active:scale-95 ${mine ? "bg-gold/15 text-gold" : "bg-gold text-black"}`}
        >
          {mine ? <Check className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
          {mine ? "This is you" : "This is me"}
        </button>
        <Pill href={`${base}/coach`} icon={<Cap />}>
          Coach
        </Pill>
        {!mine && (
          <Pill href={`${base}/scout`} icon={<Eye />}>
            Scout
          </Pill>
        )}
        <Pill href={`${base}/recap`} icon={<Gift />}>
          Recap
        </Pill>
        {!mine && (
          <button
            onClick={() => toggleWatch({ platform: p.platform, username: p.username })}
            className={`flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-sm transition active:scale-95 ${following ? "bg-surface-2 text-gold" : "bg-surface text-text"}`}
          >
            {following ? <StarFill className="h-4 w-4" /> : <Star className="h-4 w-4" />}
            {following ? "Following" : "Follow"}
          </button>
        )}
        <Pill href={`/compare?a=${p.platform}:${encodeURIComponent(p.username)}`} icon={<Swords />}>
          Compare
        </Pill>
        <button
          onClick={() => {
            const url = window.location.href.split("?")[0];
            if (navigator.share) navigator.share({ title: `${p.username} · ChessLens`, url }).catch(() => {});
            else
              navigator.clipboard?.writeText(url).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              });
          }}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface text-muted"
          aria-label="Share"
        >
          {copied ? <Check className="h-4 w-4 text-win" /> : <Share className="h-4 w-4" />}
        </button>
        <button onClick={onRefresh} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface text-muted" aria-label="Refresh">
          <Refresh className="h-4 w-4" />
        </button>
        <a href={p.url} target="_blank" rel="noreferrer" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface text-muted" aria-label="Open on site">
          <External className="h-4 w-4" />
        </a>
      </div>
    </div>
  );
}

function Pill({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex h-9 shrink-0 items-center gap-2 rounded-full bg-surface px-4 text-sm transition active:scale-95 hover:bg-surface-2 [&>svg]:h-4 [&>svg]:w-4">
      {icon}
      {children}
    </Link>
  );
}

function RatingStrip({ data, active, onSelect }: { data: PlayerData; active: string; onSelect: (k: string) => void }) {
  const items = data.ratings.filter((r) => r.current != null);
  return (
    <div className="no-scrollbar flex snap-x gap-0 overflow-x-auto border-y border-line">
      {items.map((r) => {
        const isGame = !["puzzle", "puzzle_rush", "tactics"].includes(r.key);
        const sel = active === r.key;
        const color = TIME_CLASS_COLOR[r.key];
        const spark = data.history.find((h) => h.key === r.key)?.points.slice(-50).map((x) => x.rating) ?? [];
        const atPeak = r.best && r.current && r.current >= r.best;
        return (
          <button
            key={r.key}
            disabled={!isGame}
            onClick={() => onSelect(sel ? "all" : r.key)}
            className={`relative min-w-[150px] flex-1 snap-start border-r border-line px-4 py-4 text-left transition last:border-r-0 sm:px-6 sm:py-5 ${sel ? "bg-surface/70" : isGame ? "hover:bg-surface/40" : ""}`}
          >
            {sel && <span className="absolute inset-x-0 top-0 h-0.5" style={{ background: color }} />}
            <div className="flex items-center gap-1.5 text-xs text-muted">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
              {r.label}
              {r.prog != null && r.prog !== 0 && <span className={`ml-auto tnum ${r.prog > 0 ? "text-win" : "text-loss"}`}>{signed(r.prog)}</span>}
            </div>
            <div className="mt-1 text-[length:calc(28px*var(--ts))] font-semibold leading-none tracking-tight tnum sm:text-[length:calc(32px*var(--ts))]">
              {fmtNum(r.current)}
              {r.provisional && <span className="text-base text-muted">?</span>}
            </div>
            <div className="mt-2 flex items-end justify-between gap-2">
              <span className="text-[length:calc(11px*var(--ts))] text-muted">
                {r.best ? (
                  atPeak ? (
                    <span className="text-gold">
                      <Trophy className="mr-0.5 inline h-3 w-3" />
                      at peak
                    </span>
                  ) : (
                    <>peak {r.best}</>
                  )
                ) : r.games ? (
                  `${fmtNum(r.games)} games`
                ) : (
                  ""
                )}
              </span>
              {spark.length > 2 && <Sparkline values={spark} color={color} width={56} height={20} />}
            </div>
          </button>
        );
      })}
    </div>
  );
}

function ProfileSkeleton({ platform, username }: { platform: Platform; username: string }) {
  const STEPS = ["Fetching profile", "Loading ratings", "Downloading recent games", "Crunching the numbers"];
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(STEPS.length - 1, s + 1)), 1600);
    return () => clearInterval(t);
  }, [STEPS.length]);
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
      <div className="flex items-center gap-4">
        <div className="shimmer h-[72px] w-[72px] rounded-full sm:h-24 sm:w-24" />
        <div className="min-w-0">
          <div className="text-[length:calc(28px*var(--ts))] font-semibold tracking-tight sm:text-5xl">{username}</div>
          <div className="mt-2 flex items-center gap-2 text-sm text-muted">
            <span className="relative flex h-2 w-2">
              <span className="absolute h-full w-full animate-ping rounded-full bg-gold opacity-70" />
              <span className="relative h-2 w-2 rounded-full bg-gold" />
            </span>
            {STEPS[step]} from {PLATFORM_LABEL[platform]}…
          </div>
        </div>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-px overflow-hidden sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="shimmer h-24" />
        ))}
      </div>
      <div className="shimmer mt-8 h-72 rounded-xl" />
    </div>
  );
}

function ProfileError({ platform, username, error, code, onRetry }: { platform: Platform; username: string; error: string; code: number; onRetry: () => void }) {
  const other: Platform = platform === "chesscom" ? "lichess" : "chesscom";
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <div className="font-display text-7xl text-gold">♚</div>
      <h1 className="mt-4 font-display text-4xl">{code === 404 ? "Player not found" : "Couldn't load player"}</h1>
      <p className="mt-3 text-muted">
        {code === 404 ? (
          <>
            No <span className="text-text">{username}</span> on {PLATFORM_LABEL[platform]}.
          </>
        ) : (
          error
        )}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {code === 404 ? <Button href={`/${other}/${encodeURIComponent(username)}`}>Try {PLATFORM_LABEL[other]}</Button> : <Button onClick={onRetry}>Try again</Button>}
        <Button href="/search" variant="ghost">
          New search
        </Button>
      </div>
    </div>
  );
}
