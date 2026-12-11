import type { ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`card p-5 sm:p-6 ${className}`}>{children}</section>;
}

export function CardHeader({
  icon,
  title,
  subtitle,
  right,
}: {
  icon?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="mb-5 flex items-start gap-3">
      {icon && <div className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface-3 text-gold [&>svg]:h-4 [&>svg]:w-4">{icon}</div>}
      <div className="min-w-0">
        <h3 className="text-[15px] font-semibold tracking-tight">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
      </div>
      {right && <div className="ml-auto shrink-0">{right}</div>}
    </div>
  );
}

export function Stat({ label, value, sub, accent }: { label: string; value: ReactNode; sub?: ReactNode; accent?: string }) {
  return (
    <div>
      <div className="eyebrow">{label}</div>
      <div className="mt-1.5 text-2xl font-semibold tracking-tight tnum" style={accent ? { color: accent } : undefined}>
        {value}
      </div>
      {sub && <div className="mt-0.5 text-xs text-muted">{sub}</div>}
    </div>
  );
}

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "gold" | "win" | "loss" }) {
  const cls = {
    neutral: "bg-surface-3 text-muted",
    gold: "bg-[var(--gold-soft)] text-gold",
    win: "bg-[rgb(74_222_128/0.12)] text-win",
    loss: "bg-[rgb(248_113_113/0.12)] text-loss",
  }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium ${cls}`}>{children}</span>;
}

export function TitleBadge({ title }: { title?: string }) {
  if (!title) return null;
  return (
    <span className="rounded-[5px] bg-[#a13a2b] px-1 py-px text-[10px] font-bold leading-none tracking-wide text-white align-middle">
      {title}
    </span>
  );
}

export function ResultDot({ result }: { result: "win" | "loss" | "draw" }) {
  const map = { win: ["W", "bg-win/15 text-win"], loss: ["L", "bg-loss/15 text-loss"], draw: ["D", "bg-draw/15 text-draw"] } as const;
  return <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-[11px] font-bold ${map[result][1]}`}>{map[result][0]}</span>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="grid min-h-24 place-items-center rounded-xl border border-dashed border-line text-sm text-muted">{children}</div>;
}
