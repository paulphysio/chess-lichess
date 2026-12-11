import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Recap } from "@/components/recap/Recap";
import type { Platform } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/[platform]/[username]/recap">): Promise<Metadata> {
  const { username } = await params;
  return { title: `${decodeURIComponent(username)}'s chess, wrapped` };
}

export default async function Page({ params }: PageProps<"/[platform]/[username]/recap">) {
  const { platform, username } = await params;
  if (platform !== "chesscom" && platform !== "lichess") notFound();
  const name = decodeURIComponent(username);
  return <Recap key={`${platform}:${name}`} platform={platform as Platform} username={name} />;
}
