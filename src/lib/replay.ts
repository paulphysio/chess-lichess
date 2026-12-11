import { Chess } from "chess.js";

export interface Ply {
  san: string;
  fen: string;
  from: string;
  to: string;
  check?: string;
  material: number; // white minus black
  captured?: string;
}

const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function material(chess: Chess) {
  let m = 0;
  for (const row of chess.board()) for (const sq of row) if (sq) m += (sq.color === "w" ? 1 : -1) * VALUE[sq.type];
  return m;
}

function kingSquare(chess: Chess) {
  const turn = chess.turn();
  for (const row of chess.board()) for (const sq of row) if (sq && sq.type === "k" && sq.color === turn) return sq.square;
  return undefined;
}

export function buildPlies(moves: string[], initialFen?: string): { start: string; startMaterial: number; plies: Ply[]; error?: string } {
  const chess = initialFen ? new Chess(initialFen) : new Chess();
  const start = chess.fen();
  const startMaterial = material(chess);
  const plies: Ply[] = [];
  for (const san of moves) {
    try {
      const mv = chess.move(san);
      plies.push({
        san: mv.san,
        fen: chess.fen(),
        from: mv.from,
        to: mv.to,
        check: chess.inCheck() ? kingSquare(chess) : undefined,
        material: material(chess),
        captured: mv.captured,
      });
    } catch {
      return { start, startMaterial, plies, error: `Could not read move "${san}"` };
    }
  }
  return { start, startMaterial, plies };
}
