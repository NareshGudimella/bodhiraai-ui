import type { NavItem } from "@/components/nav-links";

/** The website and content roles' own account settings (2026-11-29). */
const ACCOUNT: NavItem = { group: "Account", label: "Settings", href: "/app/settings", icon: "👤" };

/** The Web Studio sidebar, grouped as in the legacy CMS layout. */
export const CMS_NAV: NavItem[] = [
  { group: "Overview", label: "Dashboard", href: "/app/website", icon: "📊" },
  { group: "Content", label: "Pages", href: "/app/website/pages", icon: "📄" },
  { group: "Content", label: "Services", href: "/app/website/services", icon: "🧩" },
  { group: "Content", label: "Features", href: "/app/website/features", icon: "⭐" },
  { group: "Content", label: "Testimonials", href: "/app/website/testimonials", icon: "💬" },
  { group: "Content", label: "FAQs", href: "/app/website/faqs", icon: "❓" },
  { group: "Content", label: "Team", href: "/app/website/team", icon: "👔" },
  { group: "Blog", label: "Posts", href: "/app/website/posts", icon: "✍️" },
  { group: "Blog", label: "Success Stories", href: "/app/website/posts?category=success-stories", icon: "🏆" },
  { group: "Blog", label: "Categories", href: "/app/website/categories", icon: "🗂️" },
  { group: "Site", label: "Site Images", href: "/app/website/images", icon: "🖼️" },
  { group: "Site", label: "Menus", href: "/app/website/menus", icon: "☰" },
  { group: "Site", label: "Social Links", href: "/app/website/social", icon: "🔗" },
  { group: "Site", label: "Media", href: "/app/website/media", icon: "🎞️" },
  { group: "Leads", label: "Demo Requests", href: "/app/website/demos", icon: "📅" },
  { group: "Leads", label: "Contact Messages", href: "/app/website/contacts", icon: "📥" },
  { group: "Leads", label: "Newsletter", href: "/app/website/subscribers", icon: "📰" },
  { group: "Configure", label: "Global Settings", href: "/app/website/settings", icon: "⚙️" },
];

/** Content managers: the course library only (2026-11-29; the website moved to the CMS Manager). not in legacy */
export const CONTENT_MANAGER_NAV: NavItem[] = [
  { group: "Course content", label: "Subjects", href: "/app/subjects", icon: "📚" },
  { group: "Course content", label: "Tests", href: "/app/tests", icon: "📝" },
  { group: "Course content", label: "Curriculum", href: "/app/curriculum", icon: "🗂️" },
  { group: "Course content", label: "Video processing", href: "/app/system/video-processing", icon: "🎞️" },
  ACCOUNT,
];

/** CMS managers: the whole Web Studio except the leads, plus the SEO overview and their account (not in legacy). */
export const CMS_MANAGER_NAV: NavItem[] = [
  ...CMS_NAV.filter((i) => i.group !== "Leads" && i.group !== "Configure"),
  { group: "Configure", label: "SEO overview", href: "/app/website/seo", icon: "🔎" },
  ...CMS_NAV.filter((i) => i.group === "Configure"),
  ACCOUNT,
];

/** The SEO panel (not in legacy): the overview, the website content editors it may use, and the seo settings group. */
export const SEO_NAV: NavItem[] = [
  { group: "SEO", label: "Overview", href: "/app/website/seo", icon: "🔎" },
  { group: "SEO", label: "SEO Settings", href: "/app/website/settings?tab=seo", icon: "⚙️" },
  { group: "Website", label: "Pages", href: "/app/website/pages", icon: "📄" },
  { group: "Website", label: "Posts", href: "/app/website/posts", icon: "✍️" },
  { group: "Website", label: "Categories", href: "/app/website/categories", icon: "🗂️" },
  { group: "Collections", label: "Services", href: "/app/website/services", icon: "🧩" },
  { group: "Collections", label: "Features", href: "/app/website/features", icon: "⭐" },
  { group: "Collections", label: "Testimonials", href: "/app/website/testimonials", icon: "💬" },
  { group: "Collections", label: "FAQs", href: "/app/website/faqs", icon: "❓" },
  { group: "Collections", label: "Team", href: "/app/website/team", icon: "👔" },
  { group: "Media", label: "Media", href: "/app/website/media", icon: "🎞️" },
  { group: "Media", label: "Site Images", href: "/app/website/images", icon: "🖼️" },
  ACCOUNT,
];
