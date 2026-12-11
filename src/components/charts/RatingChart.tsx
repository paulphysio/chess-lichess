"use client";

import { useMemo, useState } from "react";
import type { RatingSeries } from "@/lib/types";
import { TIME_CLASS_COLOR, fmtDate, signed } from "@/lib/format";
import { useMeasure } from "@/lib/useMeasure";

const RANGES = [
  { key: "1m", label: "1M", ms: 30 * 864e5 },
  { key: "3m", label: "3M", ms: 91 * 864e5 },
  { key: "1y", label: "1Y", ms: 365 * 864e5 },
  { key: "all", label: "All", ms: Infinity },
] as const;

const H = 300;
const PAD = { l: 44, r: 16, t: 16, b: 28 };

function niceTicks(min: number, max: number, count = 5) {
  const span = max - min || 1;
  const step0 = span / count;
  const mag = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= step0) ?? step0;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max; v += step) out.push(v);
  return out;
}

export function RatingChart({ series, note }: { series: RatingSeries[]; note?: string }) {
  const [ref, { width }] = useMeasure<HTMLDivElement>();
  const usable = series.filter((s) => s.points.length > 1);
  const [hidden, setHidden] = useState<Set<string>>(() => {
    // Start focused on the most-played series to keep the chart readable.
    const top = [...usable].sort((a, b) => b.points.length - a.points.length)[0];
    return new Set(usable.filter((s) => s !== top && s.points.length < 20).map((s) => s.key));
  });
  const [range, setRange] = useState<(typeof RANGES)[number]["key"]>(() => {
    const latest = Math.max(0, ...usable.map((s) => s.points[s.points.length - 1]?.t ?? 0));
    const earliest = Math.min(...usable.map((s) => s.points[0]?.t ?? Infinity));
    return latest - earliest > 400 * 864e5 ? "1y" : "all";
  });
  const [hover, setHover] = useState<number | null>(null);

  const { visible, x0, x1, y0, y1 } = useMemo(() => {
    const now = Math.max(0, ...usable.map((s) => s.points[s.points.length - 1]?.t ?? 0));
    const ms = RANGES.find((r) => r.key === range)!.ms;
    const from = ms === Infinity ? -Infinity : now - ms;
    const visible = usable
      .filter((s) => !hidden.has(s.key))
      .map((s) => {
        const pts = s.points.filter((p) => p.t >= from);
        // keep a point just before the window so the line enters from the edge
        const before = s.points.filter((p) => p.t < from).pop();
        return { ...s, points: before && pts.length ? [{ ...before, t: from }, ...pts] : pts };
      })
      .filter((s) => s.points.length > 0);
    const all = visible.flatMap((s) => s.points);
    if (!all.length) return { visible, x0: 0, x1: 1, y0: 0, y1: 1 };
    let ymin = Math.min(...all.map((p) => p.rating));
    let ymax = Math.max(...all.map((p) => p.rating));
    const padY = Math.max(20, (ymax - ymin) * 0.12);
    ymin -= padY;
    ymax += padY;
    return {
      visible,
      x0: Math.min(...all.map((p) => p.t)),
      x1: Math.max(...all.map((p) => p.t)),
      y0: ymin,
      y1: ymax,
    };
  }, [usable, hidden, range]);

  const w = Math.max(width, 200);
  const sx = (t: number) => PAD.l + ((t - x0) / (x1 - x0 || 1)) * (w - PAD.l - PAD.r);
  const sy = (r: number) => PAD.t + (1 - (r - y0) / (y1 - y0 || 1)) * (H - PAD.t - PAD.b);
  const yTicks = niceTicks(y0, y1);
  const xTicks = useMemo(() => {
    const n = Math.max(2, Math.floor(w / 110));
    return Array.from({ length: n }, (_, i) => x0 + ((x1 - x0) * i) / (n - 1));
  }, [w, x0, x1]);
  const spanDays = (x1 - x0) / 864e5;

  const hoverInfo =
    hover == null
      ? null
      : visible.map((s) => {
          // nearest point at or before the hovered time
          let best = s.points[0];
          for (const p of s.points) if (p.t <= hover) best = p;
          return { s, p: best };
        });

  if (!usable.length)
    return <div className="grid h-[300px] place-items-center text-sm text-muted">Not enough rated games to chart.</div>;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {usable.map((s) => {
          const off = hidden.has(s.key);
          const last = s.points[s.points.length - 1].rating;
          return (
            <button
              key={s.key}
              onClick={() =>
                setHidden((h) => {
                  const n = new Set(h);
                  if (n.has(s.key)) n.delete(s.key);
                  else if (usable.length - n.size > 1) n.add(s.key);
                  return n;
                })
              }
              className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs transition ${
                off ? "border-line text-faint" : "border-line-strong bg-surface-2 text-text"
              }`}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: off ? "var(--faint)" : TIME_CLASS_COLOR[s.key] }} />
              {s.label}
              <span className="tnum text-muted">{last}</span>
            </button>
          );
        })}
        <div className="ml-auto flex rounded-lg bg-surface-2 p-0.5 text-xs">
          {RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              className={`rounded-md px-2.5 py-1 transition ${range === r.key ? "bg-surface-3 text-text" : "text-muted hover:text-text"}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      <div ref={ref} className="relative w-full select-none">
        {width > 0 && (
          <svg
            width={w}
            height={H}
            className="block overflow-visible"
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const px = e.clientX - rect.left;
              if (px < PAD.l || px > w - PAD.r) return setHover(null);
              setHover(x0 + ((px - PAD.l) / (w - PAD.l - PAD.r)) * (x1 - x0));
            }}
            onMouseLeave={() => setHover(null)}
          >
            <defs>
              {visible.map((s) => (
                <linearGradient key={s.key} id={`rg-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor={TIME_CLASS_COLOR[s.key]} stopOpacity={visible.length === 1 ? 0.28 : 0.12} />
                  <stop offset="1" stopColor={TIME_CLASS_COLOR[s.key]} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>

            {yTicks.map((t) => (
              <g key={t}>
                <line x1={PAD.l} x2={w - PAD.r} y1={sy(t)} y2={sy(t)} stroke="var(--line)" />
                <text x={PAD.l - 10} y={sy(t)} dy="0.32em" textAnchor="end" className="fill-faint text-[length:calc(11px*var(--ts))] tnum">
                  {Math.round(t)}
                </text>
              </g>
            ))}
            {xTicks.map((t, i) => (
              <text
                key={i}
                x={sx(t)}
                y={H - 6}
                textAnchor={i === 0 ? "start" : i === xTicks.length - 1 ? "end" : "middle"}
                className="fill-faint text-[length:calc(11px*var(--ts))]"
              >
                {fmtDate(t, spanDays > 400 ? { month: "short", year: "numeric" } : { month: "short", day: "numeric" })}
              </text>
            ))}

            {visible.map((s) => {
              const d = s.points.map((p, i) => `${i ? "L" : "M"}${sx(p.t).toFixed(1)},${sy(p.rating).toFixed(1)}`).join("");
              const area = `${d}L${sx(s.points[s.points.length - 1].t)},${H - PAD.b}L${sx(s.points[0].t)},${H - PAD.b}Z`;
              const peak = s.points.reduce((a, b) => (b.rating > a.rating ? b : a));
              return (
                <g key={s.key}>
                  <path d={area} fill={`url(#rg-${s.key})`} />
                  <path d={d} fill="none" stroke={TIME_CLASS_COLOR[s.key]} strokeWidth={2} strokeLinejoin="round" />
                  <g transform={`translate(${sx(peak.t)},${sy(peak.rating)})`}>
                    <circle r={4} fill="var(--bg)" stroke={TIME_CLASS_COLOR[s.key]} strokeWidth={2} />
                    <text y={-10} textAnchor="middle" className="fill-muted text-[length:calc(10px*var(--ts))] tnum">
                      peak {peak.rating}
                    </text>
                  </g>
                </g>
              );
            })}

            {hover != null && hoverInfo && (
              <g>
                <line x1={sx(hover)} x2={sx(hover)} y1={PAD.t} y2={H - PAD.b} stroke="var(--line-strong)" strokeDasharray="3 3" />
                {hoverInfo.map(({ s, p }) =>
                  p ? (
                    <circle key={s.key} cx={sx(Math.min(hover, Math.max(p.t, x0)))} cy={sy(p.rating)} r={4} fill={TIME_CLASS_COLOR[s.key]} stroke="var(--bg)" strokeWidth={2} />
                  ) : null,
                )}
              </g>
            )}
          </svg>
        )}

        {hover != null && hoverInfo && (
          <div
            className="pointer-events-none absolute top-2 z-10 min-w-36 rounded-xl border border-line-strong bg-surface-2/95 px-3 py-2 text-xs shadow-xl backdrop-blur"
            style={{ left: Math.min(Math.max(sx(hover) + 12, 0), w - 160) }}
          >
            <div className="mb-1 text-muted">{fmtDate(hover)}</div>
            {hoverInfo.map(({ s, p }) => {
              if (!p) return null;
              const i = s.points.indexOf(p);
              const prev = i > 0 ? s.points[i - 1].rating : undefined;
              return (
                <div key={s.key} className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ background: TIME_CLASS_COLOR[s.key] }} />
                  <span className="text-muted">{s.label}</span>
                  <span className="ml-auto font-semibold tnum">{p.rating}</span>
                  {prev != null && p.rating !== prev && (
                    <span className={`tnum ${p.rating > prev ? "text-win" : "text-loss"}`}>{signed(p.rating - prev)}</span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      {note && <p className="mt-2 text-xs text-faint">{note}</p>}
    </div>
  );
}
