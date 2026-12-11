import { CLS_META, type Cls } from "@/lib/review";

/* Move-quality badges drawn as vector icons (24×24), white glyph on a coloured disc. */

const W = "#fff";

function Bang({ x }: { x: number }) {
  return (
    <>
      <rect x={x - 1.45} y={5.2} width={2.9} height={8.6} rx={1.45} fill={W} />
      <circle cx={x} cy={17.4} r={1.65} fill={W} />
    </>
  );
}

function Query({ x, s = 1 }: { x: number; s?: number }) {
  return (
    <g transform={`translate(${x} 12) scale(${s}) translate(-12 -12)`}>
      <path d="M8.9 9.1a3.15 3.15 0 1 1 4.4 2.9c-.8.36-1.3 1.12-1.3 2v.55" fill="none" stroke={W} strokeWidth={2.7} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={12} cy={17.6} r={1.65} fill={W} />
    </g>
  );
}

const GLYPH: Record<Cls, React.ReactNode> = {
  brilliant: (
    <>
      <Bang x={8.9} />
      <Bang x={15.1} />
    </>
  ),
  great: <Bang x={12} />,
  best: <path d="M12 5.2l1.98 4.1 4.52.62-3.29 3.15.8 4.48L12 15.4l-4.01 2.15.8-4.48L5.5 9.92l4.52-.62z" fill={W} stroke={W} strokeWidth={0.8} strokeLinejoin="round" />,
  excellent: (
    <g transform="translate(5.6 5.4) scale(0.54)" fill="none" stroke={W} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 10v12" />
      <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
    </g>
  ),
  good: <path d="M7.4 12.4l3.1 3.1 6.1-6.6" fill="none" stroke={W} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" />,
  inaccuracy: (
    <>
      <Query x={9.6} s={0.86} />
      <Bang x={16.6} />
    </>
  ),
  mistake: <Query x={12} />,
  miss: <path d="M8.6 8.6l6.8 6.8M15.4 8.6l-6.8 6.8" fill="none" stroke={W} strokeWidth={2.8} strokeLinecap="round" />,
  blunder: (
    <>
      <Query x={8.7} s={0.86} />
      <Query x={15.5} s={0.86} />
    </>
  ),
};

export function ClsGlyph({ cls, size = 20, className, shadow }: { cls: Cls; size?: number | string; className?: string; shadow?: boolean }) {
  const m = CLS_META[cls];
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      role="img"
      aria-label={m.label}
      style={{ width: size, height: size, ...(shadow ? { filter: "drop-shadow(0 1px 2px rgb(0 0 0 / .45))" } : {}) }}
    >
      <title>{m.label}</title>
      <circle cx={12} cy={12} r={12} fill={m.color} />
      <circle cx={12} cy={12} r={11.3} fill="none" stroke="rgb(0 0 0 / .18)" strokeWidth={1.4} />
      {GLYPH[cls]}
    </svg>
  );
}
