/**
 * not in legacy (2026-11-29): the super admin's users, one page per role (/super/users/<slug>) instead of one
 * page with every role mixed. Bodhira staff (content, sales, accounts, SEO) keep their own page, /super/staff.
 */
export type UserRolePage = {
  slug: string;
  /** API `role` values; more than one shows a sub-filter (`?type=`). */
  roles: { key: string; label: string }[];
  title: string;
  singular: string;
  subtitle: string;
  icon: string;
  /** Show the institution filter and the "By institution" breakdown. */
  bySchool: boolean;
  /** Split the total into institution vs Bodhira Direct (individual) accounts. */
  direct: boolean;
  /** Where the page lives when not under /super/users (institution admins: a tab of Institutions). */
  path?: string;
};

export const USER_ROLE_PAGES: UserRolePage[] = [
  { slug: "students", roles: [{ key: "student", label: "Students" }], title: "Students", singular: "student", subtitle: "Every learner on Bodhira: institution students and individual (Bodhira Direct) students.", icon: "🎓", bySchool: true, direct: true },
  { slug: "teachers", roles: [{ key: "teacher", label: "Teachers" }], title: "Teachers", singular: "teacher", subtitle: "Teachers across every institution.", icon: "🧑‍🏫", bySchool: true, direct: false },
  { slug: "parents", roles: [{ key: "parent", label: "Parents" }], title: "Parents", singular: "parent", subtitle: "Parents and guardians linked to institution and individual students.", icon: "👨‍👩‍👧", bySchool: true, direct: true },
  {
    slug: "institution-admins",
    roles: [{ key: "admin", label: "Institution admins" }, { key: "branch_manager", label: "Branch managers" }],
    title: "Institution admins",
    singular: "admin",
    subtitle: "The people who run each institution: its admins and, for multi-branch plans, branch managers.",
    icon: "🏛️",
    bySchool: true,
    direct: false,
    path: "/app/institutions/admins",
  },
  { slug: "super-admins", roles: [{ key: "super_admin", label: "Super admins" }], title: "Super admins", singular: "super admin", subtitle: "Bodhira accounts with full platform access.", icon: "🛡️", bySchool: false, direct: false },
];

export const userRolePage = (slug: string) => USER_ROLE_PAGES.find((p) => p.slug === slug);
export const rolePagePath = (p: UserRolePage) => p.path ?? `/app/users/${p.slug}`;
/** Old `/app/users?role=<role>` links: the page that now lists that role (staff roles live on /super/staff). */
export const pageForRole = (role: string) =>
  USER_ROLE_PAGES.find((p) => p.roles.some((r) => r.key === role))?.slug ?? (["content_manager", "cms_manager", "sales", "accounts", "seo"].includes(role) ? null : "students");
