"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";

import type { Branding } from "./brand-theme";

export type { BrandTheme, Branding } from "./brand-theme";

const VARS = {
  "--b-primary": "primary",
  "--b-primary-dark": "primary_dark",
  "--b-primary-light": "primary_light",
  "--b-brand": "brand",
  "--b-brand-mid": "brand_mid",
  "--b-brand-lift": "brand_lift",
  "--b-on-brand": "on_brand",
} as const;

/**
 * Browser tab title ("<page> · Bodhira" becomes "<page> · <name>") and favicon (the logo). Pages and
 * the router rewrite both on navigation, so a MutationObserver puts the school's back; `restore` undoes it.
 */
function brandHead(name: string, logo: string | null) {
  const changed = new Map<HTMLLinkElement, string>();
  const fix = () => {
    const t = document.title;
    if (t === "Bodhira") document.title = name;
    else if (t.endsWith(" · Bodhira")) document.title = `${t.slice(0, -"Bodhira".length)}${name}`;
    if (!logo) return;
    for (const l of document.head.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]')) {
      if (l.href === logo) continue;
      if (!changed.has(l)) changed.set(l, l.href);
      l.href = logo;
    }
  };
  fix();
  const observer = new MutationObserver(fix);
  observer.observe(document.head, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["href"] });
  return () => {
    observer.disconnect();
    if (document.title === name) document.title = "Bodhira";
    else if (document.title.endsWith(` · ${name}`)) document.title = `${document.title.slice(0, -name.length)}Bodhira`;
    for (const [l, href] of changed) l.href = href;
  };
}

/** Title and favicon only (the sign-in and invite pages, which colour themselves through AuthShell). */
export function useBrandHead(branding: Branding | null | undefined) {
  const name = branding?.name;
  const logo = branding?.logo;
  useEffect(() => (name ? brandHead(name, logo ?? null) : undefined), [name, logo]);
}

/**
 * The student shell's look: sets `--b-*` and `data-branded` on <html> (globals.css maps them onto
 * the colour variables for Modern, Classic and Dark), plus title and favicon. Removed on unmount, so
 * signing out or "Login as" back restores Bodhira.
 */
export function useBranding(branding: Branding | null | undefined) {
  useBrandHead(branding);
  const theme = branding?.theme;
  useEffect(() => {
    if (!theme) return;
    const root = document.documentElement;
    for (const [v, k] of Object.entries(VARS)) root.style.setProperty(v, theme[k]);
    root.dataset.branded = "";
    return () => {
      for (const v of Object.keys(VARS)) root.style.removeProperty(v);
      delete root.dataset.branded;
    };
  }, [theme]);
}

/**
 * not in legacy (2026-12-22): the signed-in institution's look, remembered in this browser so
 * a refresh shows its name, logo and colours at once instead of Bodhira's first. `undefined`
 * means not known yet; `null` means Bodhira's own look. Cleared on sign-out.
 */
const SHELL_BRAND = "bodhira.shell-brand";
const noSubscribe = () => () => {};
export function useRememberedBranding(): Branding | null | undefined {
  const raw = useSyncExternalStore(
    noSubscribe,
    () => {
      try {
        return localStorage.getItem(SHELL_BRAND);
      } catch {
        return null;
      }
    },
    () => null,
  );
  return useMemo(() => {
    if (raw === null) return undefined;
    try {
      return JSON.parse(raw) as Branding | null;
    } catch {
      return undefined;
    }
  }, [raw]);
}
export function rememberBranding(b: Branding | null) {
  try {
    localStorage.setItem(SHELL_BRAND, JSON.stringify(b));
  } catch {
    // private mode or storage full: the shell just loads as before
  }
}
export function forgetBranding() {
  try {
    localStorage.removeItem(SHELL_BRAND);
  } catch {
    // nothing stored
  }
}
