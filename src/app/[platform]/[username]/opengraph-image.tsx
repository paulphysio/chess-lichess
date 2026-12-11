import { ImageResponse } from "next/og";
import { fetchChessCom, LITE } from "@/lib/chesscom";
import { fetchLichess } from "@/lib/lichess";
import type { PlayerData } from "@/lib/types";
import { GOLD, OG_SIZE, OgLogo, TC_COLORS, TitleTag, flag, ogBackground, ogFonts } from "@/lib/og";

export const alt = "ChessLens player card";
export const size = OG_SIZE;
export const contentType = "image/png";

const fmt = (n: number) => n.toLocaleString("en-US");

export default async function Image({ params }: { params: Promise<{ platform: string; username: string }> }) {
  const { platform, username } = await params;
  const name = decodeURIComponent(username);
  const [fonts, data] = await Promise.all([
    ogFonts(),
    (platform === "lichess" ? fetchLichess(name, { maxGames: 30 }) : fetchChessCom(name, LITE)).catch(() => null as PlayerData | null),
  ]);
  const p = data?.profile;
  const ratings = (data?.ratings ?? []).filter((r) => r.current && TC_COLORS[r.key]).sort((a, b) => (b.current ?? 0) - (a.current ?? 0)).slice(0, 4);
  const games = data?.games ?? [];
  const w = games.filter((g) => g.result === "win").length;
  const d = games.filter((g) => g.result === "draw").length;
  const l = games.filter((g) => g.result === "loss").length;
  const n = Math.max(1, games.length);
  const form = games.slice(0, 12);
  const fav = (color: string) => {
    const m = new Map<string, number>();
    games.filter((g) => g.color === color).forEach((g) => m.set(g.opening.family, (m.get(g.opening.family) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  };
  const favW = fav("white");
  const favB = fav("black");
  const platformLabel = platform === "lichess" ? "Lichess" : "Chess.com";
  const facts = [
    p?.countryCode ? `${flag(p.countryCode)} ${p.countryName ?? ""}`.trim() : null,
    p?.joined ? `Since ${new Date(p.joined).getFullYear()}` : null,
    p?.followers ? `${fmt(p.followers)} followers` : null,
  ].filter(Boolean) as string[];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: ogBackground(), color: "#f4f1ea", fontFamily: "Geist", padding: "52px 64px" }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <OgLogo size={38} />
          <div style={{ display: "flex", marginLeft: "auto", fontSize: 22, color: "#8f8a80", letterSpacing: 3, textTransform: "uppercase" }}>{platformLabel} · Player card</div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 36, marginTop: 30 }}>
          {p?.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.avatar} width={132} height={132} style={{ borderRadius: 66, border: `4px solid ${GOLD}` }} alt="" />
          ) : (
            <div style={{ width: 150, height: 150, borderRadius: 75, background: "#1b1e23", border: `4px solid ${GOLD}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 72, color: GOLD, fontWeight: 700 }}>
              {name.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <TitleTag title={p?.title} size={34} />
              <span style={{ fontSize: 76, fontWeight: 700, letterSpacing: -2, lineHeight: 1 }}>{p?.username ?? name}</span>
            </div>
            {p?.displayName && <div style={{ display: "flex", fontFamily: "Serif", fontStyle: "italic", fontSize: 38, color: "#cfc8b8", marginTop: 6 }}>{p.displayName}</div>}
            {facts.length > 0 && <div style={{ display: "flex", gap: 22, marginTop: 10, fontSize: 24, color: "#9b968c" }}>{facts.map((f) => <span key={f}>{f}</span>)}</div>}
          </div>
        </div>

        <div style={{ display: "flex", marginTop: 30, gap: 0 }}>
          {ratings.map((r, i) => (
            <div key={r.key} style={{ display: "flex", flexDirection: "column", paddingLeft: i ? 34 : 0, paddingRight: 34, borderLeft: i ? "2px solid rgba(255,255,255,.08)" : "none" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 20, color: "#9b968c", letterSpacing: 2, textTransform: "uppercase" }}>
                <div style={{ width: 12, height: 12, borderRadius: 6, background: TC_COLORS[r.key] }} />
                {r.label}
              </div>
              <div style={{ display: "flex", fontSize: 54, fontWeight: 700, letterSpacing: -1, lineHeight: 1.1 }}>{r.current}</div>
              {r.best ? <div style={{ display: "flex", fontSize: 20, color: "#7d786f" }}>peak {r.best}</div> : null}
            </div>
          ))}
        </div>

        {games.length > 0 && (
          <div style={{ display: "flex", marginTop: "auto", paddingTop: 24, borderTop: "2px solid rgba(255,255,255,.07)", gap: 48, alignItems: "flex-end" }}>
            <div style={{ display: "flex", flexDirection: "column", width: 400 }}>
              <div style={{ display: "flex", fontSize: 20, color: "#9b968c", letterSpacing: 2, textTransform: "uppercase" }}>Last {games.length} games</div>
              <div style={{ display: "flex", height: 14, borderRadius: 7, overflow: "hidden", marginTop: 12 }}>
                <div style={{ width: `${(w / n) * 100}%`, background: "#34d399" }} />
                <div style={{ width: `${(d / n) * 100}%`, background: "#8b8f98" }} />
                <div style={{ width: `${(l / n) * 100}%`, background: "#f87171" }} />
              </div>
              <div style={{ display: "flex", gap: 20, marginTop: 10, fontSize: 22 }}>
                <span style={{ color: "#34d399" }}>{w}W</span>
                <span style={{ color: "#a3a3a3" }}>{d}D</span>
                <span style={{ color: "#f87171" }}>{l}L</span>
                <span style={{ color: "#7d786f" }}>· form</span>
                <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
                  {form.map((g, i) => (
                    <div key={i} style={{ width: 12, height: 12, borderRadius: 6, background: g.result === "win" ? "#34d399" : g.result === "loss" ? "#f87171" : "#8b8f98" }} />
                  ))}
                </div>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 22, color: "#bdb7aa", flex: 1 }}>
              {favW && (
                <div style={{ display: "flex", gap: 10 }}>
                  <span style={{ color: "#7d786f" }}>White:</span> {favW}
                </div>
              )}
              {favB && (
                <div style={{ display: "flex", gap: 10 }}>
                  <span style={{ color: "#7d786f" }}>Black:</span> {favB}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    ),
    { ...size, fonts, emoji: "twemoji" },
  );
}
