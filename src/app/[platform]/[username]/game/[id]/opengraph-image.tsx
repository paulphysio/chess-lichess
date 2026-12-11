import { ImageResponse } from "next/og";
import { buildPlies } from "@/lib/replay";
import { loadGame, gameSides } from "@/lib/serverGame";
import { fmtTimeControl } from "@/lib/format";
import { GOLD, OG_SIZE, OgBoard, OgLogo, TitleTag, ogBackground, ogFonts } from "@/lib/og";

export const alt = "ChessLens game review";
export const size = OG_SIZE;
export const contentType = "image/png";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export default async function Image({ params }: { params: Promise<{ platform: string; username: string; id: string }> }) {
  const { platform, username, id } = await params;
  const name = decodeURIComponent(username);
  const [fonts, loaded] = await Promise.all([ogFonts(), loadGame(platform, name, decodeURIComponent(id))]);

  if (!loaded) {
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 40, background: ogBackground(), color: "#f4f1ea", fontFamily: "Geist" }}>
          <OgLogo size={56} />
          <div style={{ display: "flex", fontFamily: "Serif", fontSize: 80 }}>Game review</div>
          <div style={{ display: "flex", fontSize: 30, color: "#bdb7aa" }}>Accuracy, brilliant moves and the best move at every turn.</div>
        </div>
      ),
      { ...size, fonts },
    );
  }

  const { game, me } = loaded;
  const s = gameSides(game, me, name);
  let fen = START;
  let last: { from: string; to: string } | undefined;
  try {
    const { start, plies } = buildPlies(game.moves, game.initialFen);
    const l = plies[plies.length - 1];
    fen = l?.fen ?? start;
    if (l) last = { from: l.from, to: l.to };
  } catch {}
  const moves = Math.ceil(game.moves.length / 2);
  const date = new Date(game.endTime).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const tc = `${game.timeClass[0].toUpperCase()}${game.timeClass.slice(1)} · ${fmtTimeControl(game.timeControl)}`;
  const flip = game.color === "black";
  const opening = game.opening.name.length > 34 ? (game.opening.family.length > 34 ? game.opening.family.slice(0, 33) + "…" : game.opening.family) : game.opening.name;

  const Player = ({ side, color, result }: { side: typeof s.white; color: "white" | "black"; result: string }) => {
    const won = result === "1";
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "14px 0" }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: color === "white" ? "#eceae4" : "#24272c", border: "2px solid rgba(255,255,255,.2)" }} />
        <TitleTag title={side.title} size={24} />
        <div style={{ display: "flex", fontSize: side.name.length > 14 ? 30 : 36, fontWeight: 700, letterSpacing: -0.5, color: won ? "#fff" : "#cfc8b8" }}>{side.name.length > 20 ? side.name.slice(0, 19) + "…" : side.name}</div>
        {side.rating ? <div style={{ display: "flex", fontSize: 24, color: "#8f8a80" }}>{side.rating}</div> : null}
        <div style={{ display: "flex", marginLeft: "auto", fontSize: 48, fontWeight: 700, color: won ? GOLD : result === "½" ? "#a3a3a3" : "#5f5b55" }}>{result}</div>
      </div>
    );
  };

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: ogBackground(), color: "#f4f1ea", fontFamily: "Geist", padding: 50, gap: 54 }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <OgBoard fen={fen} size={530} flip={flip} last={last} glow="rgba(232,180,79,.18)" />
        </div>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <OgLogo size={36} />
            <div style={{ display: "flex", marginLeft: "auto", fontSize: 18, color: GOLD, letterSpacing: 3, textTransform: "uppercase" }}>Game review</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginTop: 34 }}>
            <Player side={s.white} color="white" result={s.whiteResult} />
            <div style={{ height: 2, background: "rgba(255,255,255,.08)", display: "flex" }} />
            <Player side={s.black} color="black" result={s.blackResult} />
          </div>
          <div style={{ display: "flex", marginTop: 22, fontFamily: "Serif", fontStyle: "italic", fontSize: 40, lineHeight: 1.1, color: "#f4f1ea" }}>{opening}</div>
          <div style={{ display: "flex", marginTop: 14, gap: 12, fontSize: 22, color: "#9b968c" }}>
            {tc} · {moves} moves · {date}
          </div>
          <div style={{ display: "flex", marginTop: 8, fontSize: 22, color: "#9b968c" }}>{s.winner ? `${s.winner} won · ${game.termination}` : `Draw · ${game.termination}`}</div>
          <div style={{ display: "flex", marginTop: "auto", alignItems: "flex-end", gap: 18 }}>
            {s.accWhite != null && s.accBlack != null ? (
              <div style={{ display: "flex", gap: 22 }}>
                {[
                  ["White", s.accWhite],
                  ["Black", s.accBlack],
                ].map(([l, v]) => (
                  <div key={l as string} style={{ display: "flex", flexDirection: "column" }}>
                    <div style={{ display: "flex", fontSize: 14, color: "#8f8a80", letterSpacing: 1, textTransform: "uppercase" }}>{l} accuracy</div>
                    <div style={{ display: "flex", fontSize: 42, fontWeight: 700, color: GOLD }}>{(v as number).toFixed(1)}</div>
                  </div>
                ))}
              </div>
            ) : null}
            <div style={{ display: "flex", marginLeft: "auto", flexShrink: 0, whiteSpace: "nowrap", background: GOLD, color: "#0b0c0e", fontSize: 20, fontWeight: 700, padding: "12px 20px", borderRadius: 999 }}>Full review →</div>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
