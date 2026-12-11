"use client";

export function Radar({ axes, size = 260, color = "var(--gold)" }: { axes: { label: string; value: number }[]; size?: number; color?: string }) {
  const n = axes.length;
  const c = size / 2;
  const r = size / 2 - 36;
  const pt = (i: number, v: number) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [c + Math.cos(a) * r * (v / 100), c + Math.sin(a) * r * (v / 100)] as const;
  };
  const poly = axes.map((ax, i) => pt(i, Math.max(6, ax.value)).join(",")).join(" ");
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="h-auto w-full max-w-[300px]" role="img" aria-label="Playstyle radar">
      {[25, 50, 75, 100].map((lv) => (
        <polygon key={lv} points={axes.map((_, i) => pt(i, lv).join(",")).join(" ")} fill="none" stroke="var(--line-strong)" strokeWidth={lv === 100 ? 1 : 0.6} />
      ))}
      {axes.map((_, i) => {
        const [x, y] = pt(i, 100);
        return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="var(--line)" />;
      })}
      <polygon points={poly} fill={color} fillOpacity={0.18} stroke={color} strokeWidth={2} strokeLinejoin="round" style={{ animation: "rise .8s both" }} />
      {axes.map((ax, i) => {
        const [x, y] = pt(i, Math.max(6, ax.value));
        return <circle key={i} cx={x} cy={y} r={3} fill={color} />;
      })}
      {axes.map((ax, i) => {
        const [x, y] = pt(i, 122);
        return (
          <g key={ax.label}>
            <text x={x} y={y - 5} textAnchor="middle" className="fill-muted text-[length:calc(10px*var(--ts))]">
              {ax.label}
            </text>
            <text x={x} y={y + 8} textAnchor="middle" className="fill-text text-[length:calc(11px*var(--ts))] font-semibold tnum">
              {ax.value}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
