"use client";

import { Chessboard } from "react-chessboard";
import { CLS_META, type Cls } from "@/lib/review";

export interface BoardArrow {
  from: string;
  to: string;
  color?: string;
}

export interface BoardProps {
  fen: string;
  orientation?: "white" | "black";
  lastMove?: { from: string; to: string };
  check?: string;
  arrows?: BoardArrow[];
  badge?: { square: string; cls: Cls };
  /** enable moving: return true to accept */
  onMove?: (from: string, to: string) => boolean;
  selected?: string | null;
  onSquareClick?: (square: string) => void;
  hints?: string[];
  /** highlight rings: square -> color */
  marks?: Record<string, string>;
  id?: string;
  rounded?: boolean;
}

function squarePos(square: string, orientation: "white" | "black") {
  const f = square.charCodeAt(0) - 97;
  const r = Number(square[1]);
  return orientation === "white" ? { x: f, y: 8 - r } : { x: 7 - f, y: r - 1 };
}

export function Board({ fen, orientation = "white", lastMove, check, arrows, badge, onMove, selected, onSquareClick, hints, marks, id = "board", rounded = true }: BoardProps) {
  const squareStyles: Record<string, React.CSSProperties> = {};
  if (lastMove) {
    squareStyles[lastMove.from] = { background: "rgb(232 180 79 / 0.38)" };
    squareStyles[lastMove.to] = { background: "rgb(232 180 79 / 0.52)" };
  }
  if (selected) squareStyles[selected] = { background: "rgb(96 165 250 / 0.5)" };
  for (const h of hints ?? []) squareStyles[h] = { ...squareStyles[h], backgroundImage: "radial-gradient(circle, rgb(0 0 0 / 0.28) 22%, transparent 24%)" };
  for (const [sq, col] of Object.entries(marks ?? {})) squareStyles[sq] = { ...squareStyles[sq], boxShadow: `inset 0 0 0 4px ${col}`, backgroundImage: `radial-gradient(circle, ${col}55 0%, transparent 70%)` };
  if (check) squareStyles[check] = { background: "radial-gradient(circle, rgb(248 113 113 / 0.95) 0%, rgb(248 113 113 / 0.45) 45%, transparent 72%)" };

  const pos = badge ? squarePos(badge.square, orientation) : null;
  const meta = badge ? CLS_META[badge.cls] : null;

  return (
    <div className="board-wrap relative w-full select-none">
      <Chessboard
        options={{
          id,
          position: fen,
          boardOrientation: orientation,
          allowDragging: !!onMove,
          allowDrawingArrows: false,
          showAnimations: true,
          animationDurationInMs: 160,
          darkSquareStyle: { backgroundColor: "#8f7350" },
          lightSquareStyle: { backgroundColor: "#ead9b8" },
          squareStyles,
          arrows: (arrows ?? []).map((a) => ({ startSquare: a.from, endSquare: a.to, color: a.color ?? "rgb(74 222 128 / 0.85)" })),
          boardStyle: { borderRadius: rounded ? 8 : 0, overflow: "hidden" },
          darkSquareNotationStyle: { color: "#ead9b8", fontWeight: 600, fontSize: 10 },
          lightSquareNotationStyle: { color: "#8f7350", fontWeight: 600, fontSize: 10 },
          onPieceDrop: onMove ? ({ sourceSquare, targetSquare }) => (targetSquare ? onMove(sourceSquare, targetSquare) : false) : undefined,
          onSquareClick: onSquareClick ? ({ square }) => onSquareClick(square) : undefined,
        }}
      />
      {pos && meta && (
        <div
          key={`${badge!.square}-${badge!.cls}`}
          className="pointer-events-none absolute z-10 grid h-[7%] min-h-5 w-[7%] min-w-5 place-items-center rounded-full text-[clamp(9px,2.2vw,13px)] font-bold text-black shadow-lg ring-2 ring-black/20"
          style={{
            left: `${((pos.x + 1) / 8) * 100}%`,
            top: `${(pos.y / 8) * 100}%`,
            transform: "translate(-62%, -38%)",
            background: meta.color,
            animation: "pop .25s cubic-bezier(.2,.9,.3,1.4) both",
          }}
        >
          {meta.symbol}
        </div>
      )}
      <style>{`@keyframes pop{from{transform:translate(-62%,-38%) scale(.3);opacity:0}}`}</style>
    </div>
  );
}
