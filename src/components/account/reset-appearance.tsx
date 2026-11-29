"use client";

import { useEffect } from "react";
import { CARDS_KEY, THEME_KEY } from "@/lib/appearance";

/**
 * not in legacy (2026-11-29): on the sign-in pages (signed-out visitors only), forget the last
 * user's look in this browser, so the next person on a shared computer starts from the default.
 * Their own choice comes back from their account right after sign-in (PreferencesSync).
 */
export function ResetAppearance() {
  useEffect(() => {
    try {
      localStorage.removeItem(THEME_KEY);
      localStorage.removeItem(CARDS_KEY);
    } catch {}
    const root = document.documentElement;
    root.setAttribute("data-theme", "classic");
    root.removeAttribute("data-cards");
  }, []);
  return null;
}
