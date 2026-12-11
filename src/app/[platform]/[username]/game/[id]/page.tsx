import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReviewView } from "@/components/review/ReviewView";
import { loadGame, gameSides } from "@/lib/serverGame";
import type { Platform } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/[platform]/[username]/game/[id]">): Promise<Metadata> {
  const { platform, username, id } = await params;
  const name = decodeURIComponent(username);
  const loaded = await loadGame(platform, name, decodeURIComponent(id));
  if (!loaded) return { title: "Game review", description: "Engine review: accuracy, brilliant moves and the best move at every turn." };
  const { game, me } = loaded;
  const s = gameSides(game, me, name);
  const w = `${s.white.title ? s.white.title + " " : ""}${s.white.name}`;
  const b = `${s.black.title ? s.black.title + " " : ""}${s.black.name}`;
  const title = `${w} vs ${b} · ${s.whiteResult}–${s.blackResult}`;
  const description = `${game.opening.name} · ${Math.ceil(game.moves.length / 2)} moves · ${s.winner ? `${s.winner} won by ${game.termination.toLowerCase()}` : "Draw"}. Full engine review with accuracy and brilliant moves on ChessLens.`;
  return { title, description, openGraph: { title, description }, twitter: { card: "summary_large_image", title, description } };
}

export default async function GamePage({ params }: PageProps<"/[platform]/[username]/game/[id]">) {
  const { platform, username, id } = await params;
  if (platform !== "chesscom" && platform !== "lichess") notFound();
  return <ReviewView key={id} platform={platform as Platform} username={decodeURIComponent(username)} id={decodeURIComponent(id)} />;
}
