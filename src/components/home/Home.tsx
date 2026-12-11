"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { Me } from "@/lib/storage";
import { setMe, useMe, usePuzzles, useWatchlist } from "@/lib/storage";
import { useHydrated } from "@/lib/useHydrated";
import { usePlayer } from "@/lib/usePlayer";
import { cachedReview } from "@/lib/coach";
import { TIME_CLASS_COLOR, TIME_CLASS_LABEL, PLATFORM_LABEL, timeAgo, signed } from "@/lib/format";
import type { Game, TimeClass } from "@/lib/types";
import { HeroBoard } from "../board/HeroBoard";
import { SetMeForm } from "../me/SetMe";
import { Avatar } from "../Avatar";
import { GameRow, gameHref } from "../GameRow";
import { Button, ResultDot, Section, TitleBadge } from "../ui";
import { ArrowRight, Book, ChevronRight, Gift, Sparkles, Target, Trophy, Zap } from "../icons";
import { LEGEND_GAMES, legendOf } from "@/lib/legends";
import { PlatformIcon } from "../PlatformIcon";
import { Board } from "../board/Board";
import { buildPlies } from "@/lib/replay";

export function Home() {
  const me = useMe();
  const hydrated = useHydrated();
  if (!hydrated) return <div className="min-h-[70vh]" />;
  return me ? <Hub me={me} /> : <Welcome />;
}

/* ---------------- First visit ---------------- */

const STEPS = [
  { title: "Save your username", body: "Chess.com or Lichess. No sign-up — it stays on this device." },
  { title: "Play, then come back", body: "Every game gets a full engine review: accuracy, brilliant moves and what you should have played." },
  { title: "Train what went wrong", body: "Your mistakes become puzzles, and a coach builds your plan — openings, middlegames, endgames." },
];

/** A legend game that changes every day. */
function legendOfTheDay() {
  const day = Math.floor(Date.now() / 86400000);
  return LEGEND_GAMES[day % LEGEND_GAMES.length];
}

function Welcome() {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="grid items-center gap-10 pt-10 sm:pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pt-24">
        <div className="rise">
          <div className="kicker">Chess.com · Lichess</div>
          <h1 className="mt-3 font-display text-[length:calc(46px*var(--ts))] leading-[0.98] tracking-tight sm:text-7xl">
            Play a game.
            <br />
            <span className="gold-text italic">Learn why</span> you won or lost.
          </h1>
          <p className="mt-5 max-w-lg text-[length:calc(17px*var(--ts))] leading-relaxed text-muted">
            Save your username once. After every game, come back for a full engine review, your brilliant moves, and a coach that turns your mistakes into a training plan.
          </p>
          <div className="mt-8 max-w-lg">
            <SetMeForm cta="This is me" />
            <p className="mt-3 text-xs text-faint">
              Saved on this device. No sign-up. Just browsing?{" "}
              <Link href="/search" className="text-muted underline underline-offset-2">
                Look someone up
              </Link>
              .
            </p>
          </div>
        </div>
        <div className="mx-auto w-full max-w-[420px] lg:max-w-none">
          <HeroBoard />
        </div>
      </div>

      <section className="mt-16 border-t border-line pt-10">
        <div className="kicker">How it works</div>
        <ol className="mt-6 grid gap-8 sm:grid-cols-3">
          {STEPS.map((st, i) => (
            <li key={st.title} className="rise flex gap-4" style={{ animationDelay: `${i * 80}ms` }}>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-gold/40 font-display text-lg italic text-gold">{i + 1}</span>
              <div>
                <div className="font-semibold">{st.title}</div>
                <p className="mt-1 text-sm leading-relaxed text-muted">{st.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <LegendTeaser />

      <div className="py-16 text-center">
        <div className="text-sm text-muted">Try it on a famous player</div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {[
            ["chesscom", "Hikaru"],
            ["chesscom", "MagnusCarlsen"],
            ["lichess", "DrNykterstein"],
            ["chesscom", "GothamChess"],
          ].map(([p, u]) => (
            <Link key={u} href={`/${p}/${u}`} className="flex items-center gap-2 rounded-full bg-surface px-4 py-2 text-sm transition hover:bg-surface-2">
              <PlatformIcon platform={p as Me["platform"]} className="h-3.5 w-3.5" />
              {u}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Personal hub ---------------- */

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Late night" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function Hub({ me }: { me: Me }) {
  const { state, refresh } = usePlayer(me.platform, me.username, { lite: true });
  const owner = `${me.platform}:${me.username.toLowerCase()}`;
  const puzzles = usePuzzles(owner);
  const due = puzzles.filter((p) => p.due <= Date.now()).length;
  const data = state.status === "ready" ? state.data : null;
  const last = data?.games[0];
  const lastReview = last ? cachedReview(me.platform, last) : null;
  const base = `/${me.platform}/${encodeURIComponent(me.username)}`;

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6">
      <header className="flex items-center gap-4 pt-8 sm:pt-12">
        {data ? <Avatar src={data.profile.avatar} name={me.username} size={52} /> : <div className="shimmer h-[52px] w-[52px] rounded-full" />}
        <div className="min-w-0 flex-1">
          <div className="text-sm text-muted">{greeting()},</div>
          <Link href={base} className="flex items-center gap-2 truncate font-display text-[length:calc(32px*var(--ts))] leading-tight tracking-tight">
            {data?.profile.title && <TitleBadge title={data.profile.title} />}
            {data?.profile.username ?? me.username}
          </Link>
        </div>
        <button onClick={refresh} className="shrink-0 rounded-full bg-surface px-3 py-1.5 text-xs text-muted">
          Refresh
        </button>
      </header>

      <CoachNote me={me} last={last} reviewed={!!lastReview} due={due} loading={state.status === "loading"} />

      {data && (
        <div className="no-scrollbar -mx-4 mt-8 flex divide-x divide-line overflow-x-auto px-4">
          {data.ratings
            .filter((r) => r.current && ["bullet", "blitz", "rapid", "daily", "classical"].includes(r.key))
            .map((r) => (
              <Link key={r.key} href={base} className="shrink-0 px-5 first:pl-0">
                <div className="flex items-center gap-1.5 text-[length:calc(11px*var(--ts))] uppercase tracking-wider text-muted">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: TIME_CLASS_COLOR[r.key as TimeClass] }} />
                  {TIME_CLASS_LABEL[r.key as TimeClass]}
                </div>
                <div className="mt-0.5 text-2xl font-semibold tnum">{r.current}</div>
              </Link>
            ))}
        </div>
      )}

      {/* Last game */}
      <section className="mt-8 border-t border-line pt-8">
        <div className="kicker">Your last game</div>
        {state.status === "loading" && <div className="shimmer mt-4 h-48 rounded-xl" />}
        {state.status === "error" && (
          <div className="mt-4 text-sm text-muted">
            {state.error}{" "}
            <button className="underline" onClick={() => setMe(null)}>
              Change account
            </button>
          </div>
        )}
        {data && !last && <p className="mt-4 text-sm text-muted">No recent games found. Play one and come back!</p>}
        {data && last && <LastGame me={me} game={last} reviewed={!!lastReview} acc={lastReview ? (last.color === "white" ? lastReview.white.acc : lastReview.black.acc) : undefined} />}
      </section>

      {/* The path: one clear order of things to do */}
      <section className="mt-10">
        <div className="kicker">Your path</div>
        <ol className="mt-3 divide-y divide-line border-y border-line">
          <Step n={1} href="/games" icon={<Zap />} title="Review your games" sub={lastReview ? "Last game reviewed" : "Find out why you won or lost"} done={!!lastReview} />
          <Step n={2} href="/train" icon={<Target />} title="Fix your mistakes" sub={due ? `${due} puzzle${due > 1 ? "s" : ""} waiting` : puzzles.length ? "All caught up today" : "Built from your reviewed games"} done={puzzles.length > 0 && !due} hot={due > 0} />
          <Step n={3} href="/train?tab=openings" icon={<Book />} title="Learn the plans" sub="Openings, middlegames and endgames — with a coach" />
          <Step n={4} href="/legends" icon={<Trophy />} title="Think like a legend" sub="Guess the moves of Tal, Fischer, Kasparov…" />
        </ol>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <Link href="/coach" className="text-muted underline-offset-4 hover:text-text hover:underline">
            Your coaching report →
          </Link>
          <Link href={`${base}/recap`} className="inline-flex items-center gap-1.5 text-muted underline-offset-4 hover:text-text hover:underline">
            <Gift className="h-3.5 w-3.5" /> Your chess, wrapped
          </Link>
        </div>
      </section>

      {data && data.games.length > 1 && (
        <Section kicker="Recent" title="Games" right={<Button href="/games" variant="quiet" size="sm">See all <ChevronRight className="h-3.5 w-3.5" /></Button>}>
          <div className="divide-y divide-line">
            {data.games.slice(1, 8).map((g) => (
              <GameRow key={g.id} g={g} platform={me.platform} username={me.username} compact />
            ))}
          </div>
        </Section>
      )}

      <Watchlist />

      <div className="py-10 text-center text-xs text-faint">
        Signed in as {me.username} on {PLATFORM_LABEL[me.platform]} ·{" "}
        <button className="underline underline-offset-2" onClick={() => setMe(null)}>
          switch account
        </button>
      </div>
    </div>
  );
}

function Step({ n, href, icon, title, sub, done, hot }: { n: number; href: string; icon: React.ReactNode; title: string; sub: string; done?: boolean; hot?: boolean }) {
  return (
    <li>
      <Link href={href} className="group flex items-center gap-4 py-4">
        <span
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-display text-lg italic transition ${
            done ? "bg-win/15 text-win" : hot ? "bg-gold text-black" : "border border-line-strong text-gold"
          }`}
        >
          {done ? "✓" : n}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 font-semibold">
            {title}
            <span className="text-faint [&>svg]:h-3.5 [&>svg]:w-3.5">{icon}</span>
          </div>
          <div className={`truncate text-xs ${hot ? "text-gold" : "text-muted"}`}>{sub}</div>
        </div>
        <ChevronRight className="h-4 w-4 text-faint transition group-hover:translate-x-0.5" />
      </Link>
    </li>
  );
}

/** One sentence from the coach: the single most useful thing to do right now. */
function CoachNote({ me, last, reviewed, due, loading }: { me: Me; last?: Game; reviewed: boolean; due: number; loading: boolean }) {
  const lg = legendOfTheDay();
  let text: React.ReactNode;
  let cta: { href: string; label: string };
  if (loading) return <div className="shimmer mt-8 h-24 rounded-2xl" />;
  if (last && !reviewed) {
    text = (
      <>
        Your game against <span className="text-text">{last.opponent.username}</span> hasn&apos;t been reviewed yet. Let&apos;s see what really happened.
      </>
    );
    cta = { href: gameHref(me.platform, me.username, last), label: "Review it now" };
  } else if (due) {
    text = (
      <>
        You have <span className="text-text">{due} mistake{due > 1 ? "s" : ""}</span> from your own games ready to fix. A few minutes now saves you points later.
      </>
    );
    cta = { href: "/train", label: "Fix them" };
  } else {
    text = (
      <>
        You&apos;re up to date. Today&apos;s legend: play as <span className="text-text">{legendOf(lg.legend).name}</span> in <span className="italic text-text">{lg.title}</span> and see how many moves you can find.
      </>
    );
    cta = { href: `/legends/${lg.id}`, label: "Play as " + legendOf(lg.legend).name.split(" ").pop() };
  }
  return (
    <div className="rise relative mt-8 overflow-hidden rounded-2xl border border-line bg-[linear-gradient(135deg,rgb(232_180_79/0.10),transparent_55%)] p-5">
      <div className="flex items-center gap-2 text-xs text-gold">
        <span className="relative grid h-5 w-5 place-items-center">
          <span className="absolute inset-0 animate-ping rounded-full bg-gold/25" />
          <Sparkles className="relative h-3.5 w-3.5" />
        </span>
        Your coach
      </div>
      <p className="mt-2 max-w-xl text-[length:calc(17px*var(--ts))] leading-relaxed text-muted">{text}</p>
      <div className="mt-4">
        <Button href={cta.href}>
          {cta.label} <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function LegendTeaser() {
  const lg = legendOfTheDay();
  return (
    <section className="mt-14 border-t border-line pt-10">
      <div className="kicker">Or start with the greats</div>
      <Link href="/legends" className="group mt-4 flex items-center gap-4">
        <Trophy className="h-6 w-6 shrink-0 text-gold" />
        <div className="min-w-0 flex-1">
          <div className="font-display text-2xl tracking-tight">Play as Tal, Fischer, Kasparov…</div>
          <div className="text-sm text-muted">
            Today: <span className="italic">{lg.title}</span> — guess every move {legendOf(lg.legend).name} played.
          </div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-faint transition group-hover:translate-x-0.5" />
      </Link>
    </section>
  );
}

function LastGame({ me, game, reviewed, acc }: { me: Me; game: Game; reviewed: boolean; acc?: number }) {
  const final = useMemo(() => {
    try {
      const { start, plies } = buildPlies(game.moves, game.initialFen);
      const l = plies[plies.length - 1];
      return { fen: l?.fen ?? start, last: l ? { from: l.from, to: l.to } : undefined };
    } catch {
      return null;
    }
  }, [game]);
  const verb = game.result === "win" ? "You beat" : game.result === "loss" ? "You lost to" : "You drew with";
  return (
    <div className="mt-5 grid gap-6 sm:grid-cols-[220px_1fr] sm:items-center">
      {final && (
        <Link href={gameHref(me.platform, me.username, game)} className="mx-auto block w-full max-w-[260px] sm:max-w-none">
          <Board fen={final.fen} orientation={game.color} lastMove={final.last} id="last-game" />
        </Link>
      )}
      <div>
        <div className="flex items-center gap-2">
          <ResultDot result={game.result} />
          <span className="text-sm text-muted">{timeAgo(game.endTime)}</span>
          {game.ratingDiff != null && (
            <span className={`text-sm font-semibold tnum ${game.ratingDiff > 0 ? "text-win" : game.ratingDiff < 0 ? "text-loss" : "text-muted"}`}>{signed(game.ratingDiff)}</span>
          )}
        </div>
        <div className="mt-2 font-display text-[length:calc(28px*var(--ts))] leading-tight tracking-tight">
          {verb} <span className="italic">{game.opponent.username}</span>
          {game.opponent.rating && <span className="ml-2 align-middle font-sans text-base text-muted tnum">{game.opponent.rating}</span>}
        </div>
        <div className="mt-1 text-sm text-muted">
          {game.opening.name} · {Math.ceil(game.moves.length / 2)} moves · {game.termination}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button href={gameHref(me.platform, me.username, game)} size="lg">
            {reviewed ? "Open review" : "Review this game"} <ArrowRight className="h-4 w-4" />
          </Button>
          {acc != null && (
            <span className="text-sm text-muted">
              Accuracy <span className="font-semibold text-gold tnum">{acc.toFixed(1)}</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function Watchlist() {
  const list = useWatchlist();
  if (!list.length) return null;
  return (
    <Section kicker="Following" title="Watchlist">
      <div className="divide-y divide-line">
        {list.slice(0, 12).map((p) => (
          <WatchRow key={`${p.platform}:${p.username}`} p={p} />
        ))}
      </div>
    </Section>
  );
}

export function WatchRow({ p }: { p: Me }) {
  const { state } = usePlayer(p.platform, p.username, { lite: true });
  const d = state.status === "ready" ? state.data : null;
  const main = d?.ratings.filter((r) => r.current && ["bullet", "blitz", "rapid"].includes(r.key)).sort((a, b) => (b.games ?? 0) - (a.games ?? 0))[0];
  const g = d?.games[0];
  return (
    <Link href={`/${p.platform}/${encodeURIComponent(p.username)}`} className="flex items-center gap-3 py-3">
      <Avatar src={d?.profile.avatar} name={p.username} size={36} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 font-medium">
          <TitleBadge title={d?.profile.title} />
          <span className="truncate">{d?.profile.username ?? p.username}</span>
          <PlatformIcon platform={p.platform} className="h-3 w-3 text-faint" />
        </div>
        <div className="truncate text-xs text-muted">{g ? `${g.result === "win" ? "Won" : g.result === "loss" ? "Lost" : "Drew"} vs ${g.opponent.username} · ${timeAgo(g.endTime)}` : state.status === "loading" ? "…" : ""}</div>
      </div>
      {main && (
        <div className="text-right">
          <div className="font-semibold tnum">{main.current}</div>
          <div className="text-[length:calc(11px*var(--ts))] text-muted">{TIME_CLASS_LABEL[main.key as TimeClass]}</div>
        </div>
      )}
    </Link>
  );
}
