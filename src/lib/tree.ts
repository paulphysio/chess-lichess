import type { Color, Game } from "./types";
import { add, emptyRecord, type Record3 } from "./analytics";

export interface TreeNode {
  san: string;
  rec: Record3;
  children: Map<string, TreeNode>;
  lastGame?: Game;
}

const MAX_PLIES = 20;

/** Build a move tree of the player's games with one color. */
export function buildTree(games: Game[], color: Color): TreeNode {
  const root: TreeNode = { san: "", rec: emptyRecord(), children: new Map() };
  for (const g of games) {
    if (g.color !== color || g.initialFen) continue;
    let node = root;
    add(node.rec, g.result);
    for (const san of g.moves.slice(0, MAX_PLIES)) {
      let next = node.children.get(san);
      if (!next) {
        next = { san, rec: emptyRecord(), children: new Map() };
        node.children.set(san, next);
      }
      add(next.rec, g.result);
      if (!next.lastGame || g.endTime > next.lastGame.endTime) next.lastGame = g;
      node = next;
    }
  }
  return root;
}

export function nodeAt(root: TreeNode, path: string[]) {
  let n: TreeNode | undefined = root;
  for (const s of path) n = n?.children.get(s);
  return n;
}

/** Lines (sequences) where the player scores badly with enough games — "leaks". */
export function findLeaks(root: TreeNode, minGames = 4, maxScore = 0.4) {
  const out: { path: string[]; rec: Record3 }[] = [];
  const walk = (n: TreeNode, path: string[]) => {
    for (const c of n.children.values()) {
      const p = [...path, c.san];
      const s = (c.rec.win + c.rec.draw / 2) / c.rec.n;
      if (c.rec.n >= minGames && s <= maxScore && p.length >= 2) {
        // keep the shortest path that shows the problem
        if (!out.some((o) => p.join(" ").startsWith(o.path.join(" ")))) out.push({ path: p, rec: c.rec });
      }
      if (c.rec.n >= minGames) walk(c, p);
    }
  };
  walk(root, []);
  return out.sort((a, b) => b.rec.n - a.rec.n).slice(0, 6);
}
