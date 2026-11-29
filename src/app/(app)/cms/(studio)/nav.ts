import type { NavItem } from "@/components/nav-links";

/** The Web Studio sidebar, grouped as in the legacy CMS layout. */
export const CMS_NAV: NavItem[] = [
  { group: "Overview", label: "Dashboard", href: "/website", icon: "📊" },
  { group: "Content", label: "Pages", href: "/website/pages", icon: "📄" },
  { group: "Content", label: "Services", href: "/website/services", icon: "🧩" },
  { group: "Content", label: "Features", href: "/website/features", icon: "⭐" },
  { group: "Content", label: "Testimonials", href: "/website/testimonials", icon: "💬" },
  { group: "Content", label: "FAQs", href: "/website/faqs", icon: "❓" },
  { group: "Content", label: "Team", href: "/website/team", icon: "👔" },
  { group: "Blog", label: "Posts", href: "/website/posts", icon: "✍️" },
  { group: "Blog", label: "Success Stories", href: "/website/posts?category=success-stories", icon: "🏆" },
  { group: "Blog", label: "Categories", href: "/website/categories", icon: "🗂️" },
  { group: "Site", label: "Site Images", href: "/website/images", icon: "🖼️" },
  { group: "Site", label: "Menus", href: "/website/menus", icon: "☰" },
  { group: "Site", label: "Social Links", href: "/website/social", icon: "🔗" },
  { group: "Site", label: "Media", href: "/website/media", icon: "🎞️" },
  { group: "Leads", label: "Demo Requests", href: "/website/demos", icon: "📅" },
  { group: "Leads", label: "Contact Messages", href: "/website/contacts", icon: "📥" },
  { group: "Leads", label: "Newsletter", href: "/website/subscribers", icon: "📰" },
  { group: "Configure", label: "Global Settings", href: "/website/settings", icon: "⚙️" },
];

/** Content managers: the course library only (2026-11-29; the website moved to the CMS Manager). not in legacy */
export const CONTENT_MANAGER_NAV: NavItem[] = [
  { group: "Course content", label: "Subjects", href: "/subjects", icon: "📚" },
  { group: "Course content", label: "Quizzes", href: "/quizzes", icon: "📝" },
  { group: "Course content", label: "Curriculum", href: "/curriculum", icon: "🗂️" },
];

/** CMS managers: the whole Web Studio except the leads (not in legacy). */
export const CMS_MANAGER_NAV: NavItem[] = CMS_NAV.filter((i) => i.group !== "Leads");

/** The SEO panel (not in legacy): the overview, the website content editors it may use, and the seo settings group. */
export const SEO_NAV: NavItem[] = [
  { group: "SEO", label: "Overview", href: "/website/seo", icon: "🔎" },
  { group: "SEO", label: "SEO Settings", href: "/website/settings?tab=seo", icon: "⚙️" },
  { group: "Website", label: "Pages", href: "/website/pages", icon: "📄" },
  { group: "Website", label: "Posts", href: "/website/posts", icon: "✍️" },
  { group: "Website", label: "Categories", href: "/website/categories", icon: "🗂️" },
  { group: "Collections", label: "Services", href: "/website/services", icon: "🧩" },
  { group: "Collections", label: "Features", href: "/website/features", icon: "⭐" },
  { group: "Collections", label: "Testimonials", href: "/website/testimonials", icon: "💬" },
  { group: "Collections", label: "FAQs", href: "/website/faqs", icon: "❓" },
  { group: "Collections", label: "Team", href: "/website/team", icon: "👔" },
  { group: "Media", label: "Media", href: "/website/media", icon: "🎞️" },
  { group: "Media", label: "Site Images", href: "/website/images", icon: "🖼️" },
];
