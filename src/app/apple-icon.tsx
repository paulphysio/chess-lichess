import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "radial-gradient(circle at 30% 20%, #23272e, #0e1013)" }}>
        <svg width="130" height="130" viewBox="0 0 64 64">
          <defs>
            <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#f9e2a8" />
              <stop offset="1" stopColor="#c48a2e" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="26" fill="none" stroke="url(#g)" strokeWidth="6" />
          <path d="M32 13 A19 19 0 0 0 13 32 L32 32 Z" fill="url(#g)" />
          <path d="M32 51 A19 19 0 0 0 51 32 L32 32 Z" fill="url(#g)" />
        </svg>
      </div>
    ),
    size,
  );
}
