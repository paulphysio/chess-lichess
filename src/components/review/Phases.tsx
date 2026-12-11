"use client";

import { useMemo, useState } from "react";
import { CLS_META, type GameReview, type Phase, type PlyReview } from "@/lib/review";
import { ClsIcon, explain } from "./parts";
import { Segmented } from "../ui";
import { ChevronRight } from "../icons";

export const PHASES: Phase[] = ["opening", "middlegame", "endgame"];
const PHASE_LABEL: Record<Phase, string> = { opening: "Opening", middlegame: "Middlegame", endgame: "Endgame" };
const ERRORS = ["blunder", "mistake", "miss", "inaccuracy"] as const;
const PLURAL = { blunder: "blunders", mistake: "mistakes", miss: "misses", inaccuracy: "inaccuracies" };

const moveNo = (ply: number, color: "w" | "b") => `${Math.ceil(ply / 2)}${color === "w" ? "." : "..."}`;

/** First and last ply (1-based) of each phase that occurs in the game. */
export function phaseRanges(review: GameReview) {
  const out: Partial<Record<Phase, { from: number; to: number }>> = {};
  review.plies.forEach((p, i) => {
    const r = out[p.phase];
    if (!r) out[p.phase] = { from: i + 1, to: i + 1 };
    else r.to = i + 1;
  });
  return out;
}

function acc(xs: number[]) {
  if (!xs.length) return null;
  const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
  const harmonic = xs.length / xs.reduce((s, x) => s + 1 / Math.max(x, 1), 0);
  return (mean + harmonic) / 2;
}

export function Phases({
  review,
  phase,
  onPhase,
  myColor,
  myName,
  oppName,
  viewerIsPlayer,
  idx,
  go,
}: {
  review: GameReview;
  phase: Phase;
  onPhase: (p: Phase) => void;
  myColor: "w" | "b";
  myName: string;
  oppName: string;
  viewerIsPlayer: boolean;
  idx: number;
  go: (i: number) => void;
}) {
  const [who, setWho] = useState<"me" | "opp">("me");
  const ranges = useMemo(() => phaseRanges(review), [review]);
  const color = who === "me" ? myColor : myColor === "w" ? "b" : "w";
  const name = who === "me" ? (viewerIsPlayer ? "You" : myName) : oppName;
  const range = ranges[phase];

  const moves = review.plies.map((p, i) => ({ p, i: i + 1 })).filter(({ p }) => p.phase === phase && p.color === color);
  const errors = moves.filter(({ p }) => (ERRORS as readonly string[]).includes(p.cls));
  const good = moves.filter(({ p }) => p.cls === "brilliant" || p.cls === "great");
  const a = acc(moves.map(({ p }) => p.acc));
  const count = (c: (typeof ERRORS)[number]) => errors.filter(({ p }) => p.cls === c).length;

  return (
    <div className="space-y-6 pb-6">
      <div className="grid grid-cols-3 gap-2">
        {PHASES.map((ph) => {
          const r = ranges[ph];
          const mine = review.plies.filter((p) => p.phase === ph && p.color === color);
          const v = acc(mine.map((p) => p.acc));
          const bad = mine.filter((p) => p.cls === "blunder" || p.cls === "mistake" || p.cls === "miss").length;
          const on = ph === phase;
          return (
            <button
              key={ph}
              disabled={!r}
              onClick={() => {
                onPhase(ph);
                if (r) go(r.from);
              }}
              className={`rounded-xl border px-3 py-2.5 text-left transition disabled:opacity-40 ${on ? "border-gold bg-gold/10" : "border-line hover:border-line-strong"}`}
            >
              <div className={`text-xs font-semibold ${on ? "text-gold" : "text-muted"}`}>{PHASE_LABEL[ph]}</div>
              <div className="mt-0.5 text-[length:calc(11px*var(--ts))] text-faint tnum">
                {r ? `Moves ${Math.ceil(r.from / 2)}–${Math.ceil(r.to / 2)}` : "Not reached"}
              </div>
              {r && (
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-lg font-semibold tnum" style={{ color: v == null ? "var(--faint)" : v >= 85 ? "var(--win)" : v >= 70 ? "var(--gold)" : "var(--loss)" }}>
                    {v == null ? "-" : v.toFixed(0)}
                  </span>
                  {bad > 0 && <span className="text-[length:calc(11px*var(--ts))] text-loss tnum">{bad} error{bad > 1 ? "s" : ""}</span>}
                </div>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3">
        <Segmented
          size="sm"
          value={who}
          onChange={setWho}
          options={[
            { value: "me", label: viewerIsPlayer ? "Your moves" : myName },
            { value: "opp", label: oppName },
          ]}
        />
        {range && (
          <button onClick={() => go(range.from)} className="flex shrink-0 items-center gap-1 text-xs text-muted hover:text-text">
            Go to move {Math.ceil(range.from / 2)} <ChevronRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {!range ? (
        <p className="text-sm text-muted">The game ended before the {phase}.</p>
      ) : (
        <>
          <div>
            <div className="text-sm">
              <span className="font-semibold">{PHASE_LABEL[phase]}</span>
              <span className="text-muted">
                {" "}
                · {moves.length} move{moves.length === 1 ? "" : "s"}
                {a != null && <> · {a.toFixed(1)} accuracy</>}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
              {ERRORS.map((c) => (
                <span key={c} className="flex items-center gap-1.5">
                  <ClsIcon cls={c} size={12} />
                  <span className="tnum">{count(c)}</span> {count(c) === 1 ? c : PLURAL[c]}
                </span>
              ))}
            </div>
          </div>

          {errors.length === 0 ? (
            <p className="rounded-xl border border-line px-4 py-3 text-sm text-muted">
              {name === "You" ? "No" : `${name} made no`} mistakes in the {phase}
              {good.length > 0 ? `, and found ${good.length} great move${good.length > 1 ? "s" : ""}.` : "."}
            </p>
          ) : (
            <div className="divide-y divide-line border-y border-line">
              {errors.map(({ p, i }) => (
                <ErrorRow key={i} p={p} i={i} active={idx === i} isMe={who === "me" && viewerIsPlayer} go={go} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function ErrorRow({ p, i, active, isMe, go }: { p: PlyReview; i: number; active: boolean; isMe: boolean; go: (i: number) => void }) {
  const ex = explain(p, { isMe });
  return (
    <button onClick={() => go(i)} className={`flex w-full gap-3 py-3.5 text-left transition ${active ? "bg-gold/5" : ""}`}>
      <ClsIcon cls={p.cls} size={16} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2 text-sm">
          <span className="font-mono text-xs text-faint">{moveNo(i, p.color)}</span>
          <span>
            Played <span className="font-mono font-semibold">{p.san}</span>
          </span>
          <span className="ml-auto text-xs font-medium" style={{ color: CLS_META[p.cls].color }}>
            {CLS_META[p.cls].label}
          </span>
        </div>
        {p.bestSan && (
          <div className="mt-1 text-sm">
            <span className="text-muted">Better: </span>
            <span className="font-mono font-semibold text-win">{p.bestSan}</span>
            {p.theme && <span className="text-xs text-faint"> · {p.theme}</span>}
          </div>
        )}
        {ex.body && <p className="mt-1 text-xs leading-relaxed text-muted">{ex.body}</p>}
      </div>
    </button>
  );
}
