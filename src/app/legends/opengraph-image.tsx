import { ImageResponse } from "next/og";
import { LEGEND_GAMES, gameStat, legendOf, rankedGames } from "@/lib/legends";
import { BG, GOLD, OG_SIZE, OgLogo, ogFonts } from "@/lib/og";

export const alt = "The greatest chess games ever played, ranked by Stockfish";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  const fonts = await ogFonts();
  const top = rankedGames().slice(0, 5);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: BG, color: "#f4f1ea", fontFamily: "Geist", padding: "60px 64px" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 470 }}>
          <OgLogo size={40} />
          <div style={{ display: "flex", flexDirection: "column", marginTop: 60, fontFamily: "Serif", fontSize: 84, lineHeight: 1, letterSpacing: -1 }}>
            <span>The greatest</span>
            <span>games ever</span>
            <span style={{ color: GOLD }}>played.</span>
          </div>
          <div style={{ display: "flex", marginTop: "auto", fontSize: 24, lineHeight: 1.4, color: "#bdb7aa" }}>
            {LEGEND_GAMES.length} immortal games, ranked by Stockfish accuracy.
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "center", marginLeft: 40 }}>
          {top.map((g, i) => (
            <div key={g.id} style={{ display: "flex", alignItems: "center", gap: 22, padding: "16px 0", borderBottom: i < top.length - 1 ? "2px solid rgba(255,255,255,.07)" : "none" }}>
              <div style={{ display: "flex", width: 36, fontFamily: "Serif", fontStyle: "italic", fontSize: 42, color: GOLD }}>{i + 1}</div>
              <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                <div style={{ display: "flex", fontSize: 28, fontWeight: 700 }}>{g.title}</div>
                <div style={{ display: "flex", fontSize: 19, color: "#8f8a80", marginTop: 4 }}>
                  {legendOf(g.legend).name} · {g.year}
                </div>
              </div>
              <div style={{ display: "flex", fontSize: 34, fontWeight: 700 }}>{gameStat(g.id)?.acc.toFixed(1) ?? ""}</div>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
