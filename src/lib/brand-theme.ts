/**
 * not in legacy (2026-12-05): a school's white-label look for its students (API `school.branding`,
 * `login-branding`, invite peek). The theme is the API's effective 7-colour theme plus `on_brand`.
 */
export type BrandTheme = {
  primary: string;
  primary_dark: string;
  primary_light: string;
  brand: string;
  brand_mid: string;
  brand_lift: string;
  accent: string;
  on_brand: string;
};
export type Branding = { name: string; logo: string | null; theme: BrandTheme; login_url?: string };

const luma = (h: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b;
};
/** Readable text colour on `bg` (the API's rule for `on_brand`). */
export const inkOn = (bg: string) => (luma(bg) > 150 ? "#1A1A1A" : "#FFFFFF");

/** The CSS custom properties the sign-in pages (AuthShell) take from a theme. */
export function authVars(t: BrandTheme) {
  const wine = luma(t.brand) < luma(t.primary_dark) ? t.brand : t.primary_dark; // link colour on the white card
  return {
    "--auth-wine": wine,
    "--auth-maroon": t.brand,
    "--auth-deep": t.brand,
    "--auth-gold": t.primary,
    "--auth-gold-bright": t.primary_light,
    "--auth-grad": `linear-gradient(135deg, ${t.brand_mid}, ${t.brand})`,
    "--auth-on": t.on_brand,
    "--auth-ring": `color-mix(in srgb, ${wine} 18%, transparent)`,
  } as Record<string, string>;
}
