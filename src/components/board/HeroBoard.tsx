"use client";

import { useEffect, useMemo, useState } from "react";
import { buildPlies } from "@/lib/replay";
import { Board } from "./Board";

// Morphy vs. Duke Karl of Brunswick & Count Isouard, Paris 1858 — "The Opera Game"
const OPERA = "e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#".split(" ");

export function HeroBoard() {
  const { start, plies } = useMemo(() => buildPlies(OPERA), []);
  const [i, setI] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setI((x) => (x >= plies.length + 3 ? 0 : x + 1)), i === 0 ? 1400 : i >= plies.length ? 1500 : 850);
    return () => clearTimeout(t);
  }, [i, plies.length]);

  const shown = Math.min(i, plies.length);
  const cur = shown ? plies[shown - 1] : null;
  const moveNo = Math.ceil(shown / 2);

  return (
    <div className="relative">
      <div className="absolute -inset-10 -z-10 rounded-full bg-gold/10 blur-3xl" />
      <div className="rounded-[22px] border border-line-strong bg-surface/80 p-3 shadow-2xl backdrop-blur">
        <Board fen={cur?.fen ?? start} lastMove={cur ? { from: cur.from, to: cur.to } : undefined} check={cur?.check} id="hero" />
      </div>

      <div className="absolute -left-4 top-10 hidden rounded-2xl border border-line-strong bg-surface-2/90 px-4 py-3 shadow-xl backdrop-blur sm:block" style={{ animation: "float 6s ease-in-out infinite" }}>
        <div className="eyebrow">Now playing</div>
        <div className="mt-1 font-display text-lg italic">The Opera Game</div>
        <div className="text-[length:calc(11px*var(--ts))] text-muted">Morphy · Paris, 1858</div>
      </div>

      <div className="absolute -right-4 bottom-16 hidden rounded-2xl border border-line-strong bg-surface-2/90 px-4 py-3 shadow-xl backdrop-blur sm:block" style={{ animation: "float 7s ease-in-out -2s infinite" }}>
        <div className="eyebrow">Move</div>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-2xl font-semibold tnum">{moveNo || "–"}</span>
          <span className="font-mono text-sm text-gold">{cur?.san ?? "start"}</span>
        </div>
        <div className="mt-2 h-1 w-32 overflow-hidden rounded-full bg-surface-3">
          <div className="h-full rounded-full bg-gold transition-[width] duration-500" style={{ width: `${(shown / plies.length) * 100}%` }} />
        </div>
      </div>
      <style>{`@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}`}</style>
    </div>
  );
}
