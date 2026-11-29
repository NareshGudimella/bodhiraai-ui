import type { CSSProperties } from "react";

/** Settings → Appearance, stored in the browser under legacy's keys so a choice made there carries over. */
export const THEME_KEY = "bodhira-theme";
export const CARDS_KEY = "bodhira-cards";
/** not in legacy (2026-11-29): the desktop sidebar collapsed to an icon rail. */
export const SIDEBAR_KEY = "bodhira-sidebar";

/** `light` is Modern (stored as legacy's "light"); Classic is the default when nothing is saved (2026-11-29). */
export type Theme = "light" | "classic" | "dark";
export type CardStyle = "plain" | "colorful";

/**
 * Runs in <head> before paint: the saved theme (Classic when none is saved; Modern only when
 * "light" was chosen; Classic and Dark set `data-theme`), Colorful cards only when chosen (Plain is the default since 2026-11-29),
 * and the collapsed sidebar, so nothing jumps after load.
 */
export const APPEARANCE_SCRIPT = `try{var d=document.documentElement,t=localStorage.getItem('${THEME_KEY}');if(t==='dark')d.setAttribute('data-theme','dark');else if(t!=='light')d.setAttribute('data-theme','classic');if(localStorage.getItem('${CARDS_KEY}')==='colorful')d.setAttribute('data-cards','colorful');if(localStorage.getItem('${SIDEBAR_KEY}')==='collapsed')d.setAttribute('data-sidebar','collapsed');}catch(e){}`;

// Legacy's per-card palette: [soft, mid, light].
const PALETTE = [
  ["#EDE9FE", "#7C3AED", "#A78BFA"],
  ["#DCFCE7", "#15803D", "#4ADE80"],
  ["#FEF3C7", "#B45309", "#FBBF24"],
  ["#FCE7F3", "#BE185D", "#F472B6"],
  ["#DBEAFE", "#1D4ED8", "#60A5FA"],
  ["#CCFBF1", "#0F766E", "#2DD4BF"],
] as const;

/** Style for a `.ccard` at position `i`; only shown in colorful card mode. */
export function cardTone(i: number): CSSProperties {
  const [soft, mid, light] = PALETTE[i % PALETTE.length];
  return { "--cc-soft": soft, "--cc-mid": mid, "--cc-light": light } as CSSProperties;
}

/** Legacy's fixed indigo for teacher/student "AI tutor activity" cards (not part of the rotating palette). */
export const AI_TONE = { "--cc-soft": "#EEF2FF", "--cc-mid": "#4338CA", "--cc-light": "#A5B4FC" } as CSSProperties;
