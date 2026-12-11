"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Chess } from "chess.js";
import type { Color, Game, Platform } from "@/lib/types";
import { score, type Analytics, type OpeningStat } from "@/lib/analytics";
import { buildTree, findLeaks, nodeAt } from "@/lib/tree";
import { getEngine } from "@/lib/engine";
import { lineToCp, pvToSan } from "@/lib/review";
import { fmtPct } from "@/lib/format";
import { Board } from "../board/Board";
import { ResultBar, scoreColor } from "../charts/small";
import { Block, Button, Section, Segmented, Tone } from "../ui";
import { ChevronDown, RotateCcw, Zap } from "../icons";
import { fmtEval } from "../review/parts";
import { gameHref } from "../GameRow";

export function OpeningsTab({ a, games, platform, username }: { a: Analytics; games: Game[]; platform: Platform; username: string }) {
  const [color, setColor] = useState<Color>("white");
  return (
    <>
      <div className="pt-6">
        <Segmented
          value={color}
          onChange={setColor}
          options={[
            { value: "white", label: "As White" },
            { value: "black", label: "As Black" },
          ]}
        />
      </div>
      <Explorer key={color} games={games} color={color} platform={platform} username={username} />
      <Repertoire a={a} color={color} platform={platform} username={username} />
    </>
  );
}

function Explorer({ games, color, platform, username }: { games: Game[]; color: Color; platform: Platform; username: string }) {
  const root = useMemo(() => buildTree(games, color), [games, color]);
  const leaks = useMemo(() => findLeaks(root), [root]);
  const [path, setPath] = useState<string[]>([]);
  const [engine, setEngine] = useState<{ fen: string; san?: string; uci?: string; ev?: string; line?: string } | null>(null);
  const [thinking, setThinking] = useState(false);

  const { fen, last } = useMemo(() => {
    const c = new Chess();
    let last: { from: string; to: string } | undefined;
    for (const s of path) {
      try {
        const m = c.move(s);
        last = { from: m.from, to: m.to };
      } catch {
        break;
      }
    }
    return { fen: c.fen(), last };
  }, [path]);
  const node = nodeAt(root, path);
  const children = node ? [...node.children.values()].sort((x, y) => y.rec.n - x.rec.n) : [];
  const total = children.reduce((s, c) => s + c.rec.n, 0);
  const myTurn = (fen.split(" ")[1] === "w") === (color === "white");

  useEffect(() => setEngine(null), [fen]);

  const ask = async () => {
    setThinking(true);
    try {
      const r = await getEngine().analyse(fen, { depth: 16, movetime: 2000 });
      const l = r.lines[0];
      const san = l?.pv[0] ? pvToSan(fen, [l.pv[0]], 1)[0] : undefined;
      setEngine({ fen, san, uci: l?.pv[0], ev: fmtEval(lineToCp(l), l?.mate), line: l ? pvToSan(fen, l.pv, 6).join(" ") : undefined });
    } finally {
      setThinking(false);
    }
  };

  return (
    <Section kicker="Explorer" title="Your opening tree" sub="Every move you've played and how it scored. Tap a move to go deeper.">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,420px)_1fr]">
        <div>
          <div className="mx-auto max-w-[420px]">
            <Board
              fen={fen}
              orientation={color}
              lastMove={last}
              arrows={engine?.uci && engine.fen === fen ? [{ from: engine.uci.slice(0, 2), to: engine.uci.slice(2, 4) }] : []}
              id={`tree-${color}`}
            />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={() => setPath([])} disabled={!path.length}>
              <RotateCcw className="h-3.5 w-3.5" /> Start
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setPath((p) => p.slice(0, -1))} disabled={!path.length}>
              Back
            </Button>
            <Button size="sm" onClick={ask} disabled={thinking} className="ml-auto">
              <Zap className="h-3.5 w-3.5" /> {thinking ? "Thinking…" : "Engine move"}
            </Button>
          </div>
        </div>

        <div className="min-w-0">
          <div className="no-scrollbar mb-4 flex min-h-7 flex-wrap items-center gap-x-1 gap-y-1 font-mono text-sm">
            {path.length === 0 && <span className="text-muted">Starting position · {root.rec.n} games</span>}
            {path.map((s, i) => (
              <button key={i} onClick={() => setPath(path.slice(0, i + 1))} className="rounded px-1 hover:bg-surface-2">
                {i % 2 === 0 && <span className="text-faint">{i / 2 + 1}.</span>}
                {s}
              </button>
            ))}
          </div>

          {engine && engine.fen === fen && (
            <div className="mb-5">
              <Tone tone="good">
                <div className="text-sm">
                  Engine: <span className="font-mono font-semibold">{engine.san}</span> <span className="text-muted tnum">({engine.ev})</span>
                </div>
                <div className="mt-0.5 font-mono text-xs text-muted">{engine.line}</div>
              </Tone>
            </div>
          )}

          {children.length === 0 ? (
            <div className="py-6 text-sm text-muted">
              {path.length ? "You haven't gone further than this in the sample." : "No games with this color."}
              {node?.lastGame && (
                <Link href={gameHref(platform, username, node.lastGame)} className="ml-1 text-gold">
                  Review your last game here →
                </Link>
              )}
            </div>
          ) : (
            <>
              <div className="mb-1 grid grid-cols-[64px_1fr_44px_48px] gap-3 text-[length:calc(11px*var(--ts))] text-faint">
                <span>{myTurn ? "You play" : "They play"}</span>
                <span>Results</span>
                <span className="text-right">Games</span>
                <span className="text-right">Score</span>
              </div>
              <div className="divide-y divide-line">
                {children.slice(0, 10).map((c) => {
                  const s = score(c.rec);
                  return (
                    <button key={c.san} onClick={() => setPath([...path, c.san])} className="grid w-full grid-cols-[64px_1fr_44px_48px] items-center gap-3 py-3 text-left">
                      <span className="font-mono text-[length:calc(15px*var(--ts))] font-semibold">{c.san}</span>
                      <div>
                        <ResultBar rec={c.rec} height={6} />
                        <div className="mt-1 text-[length:calc(10px*var(--ts))] text-faint tnum">{fmtPct(c.rec.n / total)} of games</div>
                      </div>
                      <span className="text-right text-sm text-muted tnum">{c.rec.n}</span>
                      <span className="text-right text-sm font-semibold tnum" style={{ color: c.rec.n >= 3 ? scoreColor(s) : "var(--muted)" }}>
                        {fmtPct(s)}
                      </span>
                    </button>
                  );
                })}
              </div>
              {node?.lastGame && path.length > 0 && (
                <Link href={gameHref(platform, username, node.lastGame)} className="mt-4 inline-block text-xs font-medium text-gold">
                  Review your latest game in this line →
                </Link>
              )}
            </>
          )}
        </div>
      </div>

      {leaks.length > 0 && (
        <div className="mt-10">
          <Block title="Leaks found" note="Lines you play often and score badly in. Tap one to inspect it and ask the engine for a better plan.">
            <div className="divide-y divide-line">
              {leaks.map((l) => (
                <button key={l.path.join(" ")} onClick={() => setPath(l.path)} className="flex w-full items-center gap-3 py-3 text-left">
                  <span className="min-w-0 flex-1 truncate font-mono text-sm">
                    {l.path.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}.${s} ` : `${s} `))}
                  </span>
                  <span className="shrink-0 text-xs text-muted tnum">{l.rec.n} games</span>
                  <span className="w-11 shrink-0 text-right text-sm font-semibold text-loss tnum">{fmtPct(score(l.rec))}</span>
                </button>
              ))}
            </div>
          </Block>
        </div>
      )}
    </Section>
  );
}

function Repertoire({ a, color, platform, username }: { a: Analytics; color: Color; platform: Platform; username: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const rows = a.openings.filter((o) => o.color === color).slice(0, 14);
  const first = a.firstMoves.filter((f) => f.color === color).slice(0, 6);
  return (
    <Section kicker="Repertoire" title="By opening family">
      {first.length > 0 && (
        <div className="no-scrollbar -mx-4 mb-8 flex gap-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {first.map((f) => (
            <div key={f.move} className="shrink-0">
              <div className="font-mono text-lg">{f.move}</div>
              <div className="text-xs text-muted tnum">
                {f.rec.n} games · <span style={{ color: scoreColor(score(f.rec)) }}>{fmtPct(score(f.rec))}</span>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="divide-y divide-line">
        {rows.map((o) => (
          <OpeningRow key={o.family} o={o} open={open === o.family} onToggle={() => setOpen(open === o.family ? null : o.family)} platform={platform} username={username} />
        ))}
      </div>
    </Section>
  );
}

function OpeningRow({ o, open, onToggle, platform, username }: { o: OpeningStat; open: boolean; onToggle: () => void; platform: Platform; username: string }) {
  const s = score(o);
  return (
    <div>
      <button onClick={onToggle} className="grid w-full grid-cols-[1fr_auto_auto] items-center gap-4 py-3.5 text-left sm:grid-cols-[1fr_160px_56px_56px_16px]">
        <div className="min-w-0">
          <div className="truncate text-[length:calc(15px*var(--ts))] font-medium">{o.family}</div>
          <div className="text-xs text-muted tnum">
            {o.n} games {o.avgOpp ? `· avg opp ${o.avgOpp}` : ""}
          </div>
        </div>
        <div className="hidden sm:block">
          <ResultBar rec={o} height={6} />
        </div>
        <span className="text-right font-semibold tnum" style={{ color: scoreColor(s) }}>
          {fmtPct(s)}
        </span>
        <span className="hidden text-right text-xs text-muted sm:block">{o.eco}</span>
        <ChevronDown className={`h-4 w-4 text-faint transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="fade pb-4">
          <div className="space-y-1.5 border-l border-line-strong pl-4">
            {o.variations.map((v) => (
              <div key={v.name} className="flex items-center gap-3 text-xs">
                <span className="truncate text-muted">{v.name}</span>
                <span className="ml-auto shrink-0 text-faint tnum">{v.n}×</span>
                <span className="w-10 shrink-0 text-right font-medium tnum" style={{ color: scoreColor(v.score) }}>
                  {fmtPct(v.score)}
                </span>
              </div>
            ))}
          </div>
          {o.sampleGame && (
            <Link href={gameHref(platform, username, o.sampleGame)} className="mt-3 inline-block text-xs font-medium text-gold">
              Review the latest game →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
