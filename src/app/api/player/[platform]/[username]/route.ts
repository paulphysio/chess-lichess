import { NextResponse } from "next/server";
import { FULL, LITE, fetchChessCom } from "@/lib/chesscom";
import { fetchLichess } from "@/lib/lichess";
import { UpstreamError } from "@/lib/http";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(req: Request, ctx: RouteContext<"/api/player/[platform]/[username]">) {
  const { platform, username } = await ctx.params;
  const lite = new URL(req.url).searchParams.get("lite") === "1";

  if (!/^[A-Za-z0-9_-]{2,30}$/.test(username)) {
    return NextResponse.json({ error: "That doesn't look like a valid username", status: 400 }, { status: 400 });
  }

  try {
    const data =
      platform === "chesscom"
        ? await fetchChessCom(username, lite ? LITE : FULL)
        : platform === "lichess"
          ? await fetchLichess(username, { maxGames: lite ? 30 : 200 })
          : null;
    if (!data) return NextResponse.json({ error: "Unknown platform", status: 400 }, { status: 400 });

    return NextResponse.json(data, {
      headers: { "Cache-Control": `public, s-maxage=${lite ? 60 : 300}, stale-while-revalidate=600` },
    });
  } catch (e) {
    const status = e instanceof UpstreamError ? e.status : 500;
    const error = e instanceof Error ? e.message : "Something went wrong";
    return NextResponse.json({ error, status }, { status });
  }
}
