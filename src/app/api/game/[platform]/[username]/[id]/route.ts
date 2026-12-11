import { NextResponse } from "next/server";
import { fetchChessComGame } from "@/lib/chesscom";
import { fetchLichessGame } from "@/lib/lichess";
import { UpstreamError } from "@/lib/http";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function GET(_req: Request, ctx: RouteContext<"/api/game/[platform]/[username]/[id]">) {
  const { platform, username, id } = await ctx.params;
  if (!/^[A-Za-z0-9_-]{2,30}$/.test(username) || !/^[A-Za-z0-9-]{4,64}$/.test(id)) {
    return NextResponse.json({ error: "Invalid request", status: 400 }, { status: 400 });
  }
  try {
    const game =
      platform === "chesscom" ? await fetchChessComGame(username, id) : platform === "lichess" ? await fetchLichessGame(username, id) : null;
    if (!game) return NextResponse.json({ error: "Unknown platform", status: 400 }, { status: 400 });
    return NextResponse.json(game, { headers: { "Cache-Control": "public, s-maxage=86400" } });
  } catch (e) {
    const status = e instanceof UpstreamError ? e.status : 500;
    return NextResponse.json({ error: e instanceof Error ? e.message : "Something went wrong", status }, { status });
  }
}
