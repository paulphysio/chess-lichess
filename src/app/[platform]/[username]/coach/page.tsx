import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CoachView } from "@/components/coach/CoachView";
import type { Platform } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/[platform]/[username]/coach">): Promise<Metadata> {
  const { username } = await params;
  return { title: `Coach · ${decodeURIComponent(username)}` };
}

export default async function Page({ params }: PageProps<"/[platform]/[username]/coach">) {
  const { platform, username } = await params;
  if (platform !== "chesscom" && platform !== "lichess") notFound();
  const name = decodeURIComponent(username);
  return <CoachView key={`${platform}:${name}`} platform={platform as Platform} username={name} />;
}
