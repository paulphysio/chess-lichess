"use client";

import Link from "next/link";
import { useState } from "react";
import { gameStat, legendOf, rankedGames, rankedLegends } from "@/lib/legends";
import { Segmented } from "../ui";
import { ChevronRight } from "../icons";

export function LegendsView() {
  const [tab, setTab] = useState<"games" | "legends">("games");
  const games = rankedGames();
  const legends = rankedLegends();

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6">
      <header className="rise pt-8 sm:pt-12">
        <div className="kicker">Legends</div>
        <h1 className="mt-2 font-display text-[length:calc(40px*var(--ts))] leading-[1.02] tracking-tight sm:text-6xl">
          Think like the <span className="gold-text italic">greats</span>.
        </h1>
        <p className="mt-4 max-w-xl text-muted">
          The most famous games ever played, measured by Stockfish. Replay them with a full engine review — or step into the legend&apos;s shoes and guess every move.
        </p>
        <div className="mt-6">
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: "games", label: "Greatest games" },
              { value: "legends", label: "Legends" },
            ]}
          />
        </div>
      </header>

      {tab === "games" ? (
        <ol className="mt-8 divide-y divide-line border-y border-line">
          {games.map((g, i) => {
            const s = gameStat(g.id);
            const l = legendOf(g.legend);
            return (
              <li key={g.id} className="rise" style={{ animationDelay: `${i * 30}ms` }}>
                <Link href={`/legends/${g.id}`} className="group flex items-center gap-4 py-4">
                  <span className="w-8 shrink-0 text-center font-display text-3xl italic text-gold tnum">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{g.title}</div>
                    <div className="truncate text-xs text-muted">
                      {g.white} – {g.black} · {g.year}
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1 w-24 overflow-hidden rounded-full bg-surface-2">
                        <div className="h-full rounded-full bg-gold" style={{ width: `${Math.max(0, ((s?.acc ?? 0) - 70) / 30) * 100}%` }} />
                      </div>
                      <span className="text-[length:calc(11px*var(--ts))] text-faint">{l.name.split(" ").pop()}</span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="text-xl font-semibold tnum">{s ? s.acc.toFixed(1) : "—"}</div>
                    <div className="text-[length:calc(10px*var(--ts))] uppercase tracking-wider text-faint">accuracy</div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-faint transition group-hover:translate-x-0.5" />
                </Link>
              </li>
            );
          })}
        </ol>
      ) : (
        <ol className="mt-8 divide-y divide-line border-y border-line">
          {legends.map(({ legend: l, games: gs, acc }, i) => (
            <li key={l.id} className="rise py-5" style={{ animationDelay: `${i * 30}ms` }}>
              <div className="flex items-start gap-4">
                <span className="w-8 shrink-0 text-center font-display text-3xl italic text-gold tnum">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="font-display text-2xl tracking-tight">{l.name}</div>
                    <div className="shrink-0 text-right">
                      <span className="text-lg font-semibold tnum">{acc.toFixed(1)}</span>
                      <span className="ml-1 text-[length:calc(10px*var(--ts))] uppercase tracking-wider text-faint">avg</span>
                    </div>
                  </div>
                  <div className="text-xs text-muted">
                    {l.crown} · {l.country} · {l.years}
                  </div>
                  <p className="mt-2 text-sm">{l.style}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {gs.map((g) => (
                      <Link key={g.id} href={`/legends/${g.id}`} className="rounded-full bg-surface px-3 py-1 text-xs transition hover:bg-surface-2">
                        {g.title} <span className="text-faint">· {g.year}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
      <p className="py-8 text-xs text-faint">
        Accuracy: Stockfish 19, the same measure used in your own game reviews. Historic games were played without engines — 95+ is extraordinary.
      </p>
    </div>
  );
}
