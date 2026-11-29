"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Re-renders the server page every `seconds` while `on` (and the tab is visible). Not in legacy (2026-11-29). */
export function AutoRefresh({ on, seconds = 15 }: { on: boolean; seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, seconds * 1000);
    return () => clearInterval(id);
  }, [on, seconds, router]);
  return null;
}
