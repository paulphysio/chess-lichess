import type { ReactNode } from "react";
import Link from "next/link";

/** Page-level section: kicker + serif title, separated by a hairline — no boxes. */
export function Section({
  id,
  kicker,
  title,
  sub,
  right,
  children,
  className = "",
}: {
  id?: string;
  kicker?: string;
  title?: ReactNode;
  sub?: ReactNode;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`scroll-mt-28 border-t border-line py-8 first:border-t-0 sm:py-12 ${className}`}>
      {(title || kicker) && (
        <header className="mb-6 flex flex-wrap items-end gap-x-4 gap-y-3">
          <div className="min-w-0">
            {kicker && <div className="kicker mb-1.5">{kicker}</div>}
            {title && <h2 className="font-display text-[length:calc(30px*var(--ts))] leading-[1.05] tracking-tight sm:text-[length:calc(40px*var(--ts))]">{title}</h2>}
            {sub && <p className="mt-1.5 max-w-xl text-sm text-muted">{sub}</p>}
          </div>
          {right && <div className="ml-auto">{right}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

/** Sub-block inside a section: small heading, optional note. */
export function Block({ title, note, right, children, className = "" }: { title: ReactNode; note?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <div className="mb-4 flex items-start gap-3">
        <div className="min-w-0">
          <h3 className="text-[length:calc(15px*var(--ts))] font-semibold tracking-tight">{title}</h3>
          {note && <p className="mt-0.5 text-xs leading-relaxed text-muted">{note}</p>}
        </div>
        {right && <div className="ml-auto shrink-0">{right}</div>}
      </div>
      {children}
    </div>
  );
}

export function Stat({ label, value, sub, accent, big }: { label: string; value: ReactNode; sub?: ReactNode; accent?: string; big?: boolean }) {
  return (
    <div className="min-w-0">
      <div className="eyebrow truncate">{label}</div>
      <div className={`mt-1 font-semibold tracking-tight tnum ${big ? "text-4xl" : "text-2xl"}`} style={accent ? { color: accent } : undefined}>
        {value}
      </div>
      {sub && <div className="mt-0.5 truncate text-xs text-muted">{sub}</div>}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  size = "md",
  full,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode; count?: number }[];
  size?: "sm" | "md";
  full?: boolean;
}) {
  return (
    <div className={`no-scrollbar flex gap-0.5 overflow-x-auto rounded-full bg-surface p-1 ${full ? "w-full" : "w-fit max-w-full"} ${size === "sm" ? "text-xs" : "text-sm"}`} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`flex shrink-0 items-center justify-center gap-1.5 rounded-full font-medium transition ${full ? "flex-1" : ""} ${
            size === "sm" ? "px-3 py-1" : "px-4 py-1.5"
          } ${value === o.value ? "bg-surface-3 text-text shadow-[0_1px_0_rgb(255_255_255/0.06)_inset]" : "text-muted hover:text-text"}`}
        >
          {o.label}
          {o.count != null && <span className={`text-[length:calc(10px*var(--ts))] tnum ${value === o.value ? "text-gold" : "text-faint"}`}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function TitleBadge({ title }: { title?: string }) {
  if (!title) return null;
  return <span className="rounded-[4px] bg-[#a13a2b] px-1 py-px text-[length:calc(10px*var(--ts))] font-bold leading-none tracking-wide text-white">{title}</span>;
}

export function ResultDot({ result, size = "md" }: { result: "win" | "loss" | "draw"; size?: "sm" | "md" }) {
  const map = { win: ["W", "bg-win/15 text-win"], loss: ["L", "bg-loss/15 text-loss"], draw: ["D", "bg-draw/15 text-draw"] } as const;
  return (
    <span className={`grid shrink-0 place-items-center rounded-full font-bold ${size === "sm" ? "h-5 w-5 text-[length:calc(10px*var(--ts))]" : "h-7 w-7 text-[length:calc(11px*var(--ts))]"} ${map[result][1]}`}>{map[result][0]}</span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="py-10 text-center text-sm text-muted">{children}</div>;
}

export function Button({
  children,
  href,
  onClick,
  variant = "primary",
  size = "md",
  className = "",
  disabled,
  type = "button",
}: {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "quiet";
  size?: "sm" | "md" | "lg";
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const cls = `inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.97] disabled:opacity-50 ${
    size === "sm" ? "h-8 px-3.5 text-xs" : size === "lg" ? "h-12 px-6 text-[length:calc(15px*var(--ts))]" : "h-10 px-5 text-sm"
  } ${
    variant === "primary"
      ? "bg-gold text-black hover:brightness-110"
      : variant === "ghost"
        ? "border border-line-strong text-text hover:bg-surface-2"
        : "text-muted hover:text-text"
  } ${className}`;
  if (href)
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={cls}>
      {children}
    </button>
  );
}

export function Meter({ value, max = 100, color = "var(--gold)", height = 6 }: { value: number; max?: number; color?: string; height?: number }) {
  return (
    <div className="w-full overflow-hidden rounded-full bg-surface-3" style={{ height }}>
      <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.max(0, Math.min(100, (value / max) * 100))}%`, background: color }} />
    </div>
  );
}

export function Tone({ tone, children }: { tone: "good" | "bad" | "neutral" | "ok"; children: ReactNode }) {
  const c = tone === "good" ? "var(--win)" : tone === "bad" ? "var(--loss)" : "var(--gold)";
  return (
    <div className="relative pl-4">
      <span className="absolute left-0 top-1 bottom-1 w-[3px] rounded-full" style={{ background: c }} />
      {children}
    </div>
  );
}
