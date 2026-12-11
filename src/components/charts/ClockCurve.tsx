"use client";

import { useMeasure } from "@/lib/useMeasure";

export function ClockCurve({ me, opp, height = 180 }: { me: (number | null)[]; opp: (number | null)[]; height?: number }) {
  const [ref, { width }] = useMeasure<HTMLDivElement>();
  const w = Math.max(200, width);
  const PAD = { l: 30, r: 8, t: 8, b: 22 };
  const last = Math.max(...me.map((v, i) => (v != null ? i : 0)), ...opp.map((v, i) => (v != null ? i : 0)), 10);
  const max = Math.max(100, ...me.filter((v): v is number => v != null), ...opp.filter((v): v is number => v != null));
  const sx = (i: number) => PAD.l + ((i - 1) / (last - 1)) * (w - PAD.l - PAD.r);
  const sy = (v: number) => PAD.t + (1 - v / max) * (height - PAD.t - PAD.b);
  const path = (vals: (number | null)[]) =>
    vals
      .map((v, i) => (v == null ? null : `${sx(i).toFixed(1)},${sy(v).toFixed(1)}`))
      .filter(Boolean)
      .map((p, i) => `${i ? "L" : "M"}${p}`)
      .join("");
  return (
    <div ref={ref} className="w-full">
      {width > 0 && (
        <svg width={w} height={height} className="block overflow-visible">
          {[0, 25, 50, 75, 100].map((t) => (
            <g key={t}>
              <line x1={PAD.l} x2={w - PAD.r} y1={sy(t)} y2={sy(t)} stroke="var(--line)" />
              <text x={PAD.l - 6} y={sy(t)} dy="0.32em" textAnchor="end" className="fill-faint text-[length:calc(10px*var(--ts))] tnum">
                {t}%
              </text>
            </g>
          ))}
          <rect x={PAD.l} y={sy(10)} width={w - PAD.l - PAD.r} height={sy(0) - sy(10)} fill="rgb(248 113 113 / 0.08)" />
          {[10, 20, 30, 40, 50, 60].filter((m) => m <= last).map((m) => (
            <text key={m} x={sx(m)} y={height - 6} textAnchor="middle" className="fill-faint text-[length:calc(10px*var(--ts))]">
              {m}
            </text>
          ))}
          <path d={path(opp)} fill="none" stroke="#60a5fa" strokeWidth={1.5} strokeDasharray="4 3" />
          <path d={path(me)} fill="none" stroke="var(--gold)" strokeWidth={2.2} />
        </svg>
      )}
      <div className="mt-2 flex gap-4 text-[length:calc(11px*var(--ts))] text-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 bg-gold" /> You
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 border-t border-dashed border-[#60a5fa]" /> Opponents
        </span>
        <span className="ml-auto">Clock left (% of base) by move</span>
      </div>
    </div>
  );
}
