import "server-only";
import { load } from "./load";

/** Field schema of a CMS collection (bodhiraai-api src/cms/cms.schema.ts). */
export type ResourceField = {
  name: string;
  label: string;
  type:
    "text" | "textarea" | "richtext" | "number" | "boolean" | "image" | "color";
  rules: string[];
  col?: boolean;
  help?: string;
};
export type ResourceMeta = {
  fields: ResourceField[];
  labels: [string, string];
  toggleable: boolean;
};
export type Row = Record<string, unknown> & { id: number };

export { RESOURCE_SLUGS, SEO_ISSUES, rowRef } from "./cms-shared";

export type CmsPage = {
  id: number;
  slug: string;
  name: string;
  template: string;
  status: string;
  is_system: boolean;
  meta_title: string | null;
  meta_description: string | null;
  meta_keywords: string | null;
  og_image: string | null;
  schema: unknown;
  noindex: boolean;
  sort_order: number;
  sections_count?: number;
  sections?: Section[];
};
export type Section = {
  id: number;
  type: string;
  key: string | null;
  eyebrow: string | null;
  heading: string | null;
  subheading: string | null;
  body: string | null;
  media_url: string | null;
  data: unknown;
  sort_order: number;
  is_active: boolean;
};
export type Category = { id: number; name: string; slug: string };
export type Tag = { id: number; name: string; slug: string };
export type Post = {
  id: number;
  title: string;
  slug: string;
  blog_category_id: number | null;
  excerpt: string | null;
  body: string | null;
  cover_image_url: string | null;
  status: string;
  published_at: string | null;
  is_featured: boolean;
  views: number;
  reading_minutes: number;
  meta_title: string | null;
  meta_description: string | null;
  og_image: string | null;
  created_at: string;
  category?: Category | null;
  author?: { id: number; name: string } | null;
  tags?: Tag[];
};
export type MenuItem = {
  id: number;
  parent_id: number | null;
  label: string;
  url: string;
  target: string;
  icon: string | null;
  sort_order: number;
  is_active: boolean;
  children?: MenuItem[];
};
export type Media = {
  id: number;
  media_folder_id: number | null;
  url: string;
  mime: string | null;
  size: number;
  width: number | null;
  height: number | null;
  alt: string | null;
  title: string | null;
  original_name: string | null;
};
export type Folder = {
  id: number;
  name: string;
  slug: string;
  parent_id: number | null;
};
export type Lead = Record<string, string | number | null> & {
  id: number;
  status: string;
  created_at: string;
};
export type SettingField = { key: string; label: string; type: string };

/** not in legacy: GET /cms/seo/overview (loaded in the browser since 2026-11-30: the page lives in seo/seo-client.tsx). */
export type SeoOverview = {
  counts: {
    pages: number;
    posts: number;
    with_issues: number;
    by_issue: Record<string, number>;
  };
  limits: { title: number; description: number };
  items: {
    type: "page" | "post";
    id: number;
    slug: string;
    title: string;
    status: string;
    meta_title: string | null;
    issues: string[];
  }[];
};

export type StudioOverview = {
  collections: { label: string; href: string; total: number; hidden: number }[];
  drafts: { pages: number; posts: number; scheduled_posts: number };
  posts_last_30d: number;
  post_views: number;
  media: { files: number; bytes: number };
  menu_items: number;
  social_links: number;
  seo: {
    pages_missing_meta: number;
    posts_missing_meta: number;
    posts_without_cover: number;
  };
  top_posts: {
    id: number;
    slug: string;
    title: string;
    views: number;
    published_at: string | null;
  }[];
};

export type SiteImagesData = {
  main: Record<string, { path: string; label: string; rec?: string }[]>;
  videos: { path: string; label: string; rec: string }[];
  overrides: Record<string, string>;
  can_browse_all: boolean;
};

export const siteImagesApi = {
  index: () => load<SiteImagesData>("/cms/images"),
};
