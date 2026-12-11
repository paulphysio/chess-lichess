import { ImageResponse } from "next/og";
import { Chess } from "chess.js";
import { LEGEND_GAMES, gameStat, legendOf, legendSide, sanList } from "@/lib/legends";
import { BG, GOLD, OG_SIZE, OgBoard, OgLogo, ogFonts } from "@/lib/og";

export const alt = "A legendary chess game on ChessLens";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return LEGEND_GAMES.map((g) => ({ id: g.id }));
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const fonts = await ogFonts();
  const g = LEGEND_GAMES.find((x) => x.id === id) ?? LEGEND_GAMES[0];
  const l = legendOf(g.legend);
  const s = gameStat(g.id);
  const surname = l.name.split(" ").pop();

  // Final position, with the last move highlighted.
  const c = new Chess();
  let last: { from: string; to: string } | undefined;
  for (const m of sanList(g.pgn)) {
    try {
      const mv = c.move(m);
      last = { from: mv.from, to: mv.to };
    } catch {
      break;
    }
  }
  const lastSan = c.history().slice(-1)[0];
  const moveNo = Math.ceil(c.history().length / 2);
  const flip = legendSide(g) === "black";
  const titleSize = g.title.length > 26 ? 60 : g.title.length > 18 ? 72 : 84;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: BG, color: "#f4f1ea", fontFamily: "Geist", padding: "60px 64px" }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingRight: 48 }}>
          <OgLogo size={40} />
          <div style={{ display: "flex", marginTop: 44, fontSize: 22, letterSpacing: 4, textTransform: "uppercase", color: GOLD }}>
            {surname} · {g.year}
          </div>
          <div style={{ display: "flex", marginTop: 14, fontFamily: "Serif", fontSize: titleSize, lineHeight: 1.02, letterSpacing: -1 }}>{g.title}</div>
          <div style={{ display: "flex", marginTop: 18, fontSize: 26, color: "#bdb7aa" }}>
            {g.white} vs {g.black}
          </div>
          <div style={{ display: "flex", marginTop: 6, fontSize: 22, color: "#8f8a80" }}>
            {g.event} · {g.result.replace("1/2-1/2", "½-½")}
          </div>

          <div style={{ display: "flex", marginTop: "auto", gap: 44, borderTop: "2px solid rgba(255,255,255,.08)", paddingTop: 26 }}>
            {s && (
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", fontSize: 56, fontWeight: 700, color: GOLD, lineHeight: 1 }}>{s.acc.toFixed(1)}</div>
                <div style={{ display: "flex", marginTop: 8, fontSize: 18, color: "#8f8a80" }}>{surname}&apos;s accuracy</div>
              </div>
            )}
            {s && (
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", fontSize: 56, fontWeight: 700, lineHeight: 1 }}>{s.oppAcc.toFixed(1)}</div>
                <div style={{ display: "flex", marginTop: 8, fontSize: 18, color: "#8f8a80" }}>Opponent</div>
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 56, fontWeight: 700, lineHeight: 1 }}>{moveNo}</div>
              <div style={{ display: "flex", marginTop: 8, fontSize: 18, color: "#8f8a80" }}>Moves</div>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <OgBoard fen={c.fen()} size={430} flip={flip} last={last} />
          <div style={{ display: "flex", marginTop: 18, fontSize: 22, color: "#bdb7aa" }}>
            Final move: <span style={{ marginLeft: 10, fontWeight: 700, color: "#f4f1ea" }}>{lastSan}</span>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
