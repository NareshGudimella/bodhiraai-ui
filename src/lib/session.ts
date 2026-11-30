import 'server-only';
import { cookies } from 'next/headers';
import { homeFor } from './roles';

/** httpOnly cookie holding the API access token (a 15-minute JWT since 2026-11-29). */
export const TOKEN_COOKIE = 'bodhira_token';
/**
 * not in legacy (2026-11-29): httpOnly cookie holding the opaque refresh token. Only the
 * web server reads it (proxy.ts trades it for a new access token before this one expires).
 */
export const REFRESH_COOKIE = 'bodhira_refresh';
/** Role hint for optimistic redirects in proxy.ts. Never trusted for authorization. */
export const ROLE_COOKIE = 'bodhira_role';

/** The browser keeps the cookies as long as a web session can last (the API ends it sooner when idle). */
const MAX_AGE = 60 * 60 * 24 * 90;

const base = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: MAX_AGE,
};

export async function getToken(): Promise<string | undefined> {
  return (await cookies()).get(TOKEN_COOKIE)?.value;
}

export async function getRefreshToken(): Promise<string | undefined> {
  return (await cookies()).get(REFRESH_COOKIE)?.value;
}

/**
 * Stores a sign-in: the access token, the refresh token and the role hint. Any parked
 * "Login as" session is dropped (loginAs parks it after this call), so a later sign-in on this
 * browser can't Log out into the super admin's account. security: not in legacy
 */
export async function setSession(token: string, role: string, refresh?: string | null) {
  const store = await cookies();
  store.delete(IMPERSONATOR_COOKIE);
  store.set(TOKEN_COOKIE, token, base);
  store.set(ROLE_COOKIE, role, base);
  if (refresh) store.set(REFRESH_COOKIE, refresh, base);
  else store.delete(REFRESH_COOKIE);
}

export async function clearSession() {
  const store = await cookies();
  store.delete(TOKEN_COOKIE);
  store.delete(ROLE_COOKIE);
  store.delete(REFRESH_COOKIE);
}

/**
 * Not in legacy (it always showed Sign In): the site's account link. Signed in →
 * "My Account" to their dashboard; the role cookie is only a hint (the dashboard
 * checks access), and an unknown role goes to /login, which redirects signed-in users home.
 */
export async function accountLink(): Promise<{ href: string; label: string }> {
  const jar = await cookies();
  if (!jar.get(TOKEN_COOKIE)?.value) return { href: '/login', label: 'Sign In' };
  const home = homeFor(jar.get(ROLE_COOKIE)?.value);
  return { href: home === '/' ? '/login' : home, label: 'My Account' };
}

/**
 * not in legacy (2026-11-29): "Login as". While a super admin is signed in as someone
 * else, their own session waits here (httpOnly, like the token) with the page to go
 * back to. It lives no longer than the impersonation token (1 hour).
 */
export const IMPERSONATOR_COOKIE = 'bodhira_impersonator';
export type Impersonator = { token: string; refresh?: string; role: string; back: string; name: string };

export async function getImpersonator(): Promise<Impersonator | null> {
  const raw = (await cookies()).get(IMPERSONATOR_COOKIE)?.value;
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Impersonator;
    return typeof v.token === 'string' && typeof v.role === 'string' ? v : null;
  } catch {
    return null;
  }
}

export async function setImpersonator(v: Impersonator) {
  (await cookies()).set(IMPERSONATOR_COOKIE, JSON.stringify(v), { ...base, maxAge: 60 * 60 });
}

export async function clearImpersonator() {
  (await cookies()).delete(IMPERSONATOR_COOKIE);
}
