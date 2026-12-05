/** Mirrors Role in bodhiraai-api (and App\Enums\Role in the legacy app). */
export type Role =
  | 'student'
  | 'teacher'
  | 'parent'
  | 'admin'
  | 'super_admin'
  | 'content_manager'
  | 'cms_manager'
  | 'sales'
  | 'accounts'
  | 'seo'
  | 'branch_manager';

/** Labels shown in the UI (API `role_label` for the same roles). */
export const ROLE_LABELS: Record<Role, string> = {
  student: 'Student',
  teacher: 'Teacher',
  parent: 'Parent',
  admin: 'Institution Admin',
  super_admin: 'Super Admin',
  content_manager: 'Content Manager',
  cms_manager: 'CMS Manager',
  sales: 'Sales',
  accounts: 'Accounts',
  seo: 'SEO',
  branch_manager: 'Branch Manager',
};

/**
 * Role → home page. Clean URLs (not in legacy, 2026-11-29: lib/routes.ts maps `/dashboard` to each
 * role’s own page; legacy sent students to /student, teachers to /teacher, …).
 */
export const ROLE_HOME: Record<Role, string> = {
  student: '/app/dashboard',
  teacher: '/app/dashboard',
  parent: '/app/dashboard',
  admin: '/app/dashboard',
  super_admin: '/app/dashboard',
  // 2026-11-29 (not in legacy): courses only; the website belongs to the CMS Manager (Web Studio login).
  content_manager: '/app/subjects',
  cms_manager: '/app/website',
  sales: '/app/institutions',
  accounts: '/app/institutions',
  seo: '/app/website/seo',
  branch_manager: '/app/dashboard',
};

/** Role groups shared by the area table below and the pages' `requireRole()` (not in legacy). */
export const SUPER_ONLY: Role[] = ['super_admin'];
/** Plan, billing, revenue, subscriptions, invoices. */
export const MONEY: Role[] = ['super_admin', 'accounts'];
/** Institutions, individual students. */
export const STAFF_ALL: Role[] = ['super_admin', 'sales', 'accounts'];
/** Demo requests, contacts, newsletter, enquiries. */
export const LEADS: Role[] = ['super_admin', 'sales'];
/** Course content library and syllabi. */
export const CONTENT: Role[] = ['super_admin', 'content_manager'];
/** The Web Studio itself (dashboard, menus): the CMS Manager and the super admin. */
export const STUDIO: Role[] = ['super_admin', 'cms_manager'];
/** Website content (pages, posts, collections, media, images). */
export const WEBSITE: Role[] = ['super_admin', 'cms_manager', 'seo'];
/** The institution's own admin pages (billing, branches, syllabi). */
export const ADMIN_ONLY: Role[] = ['admin'];

/**
 * Sections that belong to particular roles. The longest matching prefix wins,
 * so a prefix lists the roles that may open it and its children. This is the
 * optimistic proxy check: pages still call requireRole() with the same groups.
 */
export const ROLE_AREAS: Record<string, Role[]> = {
  // Keyed by the pages' own (internal) paths; proxy.ts checks them after mapping a clean URL (lib/routes.ts).
  '/student': ['student'],
  '/teacher': ['teacher'],
  '/parent': ['parent'],
  '/subjects': CONTENT,
  '/quizzes': CONTENT,
  '/cms': STUDIO,
  '/cms/pages': WEBSITE,
  '/cms/posts': WEBSITE,
  '/cms/media': WEBSITE,
  '/cms/images': WEBSITE,
  '/cms/services': WEBSITE,
  '/cms/features': WEBSITE,
  '/cms/testimonials': WEBSITE,
  '/cms/faqs': WEBSITE,
  '/cms/team': WEBSITE,
  '/cms/categories': WEBSITE,
  // Each role sees its own groups: accounts the company and billing ones, seo the seo one.
  '/cms/settings': [...WEBSITE, 'accounts'],
  '/cms/demos': LEADS,
  '/cms/contacts': LEADS,
  '/cms/subscribers': LEADS,
  '/seo': ['super_admin', 'cms_manager', 'seo'],
  '/account': ['cms_manager', 'seo', 'content_manager'],
  '/super': STAFF_ALL,
  '/super/users': SUPER_ONLY,
  '/super/ai': SUPER_ONLY,
  '/super/login-activity': SUPER_ONLY, // not in legacy (2026-12-05)
  '/super/audit-log': SUPER_ONLY,
  '/super/health': SUPER_ONLY,
  '/super/video-processing': ['super_admin', 'content_manager'],
  '/super/integrations': SUPER_ONLY,
  '/super/mail-settings': SUPER_ONLY,
  '/super/staff': SUPER_ONLY,
  '/super/curriculum': CONTENT,
  '/super/boards': CONTENT,
  '/super/plans': MONEY,
  '/super/revenue': MONEY,
  '/super/billing': MONEY,
  '/super/payment-status': MONEY, // not in legacy (2026-12-05)
  '/super/subscriptions': MONEY,
  '/super/invoices': MONEY,
  '/super/enquiries': LEADS,
  // not in legacy (2026-12-05): the app-link referral report.
  '/super/referrals': LEADS,
  '/admin': ['admin', 'branch_manager'],
  '/admin/billing': ADMIN_ONLY,
  '/admin/branches': ADMIN_ONLY,
  '/admin/curriculum': ADMIN_ONLY,
  '/admin/admins': ADMIN_ONLY,
  // not in legacy (2026-12-05): the first-sign-in wizard for students added by their school.
  '/onboarding': ['student'],
  // not in legacy (2026-12-05): every role, for a temporary password set by staff.
  '/change-password': Object.keys(ROLE_LABELS) as Role[],
  '/checkout': ['student'],
  '/invoices': ['student'],
};

/** Roles allowed in the area that owns `path`, or null when no area claims it. */
export function areaRoles(path: string): Role[] | null {
  const prefix = Object.keys(ROLE_AREAS)
    .filter((p) => path === p || path.startsWith(`${p}/`))
    .sort((a, b) => b.length - a.length)[0];
  return prefix ? ROLE_AREAS[prefix] : null;
}

/** Path prefixes that need a signed-in user; checked optimistically in proxy.ts. */
export const PROTECTED_PREFIXES = [...Object.keys(ROLE_AREAS), '/paywall', '/billing'];

/** Pages for guests only (legacy `guest` middleware): signed-in users go home. */
export const GUEST_ONLY = ['/login', '/register/student', '/web-admin/login', '/website/login', '/forgot-password', '/reset-password'];

export function homeFor(role: string | undefined): string {
  return ROLE_HOME[role as Role] ?? '/';
}

/** Roles a super admin may give a staff account (not in legacy). */
export const STAFF_ROLES: [Role, string][] = (['content_manager', 'cms_manager', 'sales', 'accounts', 'seo'] as Role[]).map((r) => [r, ROLE_LABELS[r]]);
