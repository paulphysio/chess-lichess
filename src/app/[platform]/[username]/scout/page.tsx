import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Scout } from "@/components/scout/Scout";
import type { Platform } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/[platform]/[username]/scout">): Promise<Metadata> {
  const { username } = await params;
  return { title: `Scouting report · ${decodeURIComponent(username)}` };
}

export default async function Page({ params }: PageProps<"/[platform]/[username]/scout">) {
  const { platform, username } = await params;
  if (platform !== "chesscom" && platform !== "lichess") notFound();
  const name = decodeURIComponent(username);
  return <Scout key={`${platform}:${name}`} platform={platform as Platform} username={name} />;
}
