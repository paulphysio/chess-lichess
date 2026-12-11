export type Platform = "chesscom" | "lichess";

export type TimeClass = "bullet" | "blitz" | "rapid" | "daily" | "classical" | "other";

export type Result = "win" | "loss" | "draw";

export type Color = "white" | "black";

export interface Profile {
  platform: Platform;
  username: string;
  displayName?: string;
  avatar?: string;
  title?: string;
  countryCode?: string;
  countryName?: string;
  joined?: number;
  lastOnline?: number;
  followers?: number;
  url: string;
  bio?: string;
  isStreamer?: boolean;
  isPatron?: boolean;
  totalGames?: number;
  playTimeSeconds?: number;
  league?: string;
}

export interface RatingSummary {
  key: TimeClass | "puzzle" | "puzzle_rush" | "tactics";
  label: string;
  current?: number;
  best?: number;
  bestDate?: number;
  bestGameUrl?: string;
  games?: number;
  win?: number;
  loss?: number;
  draw?: number;
  rd?: number;
  prog?: number;
  provisional?: boolean;
}

export interface RatingPoint {
  t: number;
  rating: number;
}

export interface RatingSeries {
  key: TimeClass;
  label: string;
  points: RatingPoint[];
}

export interface Game {
  id: string;
  url: string;
  timeClass: TimeClass;
  timeControl: string;
  rated: boolean;
  variant: string;
  endTime: number;
  color: Color;
  rating?: number;
  ratingDiff?: number;
  opponent: { username: string; rating?: number; title?: string };
  result: Result;
  /** How the game ended, e.g. checkmate, resignation, timeout, agreement */
  termination: string;
  opening: { eco?: string; name: string; family: string };
  moves: string[];
  accuracy?: number;
  opponentAccuracy?: number;
  initialFen?: string;
  /** Seconds left on the mover's clock after each ply (both sides interleaved). */
  clocks?: number[];
  /** Base time and increment in seconds (live games only). */
  base?: number;
  inc?: number;
}

export interface PlayerData {
  profile: Profile;
  ratings: RatingSummary[];
  history: RatingSeries[];
  games: Game[];
  fetchedAt: number;
  /** Describes the window the game sample covers, e.g. "last 3 months" */
  sampleNote: string;
}

export interface ApiError {
  error: string;
  status: number;
}
