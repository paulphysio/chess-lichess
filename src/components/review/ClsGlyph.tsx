import { CLS_META, type Cls } from "@/lib/review";

/*
 * Move-quality badges drawn as vector icons (24×24): a white glyph on a coloured disc.
 * With `animate`, the disc springs in, strokes draw themselves and dots pop (see .cg-* in globals.css).
 */

const W = "#fff";
const stroke = { fill: "none", stroke: W, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function Bang({ x, d = 0 }: { x: number; d?: number }) {
  return (
    <>
      <rect className="cg-grow" style={{ animationDelay: `${d}ms` }} x={x - 1.45} y={5.2} width={2.9} height={8.6} rx={1.45} fill={W} />
      <circle className="cg-dot" style={{ animationDelay: `${d + 140}ms` }} cx={x} cy={17.4} r={1.65} fill={W} />
    </>
  );
}

function Query({ x, s = 1, d = 0 }: { x: number; s?: number; d?: number }) {
  return (
    <g transform={`translate(${x} 12) scale(${s}) translate(-12 -12)`}>
      <path className="cg-draw" style={{ animationDelay: `${d}ms` }} pathLength={1} d="M8.9 9.1a3.15 3.15 0 1 1 4.4 2.9c-.8.36-1.3 1.12-1.3 2v.55" {...stroke} strokeWidth={2.7} />
      <circle className="cg-dot" style={{ animationDelay: `${d + 220}ms` }} cx={12} cy={17.6} r={1.65} fill={W} />
    </g>
  );
}

const GLYPH: Record<Cls, React.ReactNode> = {
  brilliant: (
    <>
      <Bang x={8.9} d={120} />
      <Bang x={15.1} d={220} />
    </>
  ),
  great: <Bang x={12} d={120} />,
  best: (
    <path
      className="cg-spin"
      d="M12 5.2l1.98 4.1 4.52.62-3.29 3.15.8 4.48L12 15.4l-4.01 2.15.8-4.48L5.5 9.92l4.52-.62z"
      fill={W}
      stroke={W}
      strokeWidth={0.8}
      strokeLinejoin="round"
    />
  ),
  excellent: (
    <g transform="translate(5.6 5.4) scale(0.54)" {...stroke} strokeWidth={3.4}>
      <path className="cg-draw" pathLength={1} d="M7 10v12" />
      <path className="cg-draw" style={{ animationDelay: "80ms" }} pathLength={1} d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
    </g>
  ),
  good: <path className="cg-draw" pathLength={1} d="M7.4 12.4l3.1 3.1 6.1-6.6" {...stroke} strokeWidth={2.8} />,
  book: (
    <g transform="translate(5.4 5.6) scale(0.55)" {...stroke} strokeWidth={3}>
      <path className="cg-draw" pathLength={1} d="M12 7v14" />
      <path className="cg-draw" style={{ animationDelay: "60ms" }} pathLength={1} d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />
    </g>
  ),
  inaccuracy: (
    <>
      <Query x={9.6} s={0.86} d={100} />
      <Bang x={16.6} d={260} />
    </>
  ),
  mistake: <Query x={12} d={100} />,
  miss: (
    <>
      <path className="cg-draw" style={{ animationDelay: "100ms" }} pathLength={1} d="M8.6 8.6l6.8 6.8" {...stroke} strokeWidth={2.8} />
      <path className="cg-draw" style={{ animationDelay: "220ms" }} pathLength={1} d="M15.4 8.6l-6.8 6.8" {...stroke} strokeWidth={2.8} />
    </>
  ),
  blunder: (
    <>
      <Query x={8.7} s={0.86} d={100} />
      <Query x={15.5} s={0.86} d={200} />
    </>
  ),
};

const MOTION: Partial<Record<Cls, string>> = { brilliant: "cg-celebrate", great: "cg-celebrate", miss: "cg-shake", mistake: "cg-shake", blunder: "cg-shake" };

export function ClsGlyph({
  cls,
  size = 20,
  className = "",
  shadow,
  animate,
}: {
  cls: Cls;
  size?: number | string;
  className?: string;
  shadow?: boolean;
  animate?: boolean;
}) {
  const m = CLS_META[cls];
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${animate ? `cg cg-on ${MOTION[cls] ?? ""}` : "cg"} ${className}`}
      role="img"
      aria-label={m.label}
      overflow="visible"
      style={{ width: size, height: size, overflow: "visible", ...(shadow ? { filter: "drop-shadow(0 1px 2px rgb(0 0 0 / .45))" } : {}) }}
    >
      <title>{m.label}</title>
      {animate && MOTION[cls] === "cg-celebrate" && <circle className="cg-ring" cx={12} cy={12} r={12} fill="none" stroke={m.color} strokeWidth={2} />}
      <g className="cg-disc">
        <circle cx={12} cy={12} r={12} fill={m.color} />
        <circle cx={12} cy={12} r={11.3} fill="none" stroke="rgb(0 0 0 / .18)" strokeWidth={1.4} />
        <circle cx={12} cy={12} r={10.4} fill="none" stroke="rgb(255 255 255 / .16)" strokeWidth={0.8} />
        {GLYPH[cls]}
      </g>
    </svg>
  );
}
