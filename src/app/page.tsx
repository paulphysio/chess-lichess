import Link from "next/link";
import { SearchBox } from "@/components/SearchBox";
import { PlatformIcon } from "@/components/PlatformIcon";
import { HeroBoard } from "@/components/board/HeroBoard";
import { Activity, Book, Calendar, Sparkles, Swords, Target } from "@/components/icons";
import type { Platform } from "@/lib/types";

const FEATURED: { platform: Platform; username: string; note: string }[] = [
  { platform: "chesscom", username: "Hikaru", note: "Speed king" },
  { platform: "chesscom", username: "MagnusCarlsen", note: "World #1" },
  { platform: "lichess", username: "DrNykterstein", note: "Magnus on Lichess" },
  { platform: "chesscom", username: "GothamChess", note: "Streamer" },
  { platform: "lichess", username: "penguingm1", note: "Bullet legend" },
  { platform: "chesscom", username: "FabianoCaruana", note: "Super-GM" },
];

const FEATURES = [
  { icon: <Activity />, title: "Rating history", body: "Every time control on one interactive chart, with peaks, ranges and hover-to-inspect." },
  { icon: <Book />, title: "Opening repertoire", body: "Your openings grouped by family and color, with variations and scores that expose leaks." },
  { icon: <Calendar />, title: "Habits heatmaps", body: "An activity calendar and a day-by-hour grid show when you play — and when you play well." },
  { icon: <Sparkles />, title: "Automatic insights", body: "Clock trouble, giant-killing, best hours, weak lines: patterns surfaced in plain language." },
  { icon: <Target />, title: "Game replayer", body: "Click any game to step through it on a board, with keyboard controls and autoplay." },
  { icon: <Swords />, title: "Head-to-head", body: "Compare any two players across platforms, side by side, stat by stat." },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6">
      <section className="grid items-center gap-12 pb-16 pt-14 lg:grid-cols-[1.1fr_0.9fr] lg:pt-24">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-3 py-1 text-xs text-muted">
            <span className="flex items-center gap-1">
              <PlatformIcon platform="chesscom" className="h-3.5 w-3.5" />
              <PlatformIcon platform="lichess" className="h-3.5 w-3.5" />
            </span>
            Chess.com + Lichess, one lens
          </div>
          <h1 className="mt-6 font-display text-5xl leading-[1.02] tracking-tight sm:text-7xl">
            Every move,
            <br />
            <span className="gold-text italic">measured.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            Turn any username into a deep, beautiful breakdown of how they really play — ratings, openings, habits, rivals and every game, ready to replay.
          </p>
          <div className="mt-9 max-w-2xl">
            <SearchBox autoFocus />
          </div>
          <div className="mt-6">
            <div className="eyebrow mb-3">Try a famous player</div>
            <div className="flex flex-wrap gap-2">
              {FEATURED.map((f) => (
                <Link
                  key={`${f.platform}-${f.username}`}
                  href={`/${f.platform}/${f.username}`}
                  className="group flex items-center gap-2 rounded-full border border-line bg-surface/60 py-1.5 pl-2 pr-3 text-sm transition hover:border-gold/40 hover:bg-surface-2"
                >
                  <PlatformIcon platform={f.platform} className="h-4 w-4" />
                  <span className="font-medium">{f.username}</span>
                  <span className="hidden text-xs text-faint sm:inline">{f.note}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[460px]">
          <HeroBoard />
        </div>
      </section>

      <section className="border-t border-line py-16">
        <div className="mb-10 max-w-2xl">
          <div className="font-mono text-xs text-gold">What you get</div>
          <h2 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">More than a rating number.</h2>
        </div>
        <div className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="group bg-surface p-6 transition hover:bg-surface-2">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-surface-3 text-gold transition group-hover:scale-110 [&>svg]:h-5 [&>svg]:w-5">{f.icon}</div>
              <h3 className="mt-5 font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{f.body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
