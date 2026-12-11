import "server-only";
import { getJson, UpstreamError } from "./http";
import { openingFamily, openingFromEcoUrl, pgnHeader, pgnMoves } from "./pgn";
import type { Game, PlayerData, RatingSeries, RatingSummary, Result, TimeClass } from "./types";

const API = "https://api.chess.com/pub";
const MAX_GAMES = 500;
const MAX_MONTHS = 6;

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

  return {
    id: g.uuid ?? g.url,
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
  };
}

function countryCode(url?: string): string | undefined {
  const code = url?.split("/").pop();
  return code && /^[A-Z]{2}$/.test(code) ? code : undefined;
}

export async function fetchChessCom(usernameRaw: string): Promise<PlayerData> {
  const username = usernameRaw.toLowerCase();
  const u = encodeURIComponent(username);

  const [profile, stats, archives] = await Promise.all([
    getJson<CcProfile>(`${API}/player/${u}`),
    getJson<CcStats>(`${API}/player/${u}/stats`),
    getJson<{ archives: string[] }>(`${API}/player/${u}/games/archives`).catch(() => ({ archives: [] })),
  ]);
  if (!profile?.username) throw new UpstreamError("Player not found", 404);

  // Newest archives first, two at a time, until we have enough games.
  const months = [...archives.archives].reverse().slice(0, MAX_MONTHS);
  const raw: CcGame[] = [];
  let monthsUsed = 0;
  for (let i = 0; i < months.length && raw.length < MAX_GAMES; i += 2) {
    const batch = months.slice(i, i + 2);
    const results = await Promise.all(
      batch.map((m) => getJson<{ games: CcGame[] }>(m).catch(() => ({ games: [] as CcGame[] }))),
    );
    for (const r of results) raw.push(...r.games.reverse());
    monthsUsed += batch.length;
  }

  const games = raw
    .sort((a, b) => b.end_time - a.end_time)
    .slice(0, MAX_GAMES)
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
  if (stats.puzzle_rush?.best)
    ratings.push({ key: "puzzle_rush", label: "Puzzle Rush", current: stats.puzzle_rush.best.score });

  // Chess.com has no rating-history endpoint: rebuild it from the games we loaded.
  const byClass = new Map<TimeClass, RatingSeries>();
  for (const g of [...games].reverse()) {
    if (!g.rated || g.rating == null || g.timeClass === "other") continue;
    if (!byClass.has(g.timeClass))
      byClass.set(g.timeClass, {
        key: g.timeClass,
        label: g.timeClass[0].toUpperCase() + g.timeClass.slice(1),
        points: [],
      });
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
    sampleNote:
      monthsUsed <= 1 ? "this month's games" : `games from the last ${monthsUsed} months (up to ${MAX_GAMES})`,
  };
}
