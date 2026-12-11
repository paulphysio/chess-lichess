"use client";

import { useEffect, useState } from "react";
import type { Platform } from "@/lib/types";
import { PLATFORM_LABEL } from "@/lib/format";

const STEPS = ["Fetching profile", "Loading ratings", "Downloading recent games", "Crunching the numbers"];

export function DashboardSkeleton({ platform, username }: { platform: Platform; username: string }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setStep((s) => Math.min(STEPS.length - 1, s + 1)), 1100);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
      <div className="card relative overflow-hidden p-6 sm:p-8">
        <div className="flex items-center gap-6">
          <div className="shimmer h-[88px] w-[88px] rounded-2xl" />
          <div className="flex-1 space-y-3">
            <div className="shimmer h-5 w-40 rounded-full" />
            <div className="text-3xl font-semibold tracking-tight sm:text-4xl">{username}</div>
            <div className="flex items-center gap-2 text-sm text-muted">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-gold" />
              </span>
              {STEPS[step]} from {PLATFORM_LABEL[platform]}…
            </div>
          </div>
        </div>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card h-[164px] p-5">
            <div className="shimmer h-4 w-20 rounded-full" />
            <div className="shimmer mt-5 h-9 w-28 rounded-lg" />
            <div className="shimmer mt-6 h-1.5 w-full rounded-full" />
          </div>
        ))}
      </div>
      <div className="mt-10 grid gap-4 lg:grid-cols-3">
        <div className="card shimmer h-[400px] lg:col-span-2" />
        <div className="card shimmer h-[400px]" />
      </div>
    </div>
  );
}
