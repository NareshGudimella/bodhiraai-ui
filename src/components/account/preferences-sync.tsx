"use client";

import { useEffect } from "react";
import { savePreferences } from "@/lib/account-actions";
import { CARDS_KEY, THEME_KEY } from "@/lib/appearance";
import { applyAppearance, isCards, isTheme, recentlyChanged } from "./appearance-picker";

/**
 * not in legacy (2026-11-29): keeps this browser in step with the display choices saved on the
 * account (GET /me/preferences, read by the dashboard shell). The browser copy is only a cache so
 * the boot script can paint the right theme at once; the account wins. An account with nothing
 * saved yet takes this browser's earlier choice (made when it was stored in the browser only).
 */
export function PreferencesSync({ saved, viewing }: { saved: { theme?: unknown; cards?: unknown } | null; viewing: boolean }) {
  const theme = saved?.theme;
  const cards = saved?.cards;
  useEffect(() => {
    if (!saved || recentlyChanged()) return; // couldn't load them, or a change here is still saving
    if (isTheme(theme) || isCards(cards)) {
      applyAppearance({ theme, cards }, !viewing);
      return;
    }
    if (viewing) return;
    let local: { theme?: string | null; cards?: string | null } = {};
    try {
      local = { theme: localStorage.getItem(THEME_KEY), cards: localStorage.getItem(CARDS_KEY) };
    } catch {}
    const upload = { ...(isTheme(local.theme) && { theme: local.theme }), ...(isCards(local.cards) && { cards: local.cards }) };
    if (upload.theme || upload.cards) void savePreferences(upload);
  }, [saved, theme, cards, viewing]);
  return null;
}
