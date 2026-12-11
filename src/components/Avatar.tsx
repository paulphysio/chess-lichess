"use client";

import { useState } from "react";

export function Avatar({ src, name, size = 64, className = "" }: { src?: string; name: string; size?: number; className?: string }) {
  const [broken, setBroken] = useState(false);
  if (src && !broken)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        onError={() => setBroken(true)}
        className={`shrink-0 rounded-full object-cover ring-1 ring-line-strong ${className}`}
        style={{ width: size, height: size }}
      />
    );
  const hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
  return (
    <div
      className={`grid shrink-0 place-items-center rounded-full font-display text-white ring-1 ring-line-strong ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.46,
        background: `linear-gradient(135deg, hsl(${hue} 42% 40%), hsl(${(hue + 50) % 360} 48% 20%))`,
      }}
    >
      {name[0]?.toUpperCase()}
    </div>
  );
}
