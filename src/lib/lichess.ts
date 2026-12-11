import "server-only";
import { getJson, getText, UpstreamError } from "./http";
import { openingFamily } from "./pgn";
import type { Game, PlayerData, RatingSeries, RatingSummary, Result, TimeClass } from "./types";

const API = "https://lichess.org/api";
const MAX_GAMES = 200;

interface LiPerf {
  games: number;
  rating: number;
  rd: number;
  prog: number;
  prov?: boolean;
}

interface LiUser {
  id: string;
  username: string;
  title?: string;
  createdAt?: number;
  seenAt?: number;
  patron?: boolean;
  disabled?: boolean;
  tosViolation?: boolean;
  url: string;
  perfs?: Record<string, LiPerf | { runs: number; score: number }>;
  profile?: { flag?: string; country?: string; bio?: string; realName?: string; firstName?: string; lastName?: string; location?: string };
  playTime?: { total: number };
  count?: { all: number; rated: number; win: number; loss: number; draw: number };
  followers?: number;
}

interface LiPlayer {
  user?: { name: string; id: string; title?: string };
  aiLevel?: number;
  rating?: number;
  ratingDiff?: number;
  analysis?: { accuracy?: number };
}

interface LiGame {
  id: string;
  rated: boolean;
  variant: string;
  speed: string;
  createdAt: number;
  lastMoveAt: number;
  status: string;
  players: { white: LiPlayer; black: LiPlayer };
  winner?: "white" | "black";
  opening?: { eco: string; name: string };
  moves?: string;
  clock?: { initial: number; increment: number };
  daysPerTurn?: number;
  initialFen?: string;
  clocks?: number[];
}

const SPEED: Record<string, TimeClass> = {
  ultraBullet: "bullet",
  bullet: "bullet",
  blitz: "blitz",
  rapid: "rapid",
  classical: "classical",
  correspondence: "daily",
};

const STATUS: Record<string, string> = {
  mate: "Checkmate",
  resign: "Resignation",
  outoftime: "Timeout",
  timeout: "Abandoned",
  draw: "Agreement",
  stalemate: "Stalemate",
  cheat: "Cheat detected",
  variantEnd: "Variant end",
  insufficientMaterialClaim: "Insufficient material",
};

function normalizeGame(g: LiGame, me: string): Game | null {
  if (g.variant !== "standard" && g.variant !== "fromPosition") return null;
  if (["aborted", "noStart", "created", "started", "unknownFinish"].includes(g.status)) return null;

  const isWhite = g.players.white.user?.id === me;
  const mine = isWhite ? g.players.white : g.players.black;
  const theirs = isWhite ? g.players.black : g.players.white;
  const color = isWhite ? "white" : "black";

  const result: Result = !g.winner ? "draw" : g.winner === color ? "win" : "loss";
  let termination = STATUS[g.status] ?? "Other";
  if (g.status === "draw" && result === "draw") termination = "Agreement";
  if (result === "draw" && g.status === "outoftime") termination = "Timeout vs. insufficient";

  const name = g.opening?.name ?? "Unknown opening";
  const timeControl = g.clock
    ? `${g.clock.initial}+${g.clock.increment}`
    : g.daysPerTurn
      ? `1/${g.daysPerTurn * 86400}`
      : "-";

  return {
    id: g.id,
    url: `https://lichess.org/${g.id}${isWhite ? "" : "/black"}`,
    timeClass: SPEED[g.speed] ?? "other",
    timeControl,
    rated: g.rated,
    variant: g.variant,
    endTime: g.lastMoveAt,
    color,
    rating: mine.rating,
    ratingDiff: mine.ratingDiff,
    opponent: {
      username: theirs.user?.name ?? (theirs.aiLevel ? `Stockfish level ${theirs.aiLevel}` : "Anonymous"),
      rating: theirs.rating,
      title: theirs.user?.title,
    },
    result,
    termination,
    opening: { eco: g.opening?.eco, name, family: openingFamily(name) },
    moves: g.moves ? g.moves.split(" ") : [],
    accuracy: mine.analysis?.accuracy,
    opponentAccuracy: theirs.analysis?.accuracy,
    initialFen: g.initialFen,
    clocks: g.clocks?.map((c) => c / 100),
    base: g.clock?.initial,
    inc: g.clock?.increment,
  };
}

export async function fetchLichess(usernameRaw: string, opts: { maxGames: number } = { maxGames: MAX_GAMES }): Promise<PlayerData> {
  const id = usernameRaw.toLowerCase();
  const u = encodeURIComponent(id);

  // Lichess asks API clients to make one request at a time, so these run sequentially.
  const user = await getJson<LiUser>(`${API}/user/${u}`);
  if (!user?.id) throw new UpstreamError("Player not found", 404);
  if (user.disabled) throw new UpstreamError("This Lichess account is closed", 404);

  type Hist = { name: string; points: [number, number, number, number][] }[];
  const getHistory = () => getJson<Hist>(`${API}/user/${u}/rating-history`);
  const history: Hist = opts.maxGames < 50 ? [] : await getHistory().catch(async () => {
    await new Promise((r) => setTimeout(r, 1500));
    return getHistory().catch(() => []);
  });

  const ndjson = opts.maxGames === 0 ? "" : await getText(
    `${API}/games/user/${u}?max=${opts.maxGames}&opening=true&accuracy=true&moves=true&clocks=true&evals=false&pgnInJson=false&tags=false`,
    { headers: { Accept: "application/x-ndjson" } },
  ).catch(() => "");

  const games = ndjson
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      try {
        return normalizeGame(JSON.parse(line) as LiGame, user.id);
      } catch {
        return null;
      }
    })
    .filter((g): g is Game => g !== null)
    .sort((a, b) => b.endTime - a.endTime);

  const order: [string, TimeClass | "puzzle", string][] = [
    ["bullet", "bullet", "Bullet"],
    ["blitz", "blitz", "Blitz"],
    ["rapid", "rapid", "Rapid"],
    ["classical", "classical", "Classical"],
    ["correspondence", "daily", "Correspondence"],
    ["puzzle", "puzzle", "Puzzles"],
  ];

  const historyByName = new Map(history.map((h) => [h.name.toLowerCase(), h.points]));
  const peak = (name: string) => {
    const pts = historyByName.get(name);
    if (!pts?.length) return undefined;
    let best = pts[0];
    for (const p of pts) if (p[3] > best[3]) best = p;
    return { rating: best[3], date: Date.UTC(best[0], best[1], best[2]) };
  };

  const ratings: RatingSummary[] = [];
  for (const [perfKey, key, label] of order) {
    const p = user.perfs?.[perfKey] as LiPerf | undefined;
    if (!p || !("rating" in p) || p.games === 0) continue;
    const pk = peak(label.toLowerCase());
    ratings.push({
      key,
      label,
      current: p.rating,
      best: pk?.rating,
      bestDate: pk?.date,
      games: p.games,
      rd: p.rd,
      prog: p.prog,
      provisional: p.prov,
    });
  }
  const storm = user.perfs?.storm as { runs: number; score: number } | undefined;
  if (storm?.score) ratings.push({ key: "puzzle_rush", label: "Puzzle Storm", current: storm.score, games: storm.runs });

  const series: RatingSeries[] = [];
  for (const [, key, label] of order) {
    if (key === "puzzle") continue;
    const pts = historyByName.get(label.toLowerCase());
    if (!pts?.length) continue;
    series.push({
      key: key as TimeClass,
      label,
      points: pts.map(([y, m, d, r]) => ({ t: Date.UTC(y, m, d), rating: r })),
    });
  }

  // Some accounts return an empty history: rebuild it from the games we have.
  if (!series.length) {
    const byClass = new Map<TimeClass, RatingSeries>();
    for (const g of [...games].reverse()) {
      if (!g.rated || g.rating == null || g.timeClass === "other") continue;
      if (!byClass.has(g.timeClass)) byClass.set(g.timeClass, { key: g.timeClass, label: g.timeClass[0].toUpperCase() + g.timeClass.slice(1), points: [] });
      byClass.get(g.timeClass)!.points.push({ t: g.endTime, rating: g.rating + (g.ratingDiff ?? 0) });
    }
    series.push(...byClass.values());
  }

  const flag = user.profile?.flag ?? user.profile?.country;

  return {
    profile: {
      platform: "lichess",
      username: user.username,
      displayName:
        user.profile?.realName ??
        ([user.profile?.firstName, user.profile?.lastName].filter(Boolean).join(" ") || undefined),
      title: user.title,
      countryCode: flag && /^[A-Z]{2}$/.test(flag) ? flag : undefined,
      joined: user.createdAt,
      lastOnline: user.seenAt,
      followers: user.followers,
      url: user.url,
      bio: user.profile?.bio,
      isPatron: user.patron,
      totalGames: user.count?.all,
      playTimeSeconds: user.playTime?.total,
    },
    ratings,
    history: series,
    games,
    fetchedAt: Date.now(),
    sampleNote: `last ${games.length} games`,
  };
}

export async function fetchLichessGame(usernameRaw: string, id: string): Promise<Game> {
  const raw = await getJson<LiGame>(
    `https://lichess.org/game/export/${encodeURIComponent(id)}?moves=true&clocks=true&opening=true&accuracy=true&evals=false`,
  );
  const g = normalizeGame(raw, usernameRaw.toLowerCase());
  if (!g) throw new UpstreamError("This game can't be analysed (variant or unfinished)", 404);
  return g;
}
