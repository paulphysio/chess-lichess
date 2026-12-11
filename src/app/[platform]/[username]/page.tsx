import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Profile } from "@/components/profile/Profile";
import type { Platform } from "@/lib/types";
import { PLATFORM_LABEL } from "@/lib/format";

const PLATFORMS: Platform[] = ["chesscom", "lichess"];

export async function generateMetadata({ params }: PageProps<"/[platform]/[username]">): Promise<Metadata> {
  const { platform, username } = await params;
  const name = decodeURIComponent(username);
  const label = PLATFORM_LABEL[platform as Platform] ?? platform;
  return { title: `${name} on ${label}`, description: `Ratings, openings, habits, engine reviews and coaching for ${name} on ${label}.` };
}

export default async function PlayerPage({ params }: PageProps<"/[platform]/[username]">) {
  const { platform, username } = await params;
  if (!PLATFORMS.includes(platform as Platform)) notFound();
  const name = decodeURIComponent(username);
  return (
    <Suspense>
      <Profile key={`${platform}:${name}`} platform={platform as Platform} username={name} />
    </Suspense>
  );
}
