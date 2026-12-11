import { ImageResponse } from "next/og";
import { fetchChessCom } from "@/lib/chesscom";
import { fetchLichess } from "@/lib/lichess";
import type { PlayerData } from "@/lib/types";

export const alt = "ChessLens player card";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const COLORS: Record<string, string> = { bullet: "#22d3ee", blitz: "#facc15", rapid: "#34d399", daily: "#60a5fa", classical: "#a78bfa" };

export default async function Image({ params }: { params: Promise<{ platform: string; username: string }> }) {
  const { platform, username } = await params;
  const name = decodeURIComponent(username);
  let data: PlayerData | null = null;
  try {
    data = platform === "lichess" ? await fetchLichess(name, { maxGames: 0 }) : await fetchChessCom(name, { maxGames: 0, maxMonths: 0 });
  } catch {}
  const p = data?.profile;
  const ratings = (data?.ratings ?? []).filter((r) => r.current && COLORS[r.key]).slice(0, 4);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "radial-gradient(90% 80% at 80% 0%, rgba(232,180,79,0.28), #0b0c0e 60%)",
          color: "#f4f1ea",
          padding: 72,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 28, color: "#a3a3a3" }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, border: "3px solid #e8b44f", display: "flex" }} />
          <span>
            Chess<span style={{ color: "#e8b44f" }}>Lens</span>
          </span>
          <span style={{ marginLeft: "auto", fontSize: 24 }}>{platform === "lichess" ? "Lichess" : "Chess.com"}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 36, marginTop: 70 }}>
          {p?.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.avatar} width={160} height={160} style={{ borderRadius: 80, border: "4px solid rgba(255,255,255,0.12)" }} alt="" />
          ) : (
            <div style={{ width: 160, height: 160, borderRadius: 80, background: "#1b1e23", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 72, color: "#e8b44f" }}>
              {name.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              {p?.title && <span style={{ background: "#a13a2b", color: "white", fontSize: 32, fontWeight: 700, padding: "4px 12px", borderRadius: 8 }}>{p.title}</span>}
              <span style={{ fontSize: 84, fontWeight: 700, letterSpacing: -2 }}>{p?.username ?? name}</span>
            </div>
            <span style={{ fontSize: 30, color: "#a3a3a3", marginTop: 6 }}>Engine reviews · openings · habits · coaching</span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 56, marginTop: "auto" }}>
          {ratings.map((r) => (
            <div key={r.key} style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 24, color: "#a3a3a3", textTransform: "uppercase", letterSpacing: 2 }}>
                <div style={{ width: 12, height: 12, borderRadius: 6, background: COLORS[r.key] }} />
                {r.label}
              </div>
              <span style={{ fontSize: 64, fontWeight: 700 }}>{r.current}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
