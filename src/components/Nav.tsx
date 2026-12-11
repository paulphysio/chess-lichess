"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoMark } from "./Logo";
import { SearchBox } from "./SearchBox";
import { Search } from "./icons";

export function Nav() {
  const path = usePathname();
  const home = path === "/";
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <LogoMark />
          <span className="text-[15px] font-semibold tracking-tight">
            Chess<span className="text-gold">Lens</span>
          </span>
        </Link>
        <nav className="hidden sm:flex items-center gap-1 text-sm text-muted ml-4">
          <Link href="/" className={`rounded-lg px-3 py-1.5 hover:text-text transition ${home ? "text-text" : ""}`}>
            Search
          </Link>
          <Link
            href="/compare"
            className={`rounded-lg px-3 py-1.5 hover:text-text transition ${path.startsWith("/compare") ? "text-text" : ""}`}
          >
            Compare
          </Link>
        </nav>
        <div className="ml-auto hidden w-full max-w-sm sm:block">{!home && <SearchBox compact />}</div>
        {!home && (
          <Link href="/" aria-label="Search" className="ml-auto grid h-9 w-9 place-items-center rounded-xl border border-line-strong text-muted sm:hidden">
            <Search className="h-4 w-4" />
          </Link>
        )}
      </div>
    </header>
  );
}
