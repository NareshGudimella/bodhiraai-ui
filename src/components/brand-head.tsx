"use client";

import { useBrandHead } from "@/lib/branding";
import type { Branding } from "@/lib/brand-theme";

/** not in legacy (2026-12-05): a school's tab title and favicon on its sign-in and invite pages. */
export function BrandHead({ branding }: { branding: Branding }) {
  useBrandHead(branding);
  return null;
}
