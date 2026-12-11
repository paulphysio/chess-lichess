"use client";

import { CLS_META, CLS_ORDER, winPct, type Cls, type GameReview, type PlyReview } from "@/lib/review";
import { useMeasure } from "@/lib/useMeasure";
import { ClsGlyph } from "./ClsGlyph";

export function fmtEval(cp: number, mate?: number) {
  if (mate != null && mate !== 0) return `M${Math.abs(mate)}`;
  if (Math.abs(cp) >= 9000) return cp > 0 ? "1-0" : "0-1";
  const v = cp / 100;
  return `${v > 0 ? "+" : ""}${v.toFixed(1)}`;
}

export function ClsIcon({ cls, size = 20, animate }: { cls: Cls; size?: number; animate?: boolean }) {
  // Shrinks a little on phones, where text is half size.
  return <ClsGlyph cls={cls} size={`calc(${size}px * (0.4 + var(--ts) * 0.6))`} className="inline-block shrink-0" animate={animate} />;
}

/** Vertical eval bar; white at the bottom when oriented as white. */
export function EvalBar({ cp, mate, orientation }: { cp: number; mate?: number; orientation: "white" | "black" }) {
  const w = winPct(cp);
  const whitePct = Math.max(3, Math.min(97, w));
  const label = fmtEval(cp, mate);
  const whiteAhead = cp >= 0;
  return (
    <div className="relative w-3 shrink-0 overflow-hidden rounded-sm bg-[#2a2d33] sm:w-4">
      <div
        className="absolute inset-x-0 bg-[#eef0f2] transition-[height] duration-500"
        style={orientation === "white" ? { bottom: 0, height: `${whitePct}%` } : { top: 0, height: `${whitePct}%` }}
      />
      <span
        className={`absolute inset-x-0 hidden text-center text-[length:calc(8px*var(--ts))] font-bold sm:block ${whiteAhead ? "text-black" : "text-white"}`}
        style={(orientation === "white") === whiteAhead ? { bottom: 3 } : { top: 3 }}
      >
        {label.replace("+", "")}
      </span>
    </div>
  );
}

/** Win-probability graph across the game; click to jump. */
export function EvalGraph({ review, index, onSelect, height = 88 }: { review: GameReview; index: number; onSelect: (i: number) => void; height?: number }) {
  const [ref, { width }] = useMeasure<HTMLDivElement>();
  const pts = [review.startEv, ...review.plies.map((p) => p.ev)];
  const total = Math.max(pts.length - 1, 1);
  const w = Math.max(width, 100);
  const x = (i: number) => (i / total) * w;
  const y = (cp: number) => (1 - winPct(cp) / 100) * height;
  const d = pts.map((cp, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(cp).toFixed(1)}`).join("");
  return (
    <div ref={ref} className="relative w-full cursor-pointer select-none" style={{ height }}>
      {width > 0 && (
        <svg
          width={w}
          height={height}
          className="block"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            onSelect(Math.round(((e.clientX - r.left) / r.width) * total));
          }}
        >
          <rect width={w} height={height} fill="#2a2d33" rx={6} />
          <path d={`${d}L${w},${height}L0,${height}Z`} fill="#e9ebee" />
          <line x1={0} x2={w} y1={height / 2} y2={height / 2} stroke="rgb(0 0 0 / 0.25)" strokeDasharray="3 3" />
          {review.plies.map((p, i) =>
            ["blunder", "mistake", "miss", "brilliant", "great"].includes(p.cls) ? (
              <circle key={i} cx={x(i + 1)} cy={y(p.ev)} r={3.5} fill={CLS_META[p.cls].color} stroke="#111" strokeWidth={1} />
            ) : null,
          )}
          {review.plies.map((p, i) =>
            i > 0 && p.phase !== review.plies[i - 1].phase ? (
              <g key={`ph${i}`}>
                <line x1={x(i)} x2={x(i)} y1={0} y2={height} stroke="rgb(214 168 76 / 0.55)" strokeWidth={1} strokeDasharray="2 3" />
                <text x={x(i) + 4} y={11} fontSize={8} fill="rgb(214 168 76 / 0.95)">
                  {p.phase === "middlegame" ? "Middlegame" : "Endgame"}
                </text>
              </g>
            ) : null,
          )}
          <line x1={x(index)} x2={x(index)} y1={0} y2={height} stroke="var(--gold)" strokeWidth={2} />
        </svg>
      )}
    </div>
  );
}

export function explain(p: PlyReview, opts: { isMe: boolean }): { title: string; body?: string } {
  const who = opts.isMe ? "You" : "They";
  const m = CLS_META[p.cls];
  const best = p.bestSan;
  const line = p.line?.slice(0, 5).join(" ");
  const refute = p.refute?.slice(0, 3).join(" ");
  const tp = p.timePressure && p.clock != null ? ` Played with ${Math.round(p.clock)}s on the clock.` : "";
  switch (p.cls) {
    case "brilliant":
      return { title: `${p.san} is brilliant`, body: `A sound sacrifice, the piece can be taken, but the position is better than ever.` };
    case "great":
      return { title: `${p.san} is a great move`, body: "The only move that keeps the position together. Most alternatives lose the advantage." };
    case "book":
      return { title: `${p.san} is a book move`, body: "Known opening theory, played by masters for generations." };
    case "best":
      return { title: `${p.san} is best`, body: "The engine's top choice." };
    case "excellent":
      return { title: `${p.san} is excellent`, body: best ? `Almost as good as ${best}.` : undefined };
    case "good":
      return { title: `${p.san} is good`, body: best ? `${best} was a little more precise.` : undefined };
    case "inaccuracy":
      return { title: `${p.san} is an inaccuracy`, body: `${best} was better${line ? `: ${line}` : ""}.${tp}` };
    default: {
      const label = m.label.toLowerCase();
      const head = `${p.san} is a ${label}`;
      let body = "";
      switch (p.theme) {
        case "Missed mate":
          body = `${who} had a forced mate: ${line}.`;
          break;
        case "Allowed mate":
          body = `This allows a forced mate: ${refute}.`;
          break;
        case "Hung material":
          body = `This loses material${refute ? ` to ${refute}` : ""}. ${best} was the move.`;
          break;
        case "Missed tactic":
          body = `${who} missed a tactic: ${line}.`;
          break;
        case "Opening error":
          body = `An opening slip. ${best} keeps the balance${refute ? `; now ${refute} is strong` : ""}.`;
          break;
        case "Endgame technique":
          body = `Endgame precision matters: ${best} was the way${line ? ` (${line})` : ""}.`;
          break;
        default:
          body = `A positional error, ${best} was stronger${line ? `: ${line}` : ""}.${refute ? ` After the move, ${refute} is the punishment.` : ""}`;
      }
      if (p.cls === "miss") body = `${who} missed the chance to punish the previous move. ${body}`;
      return { title: head, body: body + tp };
    }
  }
}

export function ClassTable({ review, whiteName, blackName }: { review: GameReview; whiteName: string; blackName: string }) {
  return (
    <div className="text-sm">
      <div className="grid grid-cols-[1fr_56px_56px] items-center gap-2 pb-2 text-[length:calc(11px*var(--ts))] text-faint">
        <span />
        <span className="truncate text-center">{whiteName}</span>
        <span className="truncate text-center">{blackName}</span>
      </div>
      {CLS_ORDER.map((c) => (
        <div key={c} className="grid grid-cols-[1fr_56px_56px] items-center gap-2 border-t border-line py-2">
          <span className="flex items-center gap-2.5">
            <ClsIcon cls={c} size={18} />
            <span className="text-muted">{CLS_META[c].label}</span>
          </span>
          <span className="text-center font-semibold tnum" style={{ color: review.white.counts[c] ? CLS_META[c].color : "var(--faint)" }}>
            {review.white.counts[c]}
          </span>
          <span className="text-center font-semibold tnum" style={{ color: review.black.counts[c] ? CLS_META[c].color : "var(--faint)" }}>
            {review.black.counts[c]}
          </span>
        </div>
      ))}
    </div>
  );
}
