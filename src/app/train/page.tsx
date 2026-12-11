"use client";

import { RequireMe } from "@/components/me/SetMe";
import { Trainer } from "@/components/train/Trainer";

export default function Page() {
  return (
    <RequireMe title="Train on your own mistakes" body="Tell us your username and every mistake from your reviewed games becomes a puzzle here.">
      {(me) => <Trainer key={`${me.platform}:${me.username}`} me={me} />}
    </RequireMe>
  );
}
