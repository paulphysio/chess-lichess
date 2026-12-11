"use client";

import { useMemo, useState } from "react";
import type { Record3, Bucket, DayCell } from "@/lib/analytics";
import { score, WEEKDAYS, dayKey } from "@/lib/analytics";
import { fmtPct, fmtDate } from "@/lib/format";

/* ---------- W/D/L stacked bar ---------- */
export function ResultBar({ rec, height = 8, showLabels = false }: { rec: Record3; height?: number; showLabels?: boolean }) {
  const parts = [
    { k: "win", v: rec.win, c: "var(--win)" },
    { k: "draw", v: rec.draw, c: "var(--draw)" },
    { k: "loss", v: rec.loss, c: "var(--loss)" },
  ];
  return (
    <div>
      <div className="flex w-full gap-[2px] overflow-hidden rounded-full" style={{ height }}>
        {rec.n === 0 ? (
          <div className="flex-1 bg-surface-3" />
        ) : (
          parts.map((p) =>
            p.v ? (
              <div
                key={p.k}
                title={`${p.k}: ${p.v}`}
                style={{ width: `${(p.v / rec.n) * 100}%`, background: p.c }}
                className="transition-[width] duration-700 first:rounded-l-full last:rounded-r-full"
              />
            ) : null,
          )
        )}
      </div>
      {showLabels && rec.n > 0 && (
        <div className="mt-1.5 flex justify-between text-[length:calc(11px*var(--ts))] tnum">
          <span className="text-win">{fmtPct(rec.win / rec.n)} W</span>
          <span className="text-draw">{fmtPct(rec.draw / rec.n)} D</span>
          <span className="text-loss">{fmtPct(rec.loss / rec.n)} L</span>
        </div>
      )}
    </div>
  );
}

/* ---------- Donut ---------- */
export function Donut({ rec, size = 168, label }: { rec: Record3; size?: number; label?: string }) {
  const r = size / 2 - 10;
  const C = 2 * Math.PI * r;
  const gap = rec.n ? 3 : 0;
  let off = 0;
  const segs = [
    { v: rec.win, c: "var(--win)" },
    { v: rec.draw, c: "var(--draw)" },
    { v: rec.loss, c: "var(--loss)" },
  ].filter((s) => s.v > 0);
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={12} />
        {segs.map((s, i) => {
          const len = (s.v / rec.n) * C;
          const el = (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.c}
              strokeWidth={12}
              strokeDasharray={`${Math.max(0, len - (segs.length > 1 ? gap : 0))} ${C}`}
              strokeDashoffset={-off}
              strokeLinecap="butt"
            />
          );
          off += len;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="font-semibold tnum" style={{ fontSize: size * 0.18 }}>{fmtPct(score(rec))}</div>
          {size >= 120 && <div className="text-[length:calc(11px*var(--ts))] text-muted">{label ?? "score"}</div>}
        </div>
      </div>
    </div>
  );
}

/* ---------- Score bars (rating gap / game length) ---------- */
export function ScoreBars({ buckets, xLabel }: { buckets: Bucket[]; xLabel?: string }) {
  const max = Math.max(1, ...buckets.map((b) => b.n));
  return (
    <div>
      <div className="flex h-44 items-end gap-2">
        {buckets.map((b) => {
          const s = score(b);
          const h = b.n ? Math.max(6, (b.n / max) * 100) : 0;
          return (
            <div key={b.label} className="group relative flex h-full flex-1 flex-col justify-end">
              <div className="mb-1 text-center text-[length:calc(11px*var(--ts))] font-medium tnum" style={{ color: b.n ? scoreColor(s) : "var(--faint)" }}>
                {b.n ? fmtPct(s) : "—"}
              </div>
              <div
                className="w-full overflow-hidden rounded-md transition-[height] duration-700"
                style={{ height: `${h}%`, background: "var(--surface-3)" }}
                title={`${b.n} games · ${b.win}W ${b.draw}D ${b.loss}L`}
              >
                <div className="flex h-full w-full flex-col-reverse">
                  <div style={{ height: `${b.n ? (b.win / b.n) * 100 : 0}%`, background: "var(--win)", opacity: 0.85 }} />
                  <div style={{ height: `${b.n ? (b.draw / b.n) * 100 : 0}%`, background: "var(--draw)", opacity: 0.6 }} />
                  <div style={{ height: `${b.n ? (b.loss / b.n) * 100 : 0}%`, background: "var(--loss)", opacity: 0.75 }} />
                </div>
              </div>
              <div className="pointer-events-none absolute -top-8 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-line-strong bg-surface-2 px-2 py-1 text-[length:calc(11px*var(--ts))] group-hover:block">
                {b.n} games · {b.win}W {b.draw}D {b.loss}L
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-2">
        {buckets.map((b) => (
          <div key={b.label} className="flex-1 text-center text-[length:calc(10px*var(--ts))] leading-tight text-faint">
            {b.label}
          </div>
        ))}
      </div>
      {xLabel && <div className="mt-2 text-center text-[length:calc(11px*var(--ts))] text-faint">{xLabel}</div>}
    </div>
  );
}

export function scoreColor(s: number) {
  if (!Number.isFinite(s)) return "var(--faint)";
  if (s >= 0.6) return "var(--win)";
  if (s >= 0.45) return "var(--gold)";
  return "var(--loss)";
}

/* ---------- Activity calendar (GitHub-style) ---------- */
export function ActivityCalendar({ days, weeks = 53 }: { days: Map<string, DayCell>; weeks?: number }) {
  const [hover, setHover] = useState<{ cell: DayCell | null; date: string; x: number; y: number } | null>(null);
  const grid = useMemo(() => {
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const end = new Date(today);
    end.setDate(end.getDate() + (6 - ((end.getDay() + 6) % 7))); // Sunday end of week
    const start = new Date(end);
    start.setDate(start.getDate() - weeks * 7 + 1);
    const cols: { date: string; t: number; future: boolean }[][] = [];
    const d = new Date(start);
    for (let w = 0; w < weeks; w++) {
      const col = [];
      for (let i = 0; i < 7; i++) {
        col.push({ date: dayKey(d.getTime()), t: d.getTime(), future: d > today });
        d.setDate(d.getDate() + 1);
      }
      cols.push(col);
    }
    return cols;
  }, [weeks]);

  const max = Math.max(1, ...[...days.values()].map((d) => d.n));
  const level = (n: number) => (n === 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4)));
  const shades = ["var(--surface-3)", "rgb(230 180 80 / 0.25)", "rgb(230 180 80 / 0.45)", "rgb(230 180 80 / 0.7)", "rgb(230 180 80 / 1)"];
  const total = grid.flat().reduce((s, c) => s + (days.get(c.date)?.n ?? 0), 0);
  const active = grid.flat().filter((c) => days.get(c.date)?.n).length;

  return (
    <div className="relative">
      <div className="scroll-thin overflow-x-auto pb-1">
        <div className="flex gap-[3px]" style={{ minWidth: weeks * 13 }}>
          <div className="mr-1 flex flex-col justify-around pt-[18px] text-[length:calc(9px*var(--ts))] text-faint">
            {["Mon", "", "Wed", "", "Fri", "", "Sun"].map((d, i) => (
              <div key={i} className="h-3 leading-3">
                {d}
              </div>
            ))}
          </div>
          {grid.map((col, ci) => {
            const first = new Date(col[0].t);
            const showMonth = first.getDate() <= 7;
            return (
              <div key={ci} className="flex min-w-0 flex-1 flex-col gap-[3px]">
                <div className="h-[15px] text-[length:calc(9px*var(--ts))] text-faint whitespace-nowrap">
                  {showMonth ? first.toLocaleDateString("en-US", { month: "short" }) : ""}
                </div>
                {col.map((c) => {
                  const cell = days.get(c.date) ?? null;
                  return (
                    <div
                      key={c.date}
                      onMouseEnter={(e) => {
                        const r = (e.target as HTMLElement).getBoundingClientRect();
                        const p = (e.target as HTMLElement).closest(".relative")!.getBoundingClientRect();
                        setHover({ cell, date: c.date, x: r.left - p.left, y: r.top - p.top });
                      }}
                      onMouseLeave={() => setHover(null)}
                      className="aspect-square w-full max-w-[18px] rounded-[3px] transition-transform hover:scale-125"
                      style={{ background: c.future ? "transparent" : shades[level(cell?.n ?? 0)] }}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      {hover && (
        <div
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-line-strong bg-surface-2 px-2.5 py-1.5 text-[length:calc(11px*var(--ts))] shadow-xl"
          style={{ left: hover.x + 6, top: hover.y - 6 }}
        >
          <div className="font-medium">{fmtDate(new Date(hover.date + "T12:00:00").getTime(), { weekday: "short", month: "short", day: "numeric" })}</div>
          {hover.cell ? (
            <div className="text-muted tnum">
              {hover.cell.n} games · <span className="text-win">{hover.cell.win}W</span> <span className="text-draw">{hover.cell.draw}D</span>{" "}
              <span className="text-loss">{hover.cell.loss}L</span>
            </div>
          ) : (
            <div className="text-muted">No games</div>
          )}
        </div>
      )}
      <div className="mt-3 flex items-center gap-4 text-[length:calc(11px*var(--ts))] text-muted">
        <span className="tnum">
          {total} games on {active} days
        </span>
        <span className="ml-auto flex items-center gap-1">
          Less
          {shades.map((s, i) => (
            <span key={i} className="h-2.5 w-2.5 rounded-[3px]" style={{ background: s }} />
          ))}
          More
        </span>
      </div>
    </div>
  );
}

/* ---------- Weekday × hour heatmap ---------- */
export function WeekHourHeatmap({ heat }: { heat: Record3[][] }) {
  const [mode, setMode] = useState<"volume" | "score">("volume");
  const [hover, setHover] = useState<{ d: number; h: number } | null>(null);
  const max = Math.max(1, ...heat.flat().map((c) => c.n));
  const cellBg = (c: Record3) => {
    if (!c.n) return "var(--surface-2)";
    if (mode === "volume") return `rgb(230 180 80 / ${0.12 + 0.88 * (c.n / max)})`;
    const s = score(c);
    const a = 0.25 + 0.75 * Math.min(1, c.n / Math.max(3, max * 0.3));
    return s >= 0.5 ? `rgb(74 222 128 / ${a * (s - 0.5) * 2 + 0.1})` : `rgb(248 113 113 / ${a * (0.5 - s) * 2 + 0.1})`;
  };
  const h = hover ? heat[hover.d][hover.h] : null;
  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <div className="flex rounded-lg bg-surface-2 p-0.5 text-xs">
          {(["volume", "score"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`rounded-md px-2.5 py-1 capitalize transition ${mode === m ? "bg-surface-3 text-text" : "text-muted hover:text-text"}`}
            >
              {m === "volume" ? "Games played" : "Performance"}
            </button>
          ))}
        </div>
        <div className="ml-auto h-5 text-xs text-muted tnum">
          {hover && h && (
            <>
              {WEEKDAYS[hover.d].slice(0, 3)} {String(hover.h).padStart(2, "0")}:00 · {h.n} games
              {h.n > 0 && <> · {fmtPct(score(h))} score</>}
            </>
          )}
        </div>
      </div>
      <div className="scroll-thin overflow-x-auto">
        <div className="min-w-[520px]">
          <div className="grid gap-[3px]" style={{ gridTemplateColumns: "32px repeat(24, minmax(0,1fr))" }} onMouseLeave={() => setHover(null)}>
            {heat.map((row, d) => (
              <Row key={d} label={WEEKDAYS[d].slice(0, 3)}>
                {row.map((c, hh) => (
                  <div
                    key={hh}
                    onMouseEnter={() => setHover({ d, h: hh })}
                    className={`h-6 rounded-[4px] transition ${hover?.d === d && hover?.h === hh ? "ring-1 ring-text" : ""}`}
                    style={{ background: cellBg(c) }}
                  />
                ))}
              </Row>
            ))}
            <div />
            {Array.from({ length: 24 }, (_, i) => (
              <div key={i} className="text-center text-[length:calc(9px*var(--ts))] text-faint">
                {i % 3 === 0 ? i : ""}
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-2 text-[length:calc(11px*var(--ts))] text-faint">Times shown in your local timezone.</p>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <div className="flex items-center text-[length:calc(10px*var(--ts))] text-faint">{label}</div>
      {children}
    </>
  );
}

/* ---------- Sparkline ---------- */
export function Sparkline({ values, color = "var(--gold)", width = 120, height = 32 }: { values: number[]; color?: string; width?: number; height?: number }) {
  if (values.length < 2) return <div style={{ width, height }} />;
  const min = Math.min(...values),
    max = Math.max(...values);
  const sx = (i: number) => (i / (values.length - 1)) * width;
  const sy = (v: number) => height - 2 - ((v - min) / (max - min || 1)) * (height - 4);
  const d = values.map((v, i) => `${i ? "L" : "M"}${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join("");
  const id = `sp-${Math.round(values[0])}-${values.length}-${color.replace(/[^a-z0-9]/gi, "")}`;
  return (
    <svg width={width} height={height} className="overflow-visible">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity={0.3} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={`${d}L${width},${height}L0,${height}Z`} fill={`url(#${id})`} />
      <path d={d} fill="none" stroke={color} strokeWidth={1.5} />
      <circle cx={sx(values.length - 1)} cy={sy(values[values.length - 1])} r={2.5} fill={color} />
    </svg>
  );
}
