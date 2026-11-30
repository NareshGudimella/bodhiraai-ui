// 2026-11-30: loaded in the browser (not in legacy). Client-safe values of lib/cms-api.ts (that file is server-only).
import type { Row } from "./cms-api";

/** Not in legacy: the URL identifier of a collection row: its slug (services, categories) or public_id; null when the API sent neither. */
export const rowRef = (row: Row): string | null =>
  typeof row.slug === "string" && row.slug
    ? row.slug
    : typeof row.public_id === "string"
      ? row.public_id
      : null;

export const RESOURCE_SLUGS = [
  "services",
  "features",
  "faqs",
  "testimonials",
  "team",
  "categories",
  "social",
] as const;

/** not in legacy: GET /cms/seo/overview. */
export const SEO_ISSUES: Record<string, string> = {
  missing_meta_title: "Missing meta title",
  meta_title_too_long: "Meta title too long",
  missing_meta_description: "Missing meta description",
  meta_description_too_long: "Meta description too long",
  missing_og_image: "Missing OG image",
  noindex: "Noindex",
  duplicate_meta_title: "Duplicate meta title",
};
