import "server-only";
import { getJson, UpstreamError } from "./http";
import { openingFamily, openingFromEcoUrl, pgnHeader, pgnMoves } from "./pgn";
import type { Game, PlayerData, RatingSeries, RatingSummary, Result, TimeClass } from "./types";

const API = "https://api.chess.com/pub";

export interface FetchOptions {
  maxGames: number;
  maxMonths: number;
}

export const FULL: FetchOptions = { maxGames: 500, maxMonths: 6 };
export const LITE: FetchOptions = { maxGames: 40, maxMonths: 2 };

interface CcProfile {
  avatar?: string;
  url: string;
  name?: string;
  username: string;
  title?: string;
  followers?: number;
  country?: string;
  last_online?: number;
  joined?: number;
  is_streamer?: boolean;
  league?: string;
  status?: string;
}

interface CcPerf {
  last?: { rating: number; date: number; rd?: number };
  best?: { rating: number; date: number; game?: string };
  record?: { win: number; loss: number; draw: number };
}

interface CcStats {
  chess_bullet?: CcPerf;
  chess_blitz?: CcPerf;
  chess_rapid?: CcPerf;
  chess_daily?: CcPerf;
  tactics?: { highest?: { rating: number; date: number } };
  puzzle_rush?: { best?: { score: number } };
}

interface CcSide {
  rating: number;
  result: string;
  username: string;
}

interface CcGame {
  url: string;
  pgn?: string;
  time_control: string;
  end_time: number;
  rated: boolean;
  accuracies?: { white?: number; black?: number };
  uuid?: string;
  initial_setup?: string;
  time_class: string;
  rules: string;
  white: CcSide;
  black: CcSide;
  eco?: string;
}

const DRAWS = new Set(["agreed", "repetition", "stalemate", "insufficient", "50move", "timevsinsufficient"]);

const TERMINATION: Record<string, string> = {
  checkmated: "Checkmate",
  resigned: "Resignation",
  timeout: "Timeout",
  abandoned: "Abandoned",
  agreed: "Agreement",
  repetition: "Repetition",
  stalemate: "Stalemate",
  insufficient: "Insufficient material",
  timevsinsufficient: "Timeout vs. insufficient",
  "50move": "50-move rule",
};

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

function pgnClocks(pgn: string): number[] | undefined {
  const out: number[] = [];
  const re = /%clk (\d+):(\d+):(\d+(?:\.\d+)?)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(pgn))) out.push(Math.round((+m[1] * 3600 + +m[2] * 60 + +m[3]) * 10) / 10);
  return out.length ? out : undefined;
}

function normalizeGame(g: CcGame, me: string): Game | null {
  if (g.rules !== "chess") return null;
  const isWhite = g.white.username.toLowerCase() === me;
  const mine = isWhite ? g.white : g.black;
  const theirs = isWhite ? g.black : g.white;

  let result: Result;
  let termination: string;
  if (mine.result === "win") {
    result = "win";
    termination = TERMINATION[theirs.result] ?? "Win";
  } else if (DRAWS.has(mine.result)) {
    result = "draw";
    termination = TERMINATION[mine.result] ?? "Draw";
  } else {
    result = "loss";
    termination = TERMINATION[mine.result] ?? "Loss";
  }

  const pgn = g.pgn ?? "";
  const ecoUrl = g.eco ?? pgnHeader(pgn, "ECOUrl");
  const openingName = openingFromEcoUrl(ecoUrl) ?? "Unknown opening";
  const tc = g.time_class as TimeClass;
  const fen = pgnHeader(pgn, "FEN");
  const live = !g.time_control.includes("/");
  const [base, inc] = live ? g.time_control.split("+").map(Number) : [undefined, undefined];

  return {
    id: g.uuid ?? g.url.split("/").pop()!,
    url: g.url,
    timeClass: ["bullet", "blitz", "rapid", "daily"].includes(tc) ? tc : "other",
    timeControl: g.time_control,
    rated: g.rated,
    variant: "standard",
    endTime: g.end_time * 1000,
    color: isWhite ? "white" : "black",
    rating: mine.rating,
    opponent: { username: theirs.username, rating: theirs.rating },
    result,
    termination,
    opening: { eco: pgnHeader(pgn, "ECO"), name: openingName, family: openingFamily(openingName) },
    moves: pgnMoves(pgn),
    accuracy: isWhite ? g.accuracies?.white : g.accuracies?.black,
    opponentAccuracy: isWhite ? g.accuracies?.black : g.accuracies?.white,
    initialFen: fen && fen !== START_FEN ? fen : undefined,
    clocks: live ? pgnClocks(pgn) : undefined,
    base,
    inc: inc || 0,
  };
}

function countryCode(url?: string): string | undefined {
  const code = url?.split("/").pop();
  return code && /^[A-Z]{2}$/.test(code) ? code : undefined;
}

async function loadArchives(u: string) {
  return getJson<{ archives: string[] }>(`${API}/player/${u}/games/archives`).catch(() => ({ archives: [] as string[] }));
}

export async function fetchChessCom(usernameRaw: string, opts: FetchOptions = FULL): Promise<PlayerData> {
  const username = usernameRaw.toLowerCase();
  const u = encodeURIComponent(username);

  const [profile, stats, archives] = await Promise.all([
    getJson<CcProfile>(`${API}/player/${u}`),
    getJson<CcStats>(`${API}/player/${u}/stats`),
    opts.maxGames > 0 ? loadArchives(u) : Promise.resolve({ archives: [] as string[] }),
  ]);
  if (!profile?.username) throw new UpstreamError("Player not found", 404);

  // Newest archives first, two at a time, until we have enough games.
  const months = [...archives.archives].reverse().slice(0, opts.maxMonths);
  const raw: CcGame[] = [];
  let monthsUsed = 0;
  for (let i = 0; i < months.length && raw.length < opts.maxGames; i += 2) {
    const batch = months.slice(i, i + 2);
    const results = await Promise.all(
      batch.map((m) => getJson<{ games: CcGame[] }>(m).catch(() => ({ games: [] as CcGame[] }))),
    );
    for (const r of results) raw.push(...r.games.reverse());
    monthsUsed += batch.length;
  }

  const games = raw
    .sort((a, b) => b.end_time - a.end_time)
    .slice(0, opts.maxGames)
    .map((g) => normalizeGame(g, username))
    .filter((g): g is Game => g !== null);

  const perfs: [TimeClass, string, CcPerf | undefined][] = [
    ["bullet", "Bullet", stats.chess_bullet],
    ["blitz", "Blitz", stats.chess_blitz],
    ["rapid", "Rapid", stats.chess_rapid],
    ["daily", "Daily", stats.chess_daily],
  ];

  const ratings: RatingSummary[] = perfs
    .filter(([, , p]) => p?.last)
    .map(([key, label, p]) => {
      const rec = p!.record;
      return {
        key,
        label,
        current: p!.last!.rating,
        best: p!.best?.rating,
        bestDate: p!.best?.date ? p!.best.date * 1000 : undefined,
        bestGameUrl: p!.best?.game,
        rd: p!.last!.rd,
        win: rec?.win,
        loss: rec?.loss,
        draw: rec?.draw,
        games: rec ? rec.win + rec.loss + rec.draw : undefined,
      };
    });
  if (stats.tactics?.highest)
    ratings.push({ key: "puzzle", label: "Puzzles", current: stats.tactics.highest.rating, best: stats.tactics.highest.rating });
  if (stats.puzzle_rush?.best) ratings.push({ key: "puzzle_rush", label: "Puzzle Rush", current: stats.puzzle_rush.best.score });

  // Chess.com has no rating-history endpoint: rebuild it from the games we loaded.
  const byClass = new Map<TimeClass, RatingSeries>();
  for (const g of [...games].reverse()) {
    if (!g.rated || g.rating == null || g.timeClass === "other") continue;
    if (!byClass.has(g.timeClass))
      byClass.set(g.timeClass, { key: g.timeClass, label: g.timeClass[0].toUpperCase() + g.timeClass.slice(1), points: [] });
    byClass.get(g.timeClass)!.points.push({ t: g.endTime, rating: g.rating });
  }

  const totalGames = ratings.reduce((s, r) => s + (r.games ?? 0), 0);

  return {
    profile: {
      platform: "chesscom",
      username: profile.username,
      displayName: profile.name,
      avatar: profile.avatar,
      title: profile.title,
      countryCode: countryCode(profile.country),
      joined: profile.joined ? profile.joined * 1000 : undefined,
      lastOnline: profile.last_online ? profile.last_online * 1000 : undefined,
      followers: profile.followers,
      url: profile.url,
      isStreamer: profile.is_streamer,
      totalGames: totalGames || undefined,
      league: profile.league,
    },
    ratings,
    history: [...byClass.values()],
    games,
    fetchedAt: Date.now(),
    sampleNote: monthsUsed <= 1 ? "this month's games" : `games from the last ${monthsUsed} months (up to ${opts.maxGames})`,
  };
}

/** Find one game by id in the player's three most recent monthly archives. */
export async function fetchChessComGame(usernameRaw: string, id: string): Promise<Game> {
  const username = usernameRaw.toLowerCase();
  const { archives } = await loadArchives(encodeURIComponent(username));
  for (const month of [...archives].reverse().slice(0, 3)) {
    const { games } = await getJson<{ games: CcGame[] }>(month).catch(() => ({ games: [] as CcGame[] }));
    const hit = games.find((g) => g.uuid === id || g.url.endsWith(`/${id}`));
    if (hit) {
      const g = normalizeGame(hit, username);
      if (g) return g;
    }
  }
  throw new UpstreamError("Game not found in recent archives", 404);
}
