import type { NavItem } from "@/components/nav-links";
import type { Role } from "@/lib/roles";
import { CMS_MANAGER_NAV, CMS_NAV, CONTENT_MANAGER_NAV, SEO_NAV } from "../cms/(studio)/nav";

/** Super admin sidebar, shared by /super and the content library (/subjects, /quizzes). "Schools" are labelled "Institutions" (not in legacy). */
export const SUPER_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: "🏠", group: "Overview" },
  // Sections and labels regrouped 2026-11-29 (not in legacy). "Dashboard", "Subjects", "Quizzes" and "Settings"
  // keep their exact text: they are translated (lib/lang).
  { label: "Institutions", href: "/institutions", icon: "🏫", group: "Institutions" },
  { label: "Students", href: "/users/students", icon: "🎓", group: "Learners & families" },
  { label: "Individual students", href: "/individual-students", icon: "🎒", group: "Learners & families" },
  // Interested students from the public enquiry form: leads for individual students (2026-11-29).
  { label: "Student enquiries", href: "/enquiries", icon: "📨", group: "Learners & families" },
  { label: "Teachers", href: "/users/teachers", icon: "🧑‍🏫", group: "Learners & families" },
  { label: "Parents", href: "/users/parents", icon: "👨‍👩‍👧", group: "Learners & families" },
  { label: "Subjects", href: "/subjects", icon: "📚", group: "Learning content" },
  { label: "Quizzes", href: "/quizzes", icon: "📝", group: "Learning content" },
  { label: "Curriculum", href: "/curriculum", icon: "🗂️", group: "Learning content" },
  { label: "Revenue", href: "/revenue", icon: "📈", group: "Revenue & billing" },
  { label: "Plans & pricing", href: "/plans", icon: "🏷️", group: "Revenue & billing" },
  { label: "Subscriptions", href: "/subscriptions", icon: "🔁", group: "Revenue & billing" },
  { label: "Invoices", href: "/invoices", icon: "🧾", group: "Revenue & billing" },
  { label: "Payments", href: "/payments", icon: "💳", group: "Revenue & billing" },
  { label: "Super admins", href: "/users/super-admins", icon: "🛡️", group: "Bodhira team" },
  { label: "Staff", href: "/staff", icon: "🧑‍💼", group: "Bodhira team" },
  { label: "AI usage", href: "/ai-usage", icon: "🤖", group: "System" },
  { label: "System health", href: "/system/health", icon: "🩺", group: "System" },
  { label: "Integrations", href: "/system/integrations", icon: "🔌", group: "System" },
  { label: "Email (SMTP)", href: "/system/email", icon: "✉️", group: "System" },
  { label: "Settings", href: "/settings", icon: "⚙️", group: "Account" },
];

const LEADS_NAV = CMS_NAV.filter((i) => i.group === "Leads");
const pick = (...hrefs: string[]) => SUPER_NAV.filter((i) => hrefs.includes(i.href));
const SETTINGS = pick("/settings");
/** Institutions and individual students as one "Customers" section (sales and accounts). */
const CUSTOMERS = (...extra: string[]) => pick("/institutions", "/individual-students", ...extra).map((i) => ({ ...i, group: "Customers" }));

/** Sales: its institutions, individual students and the leads. */
const SALES_NAV: NavItem[] = [
  ...CUSTOMERS(),
  ...pick("/enquiries").map((i) => ({ ...i, group: "Leads" })),
  ...LEADS_NAV,
  ...SETTINGS,
];

/** Accounts: institutions, individual students, money, and the company and billing settings. */
const ACCOUNTS_NAV: NavItem[] = [
  ...CUSTOMERS(),
  ...pick("/revenue", "/plans", "/subscriptions", "/invoices", "/payments"),
  { label: "Company & billing", href: "/website/settings", icon: "🏢", group: "Settings" },
  ...SETTINGS.map((i) => ({ ...i, group: "Settings" })),
];

/**
 * The sidebar for a role in the areas several roles share (/super, /subjects, /quizzes,
 * /cms): super admins see the area they are in, the others their own list.
 */
export function navFor(role: Role, area: "super" | "cms"): NavItem[] {
  switch (role) {
    case "sales": return SALES_NAV;
    case "accounts": return ACCOUNTS_NAV;
    case "content_manager": return CONTENT_MANAGER_NAV;
    case "cms_manager": return CMS_MANAGER_NAV;
    case "seo": return SEO_NAV;
    default: return area === "cms" ? CMS_NAV : SUPER_NAV;
  }
}

export function titleFor(role: Role, area: "super" | "cms"): string {
  switch (role) {
    case "sales": return "Sales";
    case "accounts": return "Accounts";
    case "content_manager": return "Content Manager";
    case "cms_manager": return "Web Studio";
    case "seo": return "SEO";
    default: return area === "cms" ? "Web Studio" : "Super Admin";
  }
}
