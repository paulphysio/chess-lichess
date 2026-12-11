"use client";

import { useState } from "react";
import Link from "next/link";
import type { PlayerData } from "@/lib/types";
import { PLATFORM_LABEL, countryName, flagEmoji, fmtDate, fmtDuration, fmtNum, timeAgo } from "@/lib/format";
import { PlatformIcon } from "../PlatformIcon";
import { TitleBadge } from "../ui";
import { Check, External, Refresh, Share, Swords } from "../icons";

export function Avatar({ src, name, size = 88 }: { src?: string; name: string; size?: number }) {
  const [broken, setBroken] = useState(false);
  if (src && !broken)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        onError={() => setBroken(true)}
        className="rounded-2xl object-cover ring-1 ring-line-strong"
        style={{ width: size, height: size }}
      />
    );
  // deterministic hue from the name
  const hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  return (
    <div
      className="grid place-items-center rounded-2xl font-display text-white ring-1 ring-line-strong"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.48,
        background: `linear-gradient(135deg, hsl(${hue} 45% 38%), hsl(${(hue + 50) % 360} 50% 20%))`,
      }}
    >
      {name[0]?.toUpperCase()}
    </div>
  );
}

export function ProfileHeader({ data, onRefresh }: { data: PlayerData; onRefresh: () => void }) {
  const p = data.profile;
  const [copied, setCopied] = useState(false);
  const online = p.lastOnline && Date.now() - p.lastOnline < 10 * 60 * 1000;

  const facts = [
    p.joined && { k: "Joined", v: fmtDate(p.joined, { month: "short", year: "numeric" }) },
    p.lastOnline && { k: "Last seen", v: online ? "Online now" : timeAgo(p.lastOnline) },
    p.totalGames && { k: "Games", v: fmtNum(p.totalGames) },
    p.followers != null && { k: "Followers", v: fmtNum(p.followers) },
    p.playTimeSeconds && { k: "Time played", v: fmtDuration(p.playTimeSeconds) },
  ].filter(Boolean) as { k: string; v: string }[];

  return (
    <div className="card relative overflow-hidden p-6 sm:p-8">
      <div
        className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full opacity-40 blur-3xl"
        style={{ background: p.platform === "chesscom" ? "rgb(93 153 72 / 0.35)" : "rgb(230 180 80 / 0.25)" }}
      />
      <div className="relative flex flex-col gap-6 md:flex-row md:items-center">
        <div className="relative w-fit">
          <Avatar src={p.avatar} name={p.username} />
          {online && <span className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-[3px] border-surface bg-win" title="Online" />}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-1">
              <PlatformIcon platform={p.platform} className="h-3.5 w-3.5" />
              {PLATFORM_LABEL[p.platform]}
            </span>
            {p.countryCode && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-1">
                <span className="text-sm leading-none">{flagEmoji(p.countryCode)}</span>
                {countryName(p.countryCode)}
              </span>
            )}
            {p.league && <span className="rounded-full border border-line bg-surface-2 px-2.5 py-1">{p.league} league</span>}
            {p.isStreamer && <span className="rounded-full border border-line bg-surface-2 px-2.5 py-1">Streamer</span>}
            {p.isPatron && <span className="rounded-full border border-gold/30 bg-[var(--gold-soft)] px-2.5 py-1 text-gold">Patron</span>}
          </div>
          <h1 className="mt-3 flex flex-wrap items-center gap-2.5 text-3xl font-semibold tracking-tight sm:text-4xl">
            <TitleBadge title={p.title} />
            <span className="truncate">{p.username}</span>
          </h1>
          {p.displayName && p.displayName.toLowerCase() !== p.username.toLowerCase() && (
            <p className="mt-1 font-display text-xl italic text-muted">{p.displayName}</p>
          )}
          {p.bio && <p className="mt-2 line-clamp-2 max-w-2xl text-sm text-muted">{p.bio}</p>}
        </div>

        <div className="flex flex-wrap gap-2 md:flex-col md:items-stretch">
          <a
            href={p.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface-2 px-4 py-2 text-sm hover:bg-surface-3 transition"
          >
            Profile <External className="h-3.5 w-3.5" />
          </a>
          <Link
            href={`/compare?a=${p.platform}:${encodeURIComponent(p.username)}`}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface-2 px-4 py-2 text-sm hover:bg-surface-3 transition"
          >
            <Swords className="h-3.5 w-3.5" /> Compare
          </Link>
          <div className="flex gap-2">
            <button
              onClick={() => {
                navigator.clipboard?.writeText(window.location.href).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1600);
                });
              }}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface-2 px-3 py-2 text-sm hover:bg-surface-3 transition"
              aria-label="Copy link"
              title="Copy link"
            >
              {copied ? <Check className="h-4 w-4 text-win" /> : <Share className="h-4 w-4" />}
            </button>
            <button
              onClick={onRefresh}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface-2 px-3 py-2 text-sm hover:bg-surface-3 transition"
              aria-label="Refresh data"
              title="Refresh data"
            >
              <Refresh className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {facts.length > 0 && (
        <dl className="relative mt-7 grid grid-cols-2 gap-4 border-t border-line pt-5 sm:grid-cols-3 lg:grid-cols-5">
          {facts.map((f) => (
            <div key={f.k}>
              <dt className="eyebrow">{f.k}</dt>
              <dd className={`mt-1 text-sm font-medium tnum ${f.v === "Online now" ? "text-win" : ""}`}>{f.v}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
