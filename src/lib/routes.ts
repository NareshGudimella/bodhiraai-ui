import type { Role } from './roles';

/**
 * not in legacy (2026-11-29): clean URLs for the signed-in app, without the role in the path.
 *
 * Pages still live in their role folders (`app/(app)/teacher/classes`, …); proxy.ts rewrites
 * each clean URL to the page for the signed-in role (`/classes` → `/teacher/classes` for a
 * teacher, `/admin/classes` for an institution admin) and redirects the old URLs to the clean
 * ones. The role cookie is only a hint: every page still checks access with requireRole().
 *
 * Patterns: `:name` matches one segment, a trailing `*` the rest of the path (or nothing).
 * The first rule whose clean pattern and role match wins, so specific rules come first.
 */
export type RouteRule = { clean: string; internal: string; roles?: readonly Role[] };

/** Every signed-in page lives under this prefix (2026-11-29): the public site keeps the rest of the paths. */
export const APP_PREFIX = '/app';
/** Sign-in pages stay outside the prefix, with the other guest pages. */
const UNPREFIXED = new Set(['/website/login']);

const SUPER: Role[] = ['super_admin'];
const STAFF: Role[] = ['super_admin', 'sales', 'accounts'];
const LIBRARY: Role[] = ['super_admin', 'content_manager'];
const ADMINS: Role[] = ['admin', 'branch_manager'];

const RULES: RouteRule[] = [
  // Every role's own pages, one URL each.
  { clean: '/dashboard', internal: '/super', roles: SUPER },
  { clean: '/dashboard', internal: '/admin', roles: ADMINS },
  { clean: '/dashboard', internal: '/teacher', roles: ['teacher'] },
  { clean: '/dashboard', internal: '/student', roles: ['student'] },
  { clean: '/dashboard', internal: '/parent', roles: ['parent'] },
  { clean: '/settings', internal: '/super/settings', roles: STAFF },
  { clean: '/settings', internal: '/admin/settings', roles: ADMINS },
  { clean: '/settings', internal: '/teacher/settings', roles: ['teacher'] },
  { clean: '/settings', internal: '/student/settings', roles: ['student'] },
  { clean: '/settings', internal: '/parent/settings', roles: ['parent'] },
  // not in legacy (2026-11-29): the website and content roles' own account settings.
  { clean: '/settings', internal: '/account', roles: ['cms_manager', 'seo', 'content_manager'] },
  { clean: '/notifications*', internal: '/teacher/notifications*', roles: ['teacher'] },
  { clean: '/notifications*', internal: '/student/notifications*', roles: ['student'] },
  { clean: '/notifications*', internal: '/parent/notifications*', roles: ['parent'] },
  { clean: '/messages*', internal: '/teacher/chat*', roles: ['teacher'] },
  { clean: '/messages*', internal: '/parent/chat*', roles: ['parent'] },

  // Learning: subjects, chapters, lessons, tests (quizzes in the API; renamed for people 2026-11-29).
  { clean: '/subjects', internal: '/admin/subjects', roles: ADMINS },
  { clean: '/subjects*', internal: '/student/subjects*', roles: ['student'] },
  { clean: '/chapters/:id', internal: '/student/chapters/:id', roles: ['student'] },
  { clean: '/chapters/:id', internal: '/subjects/chapters/:id', roles: LIBRARY },
  { clean: '/lessons/:id', internal: '/student/lessons/:id', roles: ['student'] },
  { clean: '/lessons/:id', internal: '/subjects/lessons/:id/edit', roles: LIBRARY },
  { clean: '/tests/results/:id', internal: '/student/attempts/:id', roles: ['student'] },
  { clean: '/tests*', internal: '/student/quizzes*', roles: ['student'] },
  { clean: '/tests*', internal: '/teacher/quizzes*', roles: ['teacher'] },
  { clean: '/curriculum/boards*', internal: '/super/boards*', roles: LIBRARY },
  { clean: '/curriculum*', internal: '/super/curriculum*', roles: LIBRARY },
  { clean: '/curriculum', internal: '/admin/curriculum', roles: ADMINS },
  { clean: '/curriculum/:board', internal: '/admin/curriculum/:board', roles: ADMINS },
  { clean: '/library', internal: '/admin/content', roles: ADMINS },
  // The content library's own pages (folders /subjects and /quizzes); after the chapter and lesson rules.
  { clean: '/subjects*', internal: '/subjects*', roles: LIBRARY },
  { clean: '/tests*', internal: '/quizzes*', roles: LIBRARY },

  // Classes and teaching.
  { clean: '/classes*', internal: '/admin/classes*', roles: ADMINS },
  { clean: '/classes*', internal: '/teacher/classes*', roles: ['teacher'] },
  { clean: '/assignments*', internal: '/teacher/assignments*', roles: ['teacher'] },
  // not in legacy (2026-12-05): study notes.
  { clean: '/notes*', internal: '/teacher/notes*', roles: ['teacher'] },
  { clean: '/notes*', internal: '/student/notes*', roles: ['student'] },
  { clean: '/notes*', internal: '/admin/notes*', roles: ADMINS },
  { clean: '/assignments*', internal: '/student/assignments*', roles: ['student'] },
  { clean: '/live-classes*', internal: '/teacher/live*', roles: ['teacher'] },
  { clean: '/live-classes*', internal: '/student/live*', roles: ['student'] },
  { clean: '/students/:id', internal: '/teacher/students/:id', roles: ['teacher'] },
  // not in legacy (2026-11-29): the teacher's students, attendance, grading queue and class reports.
  { clean: '/students', internal: '/teacher/students', roles: ['teacher'] },
  { clean: '/attendance', internal: '/teacher/attendance', roles: ['teacher'] },
  { clean: '/grading', internal: '/teacher/grading', roles: ['teacher'] },
  { clean: '/reports*', internal: '/teacher/reports*', roles: ['teacher'] },
  // not in legacy (2026-12-05): the Super Admin's (and sales and accounts') and the institution admin's reports.
  { clean: '/reports*', internal: '/super/reports*', roles: STAFF },
  { clean: '/reports*', internal: '/admin/reports*', roles: ADMINS },

  // Student, parent and institution admin pages.
  { clean: '/ai-tutor*', internal: '/student/ai*', roles: ['student'] },
  { clean: '/badges', internal: '/student/badges', roles: ['student'] },
  // not in legacy (2026-11-29): the student's progress, attendance, class and planner.
  { clean: '/progress', internal: '/student/progress', roles: ['student'] },
  { clean: '/attendance', internal: '/student/attendance', roles: ['student'] },
  { clean: '/my-class', internal: '/student/class', roles: ['student'] },
  { clean: '/planner', internal: '/student/planner', roles: ['student'] },
  { clean: '/plan', internal: '/student/plan', roles: ['student'] },
  { clean: '/profile*', internal: '/student/profile*', roles: ['student'] },
  { clean: '/children*', internal: '/parent/children*', roles: ['parent'] },
  { clean: '/analytics', internal: '/admin/analytics', roles: ADMINS },
  { clean: '/branches', internal: '/admin/branches', roles: ADMINS },
  { clean: '/billing', internal: '/admin/billing', roles: ADMINS },
  { clean: '/billing/receipts/:id', internal: '/admin/billing/receipts/:id', roles: ADMINS },
  // People, one section per kind of account (2026-11-29); /users stays for old links (redirects).
  { clean: '/students*', internal: '/admin/students*', roles: ADMINS },
  { clean: '/teachers*', internal: '/admin/teachers*', roles: ADMINS },
  { clean: '/parents*', internal: '/admin/parents*', roles: ADMINS },
  { clean: '/admins*', internal: '/admin/admins*', roles: ADMINS },
  { clean: '/users*', internal: '/admin/users*', roles: ADMINS },

  // The platform (super admin and Bodhira staff).
  { clean: '/users*', internal: '/super/users*', roles: SUPER },
  { clean: '/institutions*', internal: '/super/institutions*' },
  { clean: '/individual-students*', internal: '/super/direct-students*' },
  { clean: '/enquiries', internal: '/super/enquiries' },
  // not in legacy (2026-12-05): who the app links brought in.
  { clean: '/referrals', internal: '/super/referrals' },
  { clean: '/staff*', internal: '/super/staff*' },
  { clean: '/revenue', internal: '/super/revenue' },
  { clean: '/plans*', internal: '/super/plans*' },
  { clean: '/subscriptions', internal: '/super/subscriptions' },
  { clean: '/invoices', internal: '/super/invoices', roles: ['super_admin', 'accounts'] },
  { clean: '/payments', internal: '/super/billing' },
  // not in legacy (2026-12-05): payment gateway status dashboard.
  { clean: '/payment-status', internal: '/super/payment-status' },
  // not in legacy (2026-12-05): sign-in history and the audit log.
  { clean: '/login-activity', internal: '/super/login-activity' },
  { clean: '/audit-log', internal: '/super/audit-log' },
  { clean: '/ai-usage', internal: '/super/ai' },
  // not in legacy (2026-12-03): the Panel Management Service, one page of cards for every setting.
  { clean: '/pms', internal: '/super/pms', roles: SUPER },
  { clean: '/system/health', internal: '/super/health' },
  { clean: '/system/video-processing', internal: '/super/video-processing' },
  { clean: '/system/integrations', internal: '/super/integrations' },
  { clean: '/system/email', internal: '/super/mail-settings' },

  // Checkout, the paywall and the payment gateway's return pages.
  // not in legacy (2026-12-05): outside /student so it has no dashboard sidebar.
  { clean: '/onboarding', internal: '/onboarding', roles: ['student'] },
  // not in legacy (2026-12-05): a temporary password must be changed before anything else (every role).
  { clean: '/change-password', internal: '/change-password' },
  { clean: '/checkout*', internal: '/checkout*' },
  { clean: '/paywall', internal: '/paywall' },
  { clean: '/billing/success', internal: '/billing/success' },
  { clean: '/billing/cancel', internal: '/billing/cancel' },

  // The website (Web Studio) and its sign-in.
  { clean: '/website/seo', internal: '/seo' },
  { clean: '/website/login', internal: '/web-admin/login' },
  { clean: '/website*', internal: '/cms*' },
];

export const ROUTES: RouteRule[] = RULES.map((r) => (UNPREFIXED.has(r.clean) ? r : { ...r, clean: `${APP_PREFIX}${r.clean}` }));

const segs = (p: string) => p.split('/').filter(Boolean);

/** Params when `path` matches `pattern`, else null. `*` collects the remaining segments. */
function match(pattern: string, path: string): Record<string, string> | null {
  const rest = pattern.endsWith('*');
  const want = segs(rest ? pattern.slice(0, -1) : pattern);
  const got = segs(path);
  if (rest ? got.length < want.length : got.length !== want.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < want.length; i++) {
    if (want[i].startsWith(':')) params[want[i].slice(1)] = got[i];
    else if (want[i] !== got[i]) return null;
  }
  if (rest) params['*'] = got.slice(want.length).join('/');
  return params;
}

function fill(pattern: string, params: Record<string, string>): string {
  const rest = pattern.endsWith('*');
  const base = (rest ? pattern.slice(0, -1) : pattern).replace(/:([a-z]+)/g, (_, k: string) => params[k] ?? '');
  const tail = rest && params['*'] ? `/${params['*']}` : '';
  return (base.replace(/\/$/, '') || '') + tail || '/';
}

/** The page behind a clean URL for this role (null: not a clean URL of the app, or not for this role). */
export function internalPath(path: string, role: string | undefined): string | null {
  for (const r of ROUTES) {
    if (r.roles && !r.roles.includes(role as Role)) continue;
    const p = match(r.clean, path);
    if (p) return fill(r.internal, p);
  }
  return null;
}

/** Whether `path` is a clean URL of the signed-in app for any role (needs sign-in). */
export function isAppPath(path: string): boolean {
  return ROUTES.some((r) => match(r.clean, path));
}

/** The clean URL for an old role-prefixed path (null when it has none). */
export function cleanPath(path: string): string | null {
  for (const r of ROUTES) {
    const p = match(r.internal, path);
    if (p) return fill(r.clean, p);
  }
  return null;
}

/** Public site pages whose address is also an app page name: never redirected to /app. */
const PUBLIC_PAGES = new Set(['/teachers']);

/**
 * The /app URL for a clean URL from before the prefix (/dashboard, /classes/5, /subjects):
 * bookmarks from the first clean-URL release keep working. Null when the path isn't one.
 */
export function prefixedPath(path: string): string | null {
  // The public "Our Instructors" page shares its name with the admin's /app/teachers.
  if (PUBLIC_PAGES.has(path)) return null;
  if (path === APP_PREFIX || path.startsWith(`${APP_PREFIX}/`) || isAppPath(path)) return null;
  const p = `${APP_PREFIX}${path}`;
  return isAppPath(p) ? p : null;
}

/**
 * not in legacy (2026-11-29): addresses renamed after launch ("Quizzes" became "Tests"). The
 * old /app URL for one, or null: bookmarks and links keep working through a redirect.
 */
const RENAMED: [string, string][] = [[`${APP_PREFIX}/quizzes`, `${APP_PREFIX}/tests`]];
export function renamedPath(path: string): string | null {
  for (const [from, to] of RENAMED) if (path === from || path.startsWith(`${from}/`)) return to + path.slice(from.length);
  return null;
}
