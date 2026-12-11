"use client";

import type { PlayerData, RatingSummary } from "@/lib/types";
import { TIME_CLASS_COLOR, fmtDate, fmtNum, signed } from "@/lib/format";
import { Sparkline, ResultBar } from "../charts/small";
import { Trophy } from "../icons";

export function RatingCards({ data, active, onSelect }: { data: PlayerData; active: string; onSelect: (k: string) => void }) {
  const games = data.ratings.filter((r) => !["puzzle", "puzzle_rush", "tactics"].includes(r.key));
  const extras = data.ratings.filter((r) => ["puzzle", "puzzle_rush", "tactics"].includes(r.key));
  return (
    <div className={`grid gap-3 sm:grid-cols-2 ${games.length + (extras.length ? 1 : 0) >= 5 ? "lg:grid-cols-3 xl:grid-cols-5" : "lg:grid-cols-4"}`}>
      {games.map((r, i) => (
        <RatingCard
          key={r.key}
          r={r}
          spark={data.history.find((h) => h.key === r.key)?.points.slice(-60).map((p) => p.rating) ?? []}
          selected={active === r.key}
          onClick={() => onSelect(active === r.key ? "all" : r.key)}
          delay={i * 60}
        />
      ))}
      {extras.length > 0 && (
        <div className="card flex flex-col justify-between gap-4 p-5" style={{ animation: `rise .6s ${games.length * 60}ms both` }}>
          <div className="eyebrow">Puzzles</div>
          {extras.map((r) => (
            <div key={r.key} className="flex items-baseline justify-between">
              <span className="text-sm text-muted">{r.label}</span>
              <span className="text-xl font-semibold tnum" style={{ color: TIME_CLASS_COLOR[r.key] }}>
                {fmtNum(r.current)}
              </span>
            </div>
          ))}
        </div>
      )}
      <style>{`@keyframes rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}`}</style>
    </div>
  );
}

function RatingCard({
  r,
  spark,
  selected,
  onClick,
  delay,
}: {
  r: RatingSummary;
  spark: number[];
  selected: boolean;
  onClick: () => void;
  delay: number;
}) {
  const color = TIME_CLASS_COLOR[r.key];
  const rec = r.win != null ? { n: (r.win ?? 0) + (r.loss ?? 0) + (r.draw ?? 0), win: r.win ?? 0, loss: r.loss ?? 0, draw: r.draw ?? 0 } : null;
  const isPeak = r.best && r.current && r.current >= r.best;
  return (
    <button
      onClick={onClick}
      className={`card card-hover group relative overflow-hidden p-5 text-left ${selected ? "!border-gold/50" : ""}`}
      style={{ animation: `rise .6s ${delay}ms both` }}
      aria-pressed={selected}
    >
      <div className="absolute inset-x-0 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${color}, transparent)`, opacity: selected ? 1 : 0.5 }} />
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-medium">
          <span className="h-2 w-2 rounded-full" style={{ background: color, boxShadow: `0 0 12px ${color}` }} />
          {r.label}
        </span>
        {r.prog != null && r.prog !== 0 && (
          <span className={`text-xs font-medium tnum ${r.prog > 0 ? "text-win" : "text-loss"}`} title="Recent progress">
            {signed(r.prog)}
          </span>
        )}
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          <div className="text-4xl font-semibold tracking-tight tnum">
            {fmtNum(r.current)}
            {r.provisional && <span className="text-xl text-muted">?</span>}
          </div>
          {r.best && (
            <div className="mt-1 flex items-center gap-1 text-xs text-muted" title={r.bestDate ? `Peak on ${fmtDate(r.bestDate)}` : undefined}>
              <Trophy className="h-3 w-3 text-gold" />
              {isPeak ? <span className="text-gold">At peak</span> : <>Peak <span className="tnum text-text">{r.best}</span></>}
              {r.bestDate && !isPeak && <span className="text-faint">· {fmtDate(r.bestDate, { month: "short", year: "2-digit" })}</span>}
            </div>
          )}
        </div>
        <Sparkline values={spark} color={color} width={96} height={36} />
      </div>
      {rec && rec.n > 0 && (
        <div className="mt-4">
          <ResultBar rec={rec} height={5} />
          <div className="mt-1.5 flex justify-between text-[11px] text-muted tnum">
            <span>{fmtNum(r.games ?? rec.n)} games</span>
            <span>
              <span className="text-win">{fmtNum(rec.win)}</span> / <span className="text-draw">{fmtNum(rec.draw)}</span> /{" "}
              <span className="text-loss">{fmtNum(rec.loss)}</span>
            </span>
          </div>
        </div>
      )}
      {!rec && r.games != null && <div className="mt-4 text-[11px] text-muted tnum">{fmtNum(r.games)} games</div>}
    </button>
  );
}
