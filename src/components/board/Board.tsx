"use client";

import { Chessboard } from "react-chessboard";

export interface BoardProps {
  fen: string;
  orientation?: "white" | "black";
  lastMove?: { from: string; to: string };
  check?: string;
  id?: string;
}

/** Thin wrapper so the rest of the app doesn't depend on react-chessboard's API shape. */
export function Board({ fen, orientation = "white", lastMove, check, id = "board" }: BoardProps) {
  const squareStyles: Record<string, React.CSSProperties> = {};
  if (lastMove) {
    squareStyles[lastMove.from] = { background: "rgb(230 180 80 / 0.42)" };
    squareStyles[lastMove.to] = { background: "rgb(230 180 80 / 0.55)" };
  }
  if (check) squareStyles[check] = { background: "radial-gradient(circle, rgb(248 113 113 / 0.95) 0%, rgb(248 113 113 / 0.5) 40%, transparent 72%)" };

  return (
    <Chessboard
      options={{
        id,
        position: fen,
        boardOrientation: orientation,
        allowDragging: false,
        showAnimations: true,
        animationDurationInMs: 180,
        darkSquareStyle: { backgroundColor: "#9c7b55" },
        lightSquareStyle: { backgroundColor: "#e9dcc0" },
        squareStyles,
        boardStyle: { borderRadius: 10, overflow: "hidden", boxShadow: "0 30px 80px -20px rgb(0 0 0 / 0.8)" },
        darkSquareNotationStyle: { color: "#e9dcc0", fontWeight: 600, fontSize: 11 },
        lightSquareNotationStyle: { color: "#9c7b55", fontWeight: 600, fontSize: 11 },
      }}
    />
  );
}
