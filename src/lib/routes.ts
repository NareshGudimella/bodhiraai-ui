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

const SUPER: Role[] = ['super_admin'];
const STAFF: Role[] = ['super_admin', 'sales', 'accounts'];
const LIBRARY: Role[] = ['super_admin', 'content_manager'];
const ADMINS: Role[] = ['admin', 'branch_manager'];

export const ROUTES: RouteRule[] = [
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
  { clean: '/notifications*', internal: '/teacher/notifications*', roles: ['teacher'] },
  { clean: '/notifications*', internal: '/student/notifications*', roles: ['student'] },
  { clean: '/notifications*', internal: '/parent/notifications*', roles: ['parent'] },
  { clean: '/messages*', internal: '/teacher/chat*', roles: ['teacher'] },
  { clean: '/messages*', internal: '/parent/chat*', roles: ['parent'] },

  // Learning: subjects, chapters, lessons, quizzes.
  { clean: '/subjects', internal: '/admin/subjects', roles: ADMINS },
  { clean: '/subjects*', internal: '/student/subjects*', roles: ['student'] },
  { clean: '/chapters/:id', internal: '/student/chapters/:id', roles: ['student'] },
  { clean: '/chapters/:id', internal: '/subjects/chapters/:id', roles: LIBRARY },
  { clean: '/lessons/:id', internal: '/student/lessons/:id', roles: ['student'] },
  { clean: '/lessons/:id', internal: '/subjects/lessons/:id/edit', roles: LIBRARY },
  { clean: '/quizzes/results/:id', internal: '/student/attempts/:id', roles: ['student'] },
  { clean: '/quizzes*', internal: '/student/quizzes*', roles: ['student'] },
  { clean: '/quizzes*', internal: '/teacher/quizzes*', roles: ['teacher'] },
  { clean: '/curriculum/boards*', internal: '/super/boards*', roles: LIBRARY },
  { clean: '/curriculum*', internal: '/super/curriculum*', roles: LIBRARY },
  { clean: '/curriculum', internal: '/admin/curriculum', roles: ADMINS },
  { clean: '/library', internal: '/admin/content', roles: ADMINS },

  // Classes and teaching.
  { clean: '/classes*', internal: '/admin/classes*', roles: ADMINS },
  { clean: '/classes*', internal: '/teacher/classes*', roles: ['teacher'] },
  { clean: '/assignments*', internal: '/teacher/assignments*', roles: ['teacher'] },
  { clean: '/assignments*', internal: '/student/assignments*', roles: ['student'] },
  { clean: '/live-classes*', internal: '/teacher/live*', roles: ['teacher'] },
  { clean: '/live-classes*', internal: '/student/live*', roles: ['student'] },
  { clean: '/students/:id', internal: '/teacher/students/:id', roles: ['teacher'] },

  // Student, parent and institution admin pages.
  { clean: '/ai-tutor*', internal: '/student/ai*', roles: ['student'] },
  { clean: '/badges', internal: '/student/badges', roles: ['student'] },
  { clean: '/plan', internal: '/student/plan', roles: ['student'] },
  { clean: '/profile*', internal: '/student/profile*', roles: ['student'] },
  { clean: '/children*', internal: '/parent/children*', roles: ['parent'] },
  { clean: '/analytics', internal: '/admin/analytics', roles: ADMINS },
  { clean: '/branches', internal: '/admin/branches', roles: ADMINS },
  { clean: '/billing', internal: '/admin/billing', roles: ADMINS },
  { clean: '/users*', internal: '/admin/users*', roles: ADMINS },

  // The platform (super admin and Bodhira staff).
  { clean: '/users*', internal: '/super/users*', roles: SUPER },
  { clean: '/institutions*', internal: '/super/institutions*' },
  { clean: '/individual-students*', internal: '/super/direct-students*' },
  { clean: '/enquiries', internal: '/super/enquiries' },
  { clean: '/staff*', internal: '/super/staff*' },
  { clean: '/revenue', internal: '/super/revenue' },
  { clean: '/plans*', internal: '/super/plans*' },
  { clean: '/subscriptions', internal: '/super/subscriptions' },
  { clean: '/invoices', internal: '/super/invoices', roles: ['super_admin', 'accounts'] },
  { clean: '/payments', internal: '/super/billing' },
  { clean: '/ai-usage', internal: '/super/ai' },
  { clean: '/system/health', internal: '/super/health' },
  { clean: '/system/integrations', internal: '/super/integrations' },
  { clean: '/system/email', internal: '/super/mail-settings' },

  // The website (Web Studio) and its sign-in.
  { clean: '/website/seo', internal: '/seo' },
  { clean: '/website/login', internal: '/web-admin/login' },
  { clean: '/website*', internal: '/cms*' },
];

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
