"use client";

import Link from "next/link";
import type { Game, Platform } from "@/lib/types";
import { fmtTimeControl, signed, timeAgo } from "@/lib/format";
import { cachedReview } from "@/lib/coach";
import { ResultDot, TitleBadge } from "./ui";
import { ChevronRight } from "./icons";

export function gameHref(platform: Platform, username: string, g: Game) {
  return `/${platform}/${encodeURIComponent(username)}/game/${encodeURIComponent(g.id)}`;
}

export function GameRow({ g, platform, username, compact }: { g: Game; platform: Platform; username: string; compact?: boolean }) {
  const r = typeof window !== "undefined" ? cachedReview(platform, g) : null;
  const acc = r ? (g.color === "white" ? r.white.acc : r.black.acc) : g.accuracy;
  return (
    <Link href={gameHref(platform, username, g)} className="group flex items-center gap-3 py-3 transition active:bg-surface/60 sm:px-2 sm:hover:bg-surface/60 sm:rounded-xl">
      <ResultDot result={g.result} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-[length:calc(15px*var(--ts))]">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-[3px] ring-1 ring-line-strong ${g.color === "white" ? "bg-[#24272c]" : "bg-[#eceae4]"}`} />
          <TitleBadge title={g.opponent.title} />
          <span className="truncate font-medium">{g.opponent.username}</span>
          <span className="shrink-0 text-xs text-muted tnum">{g.opponent.rating ?? ""}</span>
        </div>
        <div className="mt-0.5 truncate text-xs text-muted">
          {compact ? (
            <>
              {g.opening.family} · {timeAgo(g.endTime)}
            </>
          ) : (
            <>
              <span className="capitalize">{g.timeClass}</span> {fmtTimeControl(g.timeControl)} · {g.opening.name} · {g.termination}
            </>
          )}
        </div>
      </div>
      <div className="shrink-0 text-right">
        {acc != null ? (
          <div className={`text-sm font-semibold tnum ${r ? "text-gold" : ""}`}>{acc.toFixed(1)}</div>
        ) : g.ratingDiff != null ? (
          <div className={`text-sm font-semibold tnum ${g.ratingDiff > 0 ? "text-win" : g.ratingDiff < 0 ? "text-loss" : "text-muted"}`}>{signed(g.ratingDiff)}</div>
        ) : (
          <div className="text-xs font-medium text-gold">Review</div>
        )}
        <div className="text-[length:calc(11px*var(--ts))] text-faint">{acc != null ? "accuracy" : compact ? "" : timeAgo(g.endTime)}</div>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-faint transition group-hover:translate-x-0.5" />
    </Link>
  );
}
