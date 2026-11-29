"use client";

import { useSyncExternalStore } from "react";
import { savePreferences } from "@/lib/account-actions";
import { CARDS_KEY, THEME_KEY, type CardStyle, type Theme } from "@/lib/appearance";

/** Preview colours per theme: [page, card, sidebar, line, ink, brand button]. */
const THEMES: { value: Theme; label: string; hint: string; swatch: [string, string, string, string, string, string] }[] = [
  { value: "classic", label: "Classic", hint: "Warm cream with the Bodhira maroon sidebar (default)", swatch: ["#e6ddd0", "#ffffff", "#2a0e13", "#e3d5c1", "#1a0a0c", "#2a0e13"] },
  { value: "light", label: "Modern", hint: "Clean neutral surfaces and a light sidebar", swatch: ["#f6f7f9", "#ffffff", "#fbfbfc", "#e6e8ec", "#0f172a", "#2a0e13"] },
  { value: "dark", label: "Dark", hint: "Easy on the eyes at night", swatch: ["#140d11", "#271a22", "#100a0d", "#3d2c34", "#f6ece0", "#e2b873"] },
];
const CARDS: { value: CardStyle; label: string; hint: string; colors: string[] }[] = [
  { value: "plain", label: "Plain", hint: "One calm tone (default)", colors: ["#a87840", "#a87840", "#a87840", "#a87840"] },
  { value: "colorful", label: "Colorful", hint: "A colour per card, with matching buttons", colors: ["#7c3aed", "#15803d", "#b45309", "#be185d"] },
];

// The <html> attributes are the source of truth (set before paint, see APPEARANCE_SCRIPT).
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const readTheme = (): Theme => {
  const t = document.documentElement.getAttribute("data-theme");
  return t === "dark" || t === "classic" ? t : "light";
};
const readCards = (): CardStyle =>
  document.documentElement.getAttribute("data-cards") === "colorful" ? "colorful" : "plain";

/** Sets the <html> attribute and, unless `persist` is false, this browser's copy (the boot script reads it). */
function apply(attr: "data-theme" | "data-cards", key: string, value: string, on: boolean, persist = true) {
  const root = document.documentElement;
  if (on) root.setAttribute(attr, value);
  else root.removeAttribute(attr);
  if (persist)
    try {
      localStorage.setItem(key, value);
    } catch {}
  listeners.forEach((fn) => fn());
}

export const isTheme = (v: unknown): v is Theme => v === "light" || v === "classic" || v === "dark";
export const isCards = (v: unknown): v is CardStyle => v === "plain" || v === "colorful";

/**
 * not in legacy (2026-11-29): shows the account's saved choices (PreferencesSync). `persist`
 * false while viewing as someone else, so their look isn't left in the admin's browser.
 */
/** When this tab last changed the look; the account's copy may still be saving (see recentlyChanged). */
let lastLocalChange = 0;
/** True for a while after a change here, so a page loaded before the save finished doesn't undo it. */
export const recentlyChanged = () => Date.now() - lastLocalChange < 15_000;

export function applyAppearance(p: { theme?: unknown; cards?: unknown }, persist = true) {
  if (isTheme(p.theme)) apply("data-theme", THEME_KEY, p.theme, p.theme !== "light", persist);
  if (isCards(p.cards)) apply("data-cards", CARDS_KEY, p.cards, p.cards === "colorful", persist);
}

const optionClass =
  "group relative flex flex-col overflow-hidden rounded-xl bg-card text-left ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-card aria-pressed:ring-2 aria-pressed:ring-primary";

function Check({ at = "right-2.5 top-2.5" }: { at?: string }) {
  return (
    <span aria-hidden className={`absolute ${at} hidden size-5 place-items-center rounded-full bg-brand text-[11px] font-bold text-on-brand shadow-xs group-aria-pressed:grid`}>✓</span>
  );
}

/** A tiny app mock-up: sidebar, header bar, two cards and a button, in the theme’s colours. */
function ThemePreview({ swatch: [page, card, side, line, ink, button] }: { swatch: string[] }) {
  return (
    <span aria-hidden className="flex h-24 w-full gap-1.5 p-2" style={{ background: page }}>
      <span className="flex w-1/4 flex-col gap-1 rounded-md p-1.5" style={{ background: side, boxShadow: `inset 0 0 0 1px ${line}` }}>
        {[0, 1, 2].map((i) => <span key={i} className="h-1 rounded-full opacity-60" style={{ background: side.toLowerCase().startsWith("#f") ? ink : "#fdf4e8", width: `${80 - i * 15}%` }} />)}
      </span>
      <span className="flex flex-1 flex-col gap-1.5">
        <span className="flex h-5 items-center justify-between rounded-md px-1.5" style={{ background: card, boxShadow: `inset 0 0 0 1px ${line}` }}>
          <span className="h-1 w-1/3 rounded-full" style={{ background: ink, opacity: 0.7 }} />
          <span className="h-2.5 w-6 rounded" style={{ background: button }} />
        </span>
        <span className="flex flex-1 gap-1.5">
          {[0, 1].map((i) => (
            <span key={i} className="flex flex-1 flex-col justify-end gap-1 rounded-md p-1.5" style={{ background: card, boxShadow: `inset 0 0 0 1px ${line}` }}>
              <span className="h-1 w-2/3 rounded-full" style={{ background: ink, opacity: 0.25 }} />
              <span className="h-1.5 w-1/2 rounded-full" style={{ background: ink, opacity: 0.7 }} />
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}

/** A choice made on the Settings page: shown at once, kept in this browser and saved on the account. */
function choose(p: { theme?: Theme; cards?: CardStyle }, viewing: boolean) {
  lastLocalChange = Date.now();
  applyAppearance(p, !viewing);
  if (!viewing) void savePreferences(p);
}

/**
 * Settings → Appearance (legacy pmSetTheme / pmSetCards): switches instantly, is remembered in this
 * browser and (2026-11-29) saved on the account. While viewing as someone else: this page only.
 */
export function AppearancePicker({ viewing = false }: { viewing?: boolean }) {
  const setTheme = (theme: Theme) => choose({ theme }, viewing);
  const setCards = (cards: CardStyle) => choose({ cards }, viewing);
  // Server render shows the defaults; the client reads the real values after hydration.
  const theme = useSyncExternalStore(subscribe, readTheme, () => "classic" as Theme);
  const cards = useSyncExternalStore(subscribe, readCards, () => "plain" as CardStyle);
  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2.5 text-xs font-semibold text-ink">Theme</p>
        <div className="grid gap-3 sm:grid-cols-3" role="group" aria-label="Theme">
          {THEMES.map((o) => (
            <button key={o.value} type="button" aria-pressed={theme === o.value} onClick={() => setTheme(o.value)} className={optionClass}>
              <ThemePreview swatch={o.swatch} />
              <Check at="bottom-3 right-3" />
              <span className="border-t border-line px-3 py-2.5 pr-9">
                <span className="block text-sm font-semibold text-ink">{o.label}</span>
                <span className="block text-xs text-ink-3">{o.hint}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2.5 text-xs font-semibold text-ink">Card style</p>
        <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Card style">
          {CARDS.map((o) => (
            <button key={o.value} type="button" aria-pressed={cards === o.value} onClick={() => setCards(o.value)} className={`${optionClass} flex-row items-center gap-3 p-3`}>
              <span aria-hidden className="grid shrink-0 grid-cols-4 gap-1 rounded-lg bg-page p-2 ring-1 ring-inset ring-line">
                {o.colors.map((c, i) => (
                  <span key={i} className="flex h-8 w-5 flex-col justify-end overflow-hidden rounded-sm bg-card">
                    <span className="h-1 w-full" style={{ background: c }} />
                    <span className="m-1 h-1 rounded-full" style={{ background: c }} />
                  </span>
                ))}
              </span>
              <span className="min-w-0 pr-6">
                <span className="block text-sm font-semibold text-ink">{o.label}</span>
                <span className="block text-xs text-ink-3">{o.hint}</span>
              </span>
              <Check />
            </button>
          ))}
        </div>
      </div>
      <p className="text-[11px] text-ink-3">Saved in this browser and applied on every page; other devices keep their own choice.</p>
    </div>
  );
}
