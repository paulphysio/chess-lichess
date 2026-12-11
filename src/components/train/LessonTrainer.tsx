"use client";

import { useEffect, useMemo, useState } from "react";
import { useFitOnOpen } from "@/lib/useFitOnOpen";
import { Chess } from "chess.js";
import { GOAL_TEXT, LESSONS, type Lesson } from "@/lib/lessons";
import { Guided, type Ply } from "./Guided";
import { Button, Segmented } from "../ui";
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronRight, RotateCcw } from "../icons";

const KEY = "chesslens:lessons";
type Progress = Record<string, { done: boolean; best: number }>;

function load(): Progress {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function LessonTrainer({ kind }: { kind: "middlegame" | "endgame" }) {
  const list = LESSONS.filter((l) => l.kind === kind);
  const [open, setOpen] = useState<Lesson | null>(null);
  const [progress, setProgress] = useState<Progress>({});
  useEffect(() => setProgress(load()), []);

  const save = (id: string, success: boolean, pct: number) => {
    const prev = progress[id];
    const next = { ...progress, [id]: { done: success || !!prev?.done, best: Math.max(prev?.best ?? 0, success ? pct : 0) } };
    setProgress(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {}
  };

  if (open) {
    const i = list.findIndex((l) => l.id === open.id);
    return <LessonView key={open.id} lesson={open} onBack={() => setOpen(null)} onNext={i < list.length - 1 ? () => setOpen(list[i + 1]) : undefined} onResult={(s, p) => save(open.id, s, p)} />;
  }

  return (
    <div className="mt-6">
      <p className="max-w-xl text-muted">
        {kind === "middlegame"
          ? "Real positions with a clear plan. Play them against the engine, it shows what your opponent might do, warns you about threats and gives clues, but never the move."
          : "The endgames every strong player knows by heart. Play them out against perfect defence, with clues when you're stuck."}
      </p>
      <div className="mt-6 divide-y divide-line border-y border-line">
        {list.map((l) => {
          const p = progress[l.id];
          return (
            <button key={l.id} onClick={() => setOpen(l)} className="group flex w-full items-center gap-4 py-4 text-left">
              <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ring-2 ring-line-strong ${l.side === "white" ? "bg-[#eceae4]" : "bg-[#24272c]"}`}>
                {p?.done && <Check className={`h-4 w-4 ${l.side === "white" ? "text-[#16a34a]" : "text-win"}`} />}
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{l.title}</div>
                <div className="mt-0.5 line-clamp-2 text-xs text-muted">{l.tagline}</div>
                <div className="mt-1 text-[length:calc(11px*var(--ts))] text-faint">
                  You play {l.side} · {GOAL_TEXT[l.goal](l.length).toLowerCase()}
                  {p?.done ? ` · best ${p.best}%` : ""}
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-faint transition group-hover:translate-x-0.5" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LessonView({ lesson, onBack, onNext, onResult }: { lesson: Lesson; onBack: () => void; onNext?: () => void; onResult: (success: boolean, pct: number) => void }) {
  const [mode, setMode] = useState<"learn" | "test">("learn");
  const [round, setRound] = useState(0);
  const [planOpen, setPlanOpen] = useState(true);

  const { fen, prefix } = useMemo(() => {
    const c = lesson.fen ? new Chess(lesson.fen) : new Chess();
    const pre: Ply[] = [];
    const userWhite = lesson.side === "white";
    for (const s of lesson.moves?.split(" ") ?? []) {
      const m = c.move(s);
      pre.push({ san: m.san, from: m.from, to: m.to, by: (m.color === "w") === userWhite ? "you" : "them", book: true });
    }
    return { fen: c.fen(), prefix: pre };
  }, [lesson]);

  const fitRef = useFitOnOpen<HTMLDivElement>();
  return (
    <div ref={fitRef} className="mt-6 scroll-mt-20">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-surface" aria-label="Back to lessons">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">{lesson.title}</div>
          <div className="text-xs text-muted">You play {lesson.side}</div>
        </div>
        <Segmented
          size="sm"
          value={mode}
          onChange={setMode}
          options={[
            { value: "learn", label: "Learn" },
            { value: "test", label: "Test" },
          ]}
        />
      </div>

      <Guided
        key={round}
        side={lesson.side}
        startFen={fen}
        prefix={prefix}
        goal={lesson.goal}
        length={lesson.length}
        mistakeRate={lesson.kind === "endgame" ? 0 : 0.18}
        mode={mode}
        onDone={(r) => onResult(r.success, r.moves ? Math.round((r.firstTry / r.moves) * 100) : 0)}
        intro={<p className="mb-5 text-[length:calc(15px*var(--ts))] leading-relaxed">{lesson.brief}</p>}
        header={
          <div>
            <div className="eyebrow mb-2">The position</div>
            <p className="text-[length:calc(15px*var(--ts))] leading-relaxed text-muted">{lesson.brief}</p>
            <button onClick={() => setPlanOpen((o) => !o)} className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-gold">
              The plan <ChevronDown className={`h-4 w-4 transition ${planOpen ? "rotate-180" : ""}`} />
            </button>
            {planOpen && (
              <div className="fade mt-2 grid gap-4 sm:grid-cols-2">
                <ul className="space-y-1.5 text-sm text-muted">
                  {lesson.plan.map((t) => (
                    <li key={t} className="flex gap-2">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gold" />
                      {t}
                    </li>
                  ))}
                </ul>
                <div>
                  <div className="mb-1.5 text-sm font-semibold">What they want</div>
                  <ul className="space-y-1.5 text-sm text-muted">
                    {lesson.watch.map((t) => (
                      <li key={t} className="flex gap-2">
                        <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-loss" />
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        }
        doneSlot={(r) => (
          <div className="fade border-t border-line pt-6">
            <div className="font-display text-3xl tracking-tight">
              {r.success ? (
                <>
                  Well played<span className="text-gold">.</span>
                </>
              ) : (
                "Not this time."
              )}
            </div>
            <p className="mt-2 text-[length:calc(15px*var(--ts))]">{r.reason}</p>
            {r.moves > 0 && (
              <p className="mt-1 text-sm text-muted tnum">
                {r.firstTry}/{r.moves} moves found on the first try.
              </p>
            )}
            <div className="mt-5 rounded-xl bg-surface p-4">
              <div className="eyebrow mb-1 text-gold">Remember</div>
              <p className="text-[length:calc(15px*var(--ts))] leading-relaxed">{lesson.lesson}</p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              {onNext && r.success ? (
                <Button onClick={onNext}>
                  Next lesson <ArrowRight className="h-4 w-4" />
                </Button>
              ) : null}
              <Button variant={onNext && r.success ? "ghost" : "primary"} onClick={() => setRound((x) => x + 1)}>
                <RotateCcw className="h-4 w-4" /> Play again
              </Button>
              <Button variant="ghost" onClick={onBack}>
                All lessons
              </Button>
            </div>
          </div>
        )}
      />
    </div>
  );
}
