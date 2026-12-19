import type { NavItem } from "@/components/nav-links";
import type { Role } from "@/lib/roles";
import { CMS_MANAGER_NAV, CMS_NAV, CONTENT_MANAGER_NAV, SEO_NAV } from "../cms/(studio)/nav";

/** Super admin sidebar, shared by /super and the content library (/subjects, /quizzes). "Schools" are labelled "Institutions" (not in legacy). */
export const SUPER_NAV: NavItem[] = [
  { label: "Dashboard", href: "/app/dashboard", icon: "🏠", group: "Overview" },
  // not in legacy (2026-12-05): the Super Admin's reports (accounts the money ones, sales the customer ones).
  { label: "Reports", href: "/app/reports", icon: "📊", group: "Overview" },
  // Sections and labels regrouped 2026-11-29 (not in legacy). "Dashboard", "Subjects", "Quizzes" and "Settings"
  // keep their exact text: they are translated (lib/lang).
  { label: "Institutions", href: "/app/institutions", icon: "🏫", group: "Institutions" },
  { label: "Students", href: "/app/users/students", icon: "🎓", group: "Learners & families" },
  { label: "Individual students", href: "/app/individual-students", icon: "🎒", group: "Learners & families" },
  // Interested students from the public enquiry form: leads for individual students (2026-11-29).
  { label: "Student enquiries", href: "/app/enquiries", icon: "📨", group: "Learners & families" },
  // not in legacy (2026-12-05): sign-ups per app-link referral code (super admin and sales).
  { label: "Referrals", href: "/app/referrals", icon: "🔗", group: "Learners & families" },
  { label: "Teachers", href: "/app/users/teachers", icon: "🧑‍🏫", group: "Learners & families" },
  { label: "Parents", href: "/app/users/parents", icon: "👨‍👩‍👧", group: "Learners & families" },
  { label: "Subjects", href: "/app/subjects", icon: "📚", group: "Learning content" },
  { label: "Tests", href: "/app/tests", icon: "📝", group: "Learning content" },
  { label: "Curriculum", href: "/app/curriculum", icon: "🗂️", group: "Learning content" },
  { label: "Revenue", href: "/app/revenue", icon: "📈", group: "Revenue & billing" },
  { label: "Plans & pricing", href: "/app/plans", icon: "🏷️", group: "Revenue & billing" },
  { label: "Subscriptions", href: "/app/subscriptions", icon: "🔁", group: "Revenue & billing" },
  { label: "Invoices", href: "/app/invoices", icon: "🧾", group: "Revenue & billing" },
  { label: "Payments", href: "/app/payments", icon: "💳", group: "Revenue & billing" },
  // not in legacy (2026-12-05): payment gateway status dashboard (super admin and accounts).
  { label: "Payment status", href: "/app/payment-status", icon: "🚦", group: "Revenue & billing" },
  { label: "Super admins", href: "/app/users/super-admins", icon: "🛡️", group: "Bodhira team" },
  { label: "Staff", href: "/app/staff", icon: "🧑‍💼", group: "Bodhira team" },
  // not in legacy (2026-12-03): every setting, integration and health check on one page of cards.
  { label: "PMS", href: "/app/pms", icon: "🎛️", group: "System" },
  { label: "AI usage", href: "/app/ai-usage", icon: "🤖", group: "System" },
  { label: "System health", href: "/app/system/health", icon: "🩺", group: "System" },
  { label: "Video processing", href: "/app/system/video-processing", icon: "🎞️", group: "System" },
  { label: "Integrations", href: "/app/system/integrations", icon: "🔌", group: "System" },
  { label: "Email (SMTP or Amazon SES)", href: "/app/system/email", icon: "✉️", group: "System" },
  // not in legacy (2026-12-05): sign-in history and the audit log (super admin only).
  { label: "Login activity", href: "/app/login-activity", icon: "🔐", group: "System" },
  { label: "Audit log", href: "/app/audit-log", icon: "📜", group: "System" },
  { label: "Settings", href: "/app/settings", icon: "⚙️", group: "Account" },
];

const LEADS_NAV = CMS_NAV.filter((i) => i.group === "Leads");
const pick = (...hrefs: string[]) => SUPER_NAV.filter((i) => hrefs.includes(i.href));
const SETTINGS = pick("/app/settings");
/** Institutions and individual students as one "Customers" section (sales and accounts). */
const CUSTOMERS = (...extra: string[]) => pick("/app/institutions", "/app/individual-students", ...extra).map((i) => ({ ...i, group: "Customers" }));

/** Sales: its institutions, individual students and the leads. */
const SALES_NAV: NavItem[] = [
  ...CUSTOMERS(),
  ...pick("/app/enquiries", "/app/referrals").map((i) => ({ ...i, group: "Leads" })),
  ...pick("/app/reports").map((i) => ({ ...i, group: "Reports" })),
  ...LEADS_NAV,
  ...SETTINGS,
];

/** Accounts: institutions, individual students, money, and the company and billing settings. */
const ACCOUNTS_NAV: NavItem[] = [
  ...CUSTOMERS(),
  ...pick("/app/revenue", "/app/plans", "/app/subscriptions", "/app/invoices", "/app/payments", "/app/payment-status"),
  ...pick("/app/reports").map((i) => ({ ...i, group: "Reports" })),
  { label: "Company & billing", href: "/app/website/settings", icon: "🏢", group: "Settings" },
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
