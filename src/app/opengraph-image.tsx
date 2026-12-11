import { ImageResponse } from "next/og";
import { GOLD, OG_SIZE, OgBoard, OgLogo, ogBackground, ogFonts } from "@/lib/og";

export const alt = "ChessLens — think like a grandmaster";
export const size = OG_SIZE;
export const contentType = "image/png";

// Morphy's Opera Game (1858), final position: 17.Rd8# — a timeless brilliancy.
const FEN = "1n1Rkb1r/p4ppp/4q3/4p1B1/4P3/8/PPP2PPP/2K5 b k - 1 17";

export default async function Image() {
  const fonts = await ogFonts();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: ogBackground(), color: "#f4f1ea", fontFamily: "Geist", padding: "64px 70px" }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <OgLogo size={46} />
          <div style={{ display: "flex", flexDirection: "column", marginTop: 56, fontFamily: "Serif", fontSize: 92, lineHeight: 1, letterSpacing: -1 }}>
            <span>Think like a</span>
            <span style={{ fontStyle: "italic", color: GOLD }}>grandmaster.</span>
          </div>
          <div style={{ display: "flex", marginTop: 30, fontSize: 28, lineHeight: 1.4, color: "#bdb7aa", maxWidth: 560 }}>
            Free engine reviews of every game, a personal coach, and puzzles built from your own mistakes.
          </div>
          <div style={{ display: "flex", marginTop: "auto", gap: 14, fontSize: 22, color: "#8f8a80", letterSpacing: 3, textTransform: "uppercase" }}>
            Chess.com · Lichess
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", position: "relative" }}>
          <OgBoard fen={FEN} size={470} last={{ from: "d1", to: "d8" }} glow="rgba(232,180,79,.25)" />
          <div
            style={{
              position: "absolute",
              right: 24,
              bottom: -24,
              display: "flex",
              alignItems: "center",
              gap: 12,
              background: "#0f2b24",
              border: "2px solid #26c2a3",
              color: "#3ee0bf",
              fontSize: 26,
              fontWeight: 700,
              padding: "10px 20px",
              borderRadius: 999,
            }}
          >
            <span style={{ display: "flex", width: 36, height: 36, borderRadius: 18, background: "#26c2a3", color: "white", alignItems: "center", justifyContent: "center", fontSize: 20 }}>!!</span>
            Brilliant
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
