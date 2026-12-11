/* Shared building blocks for Open Graph / X share images (rendered with next/og). */
import { PIECE_SVGS } from "./pieceSvgs";

export const OG_SIZE = { width: 1200, height: 630 };
export const GOLD = "#e8b44f";
export const BG = "#0b0c0e";
export const TC_COLORS: Record<string, string> = { bullet: "#22d3ee", blitz: "#facc15", rapid: "#34d399", daily: "#60a5fa", classical: "#a78bfa" };

const fontCache = new Map<string, Promise<ArrayBuffer | null>>();

/** Fetch a Google font as TTF (Satori can't read woff2). `spec` is the css2 family spec, e.g. "Instrument+Serif:ital@1". */
function gfont(spec: string): Promise<ArrayBuffer | null> {
  if (!fontCache.has(spec))
    fontCache.set(
      spec,
      (async () => {
        try {
          const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${spec}`, { headers: { "User-Agent": "Mozilla/5.0 (compatible; og)" } })).text();
          const m = css.match(/src: url\(([^)]+)\) format\('(opentype|truetype)'\)/);
          if (!m) return null;
          return await (await fetch(m[1])).arrayBuffer();
        } catch {
          return null;
        }
      })(),
    );
  return fontCache.get(spec)!;
}

export async function ogFonts() {
  const [serif, serifItalic, sans, sansBold] = await Promise.all([
    gfont("Instrument+Serif"),
    gfont("Instrument+Serif:ital@1"),
    gfont("Geist:wght@500"),
    gfont("Geist:wght@700"),
  ]);
  const fonts: { name: string; data: ArrayBuffer; weight?: 400 | 500 | 700; style?: "normal" | "italic" }[] = [];
  if (sans) fonts.push({ name: "Geist", data: sans, weight: 500, style: "normal" });
  if (sansBold) fonts.push({ name: "Geist", data: sansBold, weight: 700, style: "normal" });
  if (serif) fonts.push({ name: "Serif", data: serif, weight: 400, style: "normal" });
  if (serifItalic) fonts.push({ name: "Serif", data: serifItalic, weight: 400, style: "italic" });
  return fonts;
}

const pieceUri = (code: string) => `data:image/svg+xml;base64,${Buffer.from(PIECE_SVGS[code]).toString("base64")}`;

/** Static chessboard for share images. */
export function OgBoard({ fen, size, flip = false, last, glow }: { fen: string; size: number; flip?: boolean; last?: { from: string; to: string }; glow?: string }) {
  const rows = fen.split(" ")[0].split("/");
  const board: (string | null)[][] = rows.map((r) => {
    const out: (string | null)[] = [];
    for (const ch of r) {
      if (/\d/.test(ch)) for (let i = 0; i < +ch; i++) out.push(null);
      else out.push((ch === ch.toUpperCase() ? "w" : "b") + ch.toUpperCase());
    }
    return out;
  });
  const sq = size / 8;
  const files = "abcdefgh";
  const cells = [];
  for (let vr = 0; vr < 8; vr++)
    for (let vf = 0; vf < 8; vf++) {
      const r = flip ? 7 - vr : vr;
      const f = flip ? 7 - vf : vf;
      const name = files[f] + (8 - r);
      const light = (r + f) % 2 === 0;
      const hl = last && (last.from === name || last.to === name);
      const p = board[r][f];
      cells.push(
        <div
          key={name}
          style={{
            width: sq,
            height: sq,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: hl ? (light ? "#f0d58a" : "#d4a94e") : light ? "#ebd8b4" : "#9c7650",
          }}
        >
          {p && <img src={pieceUri(p)} width={sq * 0.94} height={sq * 0.94} alt="" />}
        </div>,
      );
    }
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        flexWrap: "wrap",
        borderRadius: 18,
        overflow: "hidden",
        boxShadow: `0 30px 80px rgba(0,0,0,.7), 0 0 0 2px rgba(255,255,255,.08)${glow ? `, 0 0 90px ${glow}` : ""}`,
      }}
    >
      {cells}
    </div>
  );
}

export function OgLogo({ size = 44 }: { size?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <svg width={size} height={size} viewBox="0 0 32 32">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f7dc9b" />
            <stop offset="1" stopColor="#c48a2e" />
          </linearGradient>
        </defs>
        <rect x="1" y="1" width="30" height="30" rx="9" fill="#14171b" stroke="rgba(255,255,255,.14)" />
        <circle cx="16" cy="16" r="9.5" fill="none" stroke="url(#g)" strokeWidth="2" />
        <path d="M16 8.5 A7.5 7.5 0 0 0 8.5 16 L16 16 Z" fill="url(#g)" />
        <path d="M16 23.5 A7.5 7.5 0 0 0 23.5 16 L16 16 Z" fill="url(#g)" />
      </svg>
      <div style={{ display: "flex", fontSize: size * 0.62, fontWeight: 700, letterSpacing: -0.5, color: "#f4f1ea" }}>
        Chess<span style={{ color: GOLD }}>Lens</span>
      </div>
    </div>
  );
}

export const ogBackground = (accent = "rgba(232,180,79,0.22)") =>
  `radial-gradient(70% 90% at 85% 0%, ${accent}, rgba(11,12,14,0) 60%), radial-gradient(60% 80% at 0% 100%, rgba(232,180,79,0.08), rgba(11,12,14,0) 60%), ${BG}`;

export function flag(code?: string) {
  if (!code || code.length !== 2) return "";
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1a5 + c.charCodeAt(0)));
}

export function TitleTag({ title, size = 26 }: { title?: string; size?: number }) {
  if (!title) return null;
  return (
    <div style={{ display: "flex", background: "#a13a2b", color: "white", fontSize: size, fontWeight: 700, padding: `${size * 0.12}px ${size * 0.35}px`, borderRadius: size * 0.25 }}>{title}</div>
  );
}
