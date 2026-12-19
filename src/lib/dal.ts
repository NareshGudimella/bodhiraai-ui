import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { api, ApiError } from './api';
import type { Branding } from './brand-theme';
import { homeFor, type Role } from './roles';
import { getToken } from './session';

/** Shape of UserResource from bodhiraai-api. */
export type User = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  /** not in legacy (2026-12-06): contact verification flags. */
  email_verified?: boolean;
  phone_verified?: boolean;
  role: Role;
  role_label: string | null;
  avatar: string | null;
  grade: string | null;
  gender: string | null;
  dob: string | null;
  status: string;
  locale: string | null;
  /** not in legacy (2026-12-05): a student added by their school who hasn't finished /app/onboarding. */
  onboarding_required?: boolean;
  /** not in legacy (2026-12-06): the stepped sign-up step still to do (null = finished); a signed-in user with one goes to /register/student. */
  signup_step?: string | null;
  /** not in legacy (2026-12-05): staff set a temporary password; /app/change-password comes first until it is changed. */
  must_change_password?: boolean;
  /** not in legacy: set for a branch manager (and a teacher or student placed in a branch). */
  branch_id?: number | null;
  branch?: { id: number; public_id: string; name: string; code: string | null } | null;
  school: {
    id: number;
    slug?: string;
    name: string;
    code: string;
    logo: string | null;
    max_branches?: number;
    /** not in legacy (2026-12-19): the plan isn't paid yet: only Billing opens. */
    payment_due?: boolean;
    /** not in legacy (2026-12-05): the school's white-label look, for its students only. */
    branding?: Branding | null;
  } | null;
};

/** Current user from GET /auth/me, memoised per request. Redirects to /login when signed out. */
export const getCurrentUser = cache(async (): Promise<User> => {
  const token = await getToken();
  if (!token) redirect('/login');
  try {
    return await api<User>('/auth/me', { token });
  } catch (e) {
    // The cookie outlived its token (revoked, logged out elsewhere): `expired`
    // tells proxy.ts to show the login page instead of bouncing back here.
    if (e instanceof ApiError && e.status === 401) redirect('/login?expired=1');
    throw e;
  }
});

/** Authorise a dashboard: wrong role → that user's own home (legacy EnsureRole sends 403). */
export async function requireRole(...roles: Role[]): Promise<User> {
  const user = await getCurrentUser();
  if (user.signup_step) redirect('/register/student'); // not in legacy (2026-12-06): finish the stepped sign-up first
  if (!roles.includes(user.role)) redirect(homeFor(user.role));
  return user;
}

/**
 * Student dashboards: role check plus the legacy `subscribed` gate. Unpaid
 * students go to /paywall, as in the legacy web app.
 */
export async function requireStudent(): Promise<User> {
  const user = await requireRole('student');
  const { has_access } = await api<{ has_access: boolean }>('/student/access');
  if (!has_access) redirect('/app/paywall');
  return user;
}
