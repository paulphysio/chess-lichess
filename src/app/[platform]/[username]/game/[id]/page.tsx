import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReviewView } from "@/components/review/ReviewView";
import type { Platform } from "@/lib/types";

export const metadata: Metadata = { title: "Game review" };

export default async function GamePage({ params }: PageProps<"/[platform]/[username]/game/[id]">) {
  const { platform, username, id } = await params;
  if (platform !== "chesscom" && platform !== "lichess") notFound();
  return <ReviewView key={id} platform={platform as Platform} username={decodeURIComponent(username)} id={decodeURIComponent(id)} />;
}
