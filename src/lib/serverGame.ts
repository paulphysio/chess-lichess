import { cache } from "react";
import { fetchChessCom, fetchChessComGame } from "./chesscom";
import { fetchLichess, fetchLichessGame } from "./lichess";
import type { Game, Profile } from "./types";

/** Server-side game + player profile lookup for metadata and share images. */
export const loadGame = cache(async (platform: string, username: string, id: string): Promise<{ game: Game; me?: Profile } | null> => {
  if (!/^[A-Za-z0-9_-]{2,30}$/.test(username) || !/^[A-Za-z0-9-]{4,64}$/.test(id)) return null;
  try {
    const [game, me] = await Promise.all([
      platform === "lichess" ? fetchLichessGame(username, id) : fetchChessComGame(username, id),
      (platform === "lichess" ? fetchLichess(username, { maxGames: 0 }) : fetchChessCom(username, { maxGames: 0, maxMonths: 0 })).then((d) => d.profile).catch(() => undefined),
    ]);
    return { game, me };
  } catch {
    return null;
  }
});

export function gameSides(game: Game, me: Profile | undefined, username: string) {
  const mine = { name: me?.username ?? username, rating: game.rating, title: me?.title, avatar: me?.avatar };
  const opp = { name: game.opponent.username, rating: game.opponent.rating, title: game.opponent.title, avatar: undefined as string | undefined };
  const white = game.color === "white" ? mine : opp;
  const black = game.color === "white" ? opp : mine;
  const whiteResult = game.result === "draw" ? "½" : (game.result === "win") === (game.color === "white") ? "1" : "0";
  const blackResult = whiteResult === "½" ? "½" : whiteResult === "1" ? "0" : "1";
  const winner = game.result === "draw" ? null : game.result === "win" ? mine.name : opp.name;
  const accWhite = game.color === "white" ? game.accuracy : game.opponentAccuracy;
  const accBlack = game.color === "white" ? game.opponentAccuracy : game.accuracy;
  return { white, black, whiteResult, blackResult, winner, accWhite, accBlack };
}
