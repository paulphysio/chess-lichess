"use client";

import { RequireMe } from "@/components/me/SetMe";
import { CoachView } from "@/components/coach/CoachView";

export default function Page() {
  return (
    <RequireMe title="Your personal chess coach" body="We read your recent games, find the mistakes you keep making and build a plan to fix them.">
      {(me) => <CoachView key={`${me.platform}:${me.username}`} platform={me.platform} username={me.username} />}
    </RequireMe>
  );
}
