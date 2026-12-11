"use client";

import { useState, type ReactNode } from "react";
import type { Platform } from "@/lib/types";
import { setMe, useMe, type Me } from "@/lib/storage";
import { useHydrated } from "@/lib/useHydrated";
import { SearchBox } from "../SearchBox";
import { PLATFORM_LABEL } from "@/lib/format";

/** Username form that checks the account exists, then saves it as "me". */
export function SetMeForm({ cta = "Save", onDone }: { cta?: string; onDone?: (me: Me) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const submit = async (platform: Platform, username: string) => {
    setBusy(true);
    setErr(null);
    try {
      const r = await fetch(`/api/player/${platform}/${encodeURIComponent(username)}?lite=1`);
      if (!r.ok) {
        const b = await r.json().catch(() => ({}));
        setErr(r.status === 404 ? `No ${PLATFORM_LABEL[platform]} account called "${username}".` : (b.error ?? "Couldn't reach the server, try again."));
        return;
      }
      const data = await r.json();
      const me = { platform, username: data.profile?.username ?? username };
      setMe(me);
      onDone?.(me);
    } catch {
      setErr("Network error, try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <SearchBox onSubmit={submit} cta={busy ? "Checking…" : cta} />
      {err && <p className="mt-3 text-sm text-loss">{err}</p>}
    </div>
  );
}

/** Renders children with the saved user, or an onboarding prompt if none is set. */
export function RequireMe({ title, body, children }: { title: ReactNode; body: ReactNode; children: (me: Me) => ReactNode }) {
  const me = useMe();
  const hydrated = useHydrated();
  if (!hydrated) return <div className="mx-auto max-w-4xl px-4 pt-10 sm:px-6"><div className="shimmer h-10 w-2/3 rounded-lg" /></div>;
  if (me) return <>{children(me)}</>;
  return (
    <div className="mx-auto max-w-xl px-4 pt-12 sm:px-6 sm:pt-20">
      <div className="kicker">First, who are you?</div>
      <h1 className="mt-2 font-display text-[length:calc(40px*var(--ts))] leading-[1.03] tracking-tight sm:text-5xl">{title}</h1>
      <p className="mt-3 text-muted">{body}</p>
      <div className="mt-8">
        <SetMeForm cta="This is me" />
      </div>
      <p className="mt-4 text-xs text-faint">Saved on this device only. No sign-up, no password.</p>
    </div>
  );
}
