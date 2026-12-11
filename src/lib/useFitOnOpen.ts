"use client";

import { useEffect, useRef } from "react";

/** When a lesson/course opens and its board would run off the bottom of the screen, scroll it up under the top bar. */
export function useFitOnOpen<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const board = el.querySelector(".board-wrap");
    const bottom = (board ?? el).getBoundingClientRect().bottom;
    if (bottom > window.innerHeight) el.scrollIntoView({ block: "start", behavior: "smooth" });
  }, []);
  return ref;
}
