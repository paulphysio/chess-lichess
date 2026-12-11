import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Dashboard } from "@/components/dashboard/Dashboard";
import type { Platform } from "@/lib/types";
import { PLATFORM_LABEL } from "@/lib/format";

const PLATFORMS: Platform[] = ["chesscom", "lichess"];

export async function generateMetadata({ params }: PageProps<"/[platform]/[username]">): Promise<Metadata> {
  const { platform, username } = await params;
  const name = decodeURIComponent(username);
  const label = PLATFORM_LABEL[platform as Platform] ?? platform;
  return { title: `${name} on ${label}`, description: `Rating history, openings, habits and games for ${name} on ${label}.` };
}

export default async function PlayerPage({ params }: PageProps<"/[platform]/[username]">) {
  const { platform, username } = await params;
  if (!PLATFORMS.includes(platform as Platform)) notFound();
  const name = decodeURIComponent(username);
  return <Dashboard key={`${platform}:${name}`} platform={platform as Platform} username={name} />;
}
