"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "../Logo";
import { SearchBox } from "../SearchBox";
import { Cap, Home, List, Search, Target, Trophy } from "../icons";
import { useMe } from "@/lib/storage";

const TABS = [
  { href: "/", label: "Home", icon: Home, match: (p: string) => p === "/" },
  { href: "/games", label: "Games", icon: List, match: (p: string) => p.startsWith("/games") || p.includes("/game/") },
  { href: "/train", label: "Train", icon: Target, match: (p: string) => p.startsWith("/train") },
  { href: "/coach", label: "Coach", icon: Cap, match: (p: string) => p.startsWith("/coach") || p.endsWith("/coach") },
  { href: "/legends", label: "Legends", icon: Trophy, match: (p: string) => p.startsWith("/legends") },
];

export function TopBar() {
  const path = usePathname();
  const me = useMe();
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:h-16 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <LogoMark className="h-7 w-7" />
          <span className="text-[length:calc(15px*var(--ts))] font-semibold tracking-tight">
            Chess<span className="text-gold">Lens</span>
          </span>
        </Link>
        <nav className="ml-4 hidden items-center gap-0.5 text-sm md:flex lg:ml-6 lg:gap-1">
          {TABS.map((t) => (
            <Link key={t.href} href={t.href} className={`rounded-full px-3 py-1.5 transition lg:px-3.5 ${t.match(path) ? "bg-surface text-text" : "text-muted hover:text-text"}`}>
              {t.label}
            </Link>
          ))}
          <Link href="/compare" className={`hidden rounded-full px-3.5 py-1.5 transition xl:block ${path.startsWith("/compare") ? "bg-surface text-text" : "text-muted hover:text-text"}`}>
            Compare
          </Link>
        </nav>
        <div className="ml-auto hidden w-full max-w-xs lg:block">{path !== "/search" && <SearchBox compact />}</div>
        <div className="ml-auto flex items-center gap-2 lg:ml-3">
          {me && (
            <Link
              href={`/${me.platform}/${encodeURIComponent(me.username)}`}
              className="max-w-[140px] truncate rounded-full bg-surface px-3 py-1.5 text-xs font-medium text-muted"
            >
              {me.username}
            </Link>
          )}
          <Link href="/search" aria-label="Search" className="grid h-9 w-9 place-items-center rounded-full bg-surface text-muted lg:hidden">
            <Search className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/90 backdrop-blur-xl md:hidden">
      <div className="mx-auto grid h-16 max-w-md grid-cols-5">
        {TABS.map((t) => {
          const active = t.match(path);
          const Icon = t.icon;
          return (
            <Link key={t.href} href={t.href} className={`flex flex-col items-center justify-center gap-1 text-[length:calc(10px*var(--ts))] font-medium transition ${active ? "text-gold" : "text-faint"}`}>
              <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.2 : 1.8} />
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
