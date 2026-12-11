/* Opening book: every position reached in Lichess's named-opening lines (lichess-org/chess-openings, CC0),
   stored as 32-bit FNV-1a hashes of "board turn castling". Rebuild with the make-book script. */
import BOOK from "./book.json";

let set: Set<number> | null = null;

function load() {
  if (set) return set;
  const bin = typeof atob === "function" ? atob(BOOK.data) : Buffer.from(BOOK.data, "base64").toString("binary");
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  set = new Set(new Uint32Array(bytes.buffer));
  return set;
}

function fnv(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Is this position (after a move) known opening theory? */
export function isBookFen(fen: string) {
  return load().has(fnv(fen.split(" ").slice(0, 3).join(" ")));
}

/** Book moves can't be later than this ply. */
export const BOOK_MAX_PLY: number = BOOK.maxPly;
