/**
 * not in legacy (2026-12-05): the app install link /get-app[/<school>][?ref=<code>]. Plain functions (no
 * server-only imports): proxy.ts redirects phones with them, the download page and the login page use them.
 * The patterns match the API's referral code and the mobile app's school slug.
 */
export const REF_RE = /^[A-Za-z0-9_-]{3,32}$/;
export const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;
export const REF_COOKIE = 'bodhira_ref';
/** A path /get-app or /get-app/<slug>: the slug (null without one), or undefined for any other path. */
export const getAppSlug = (path: string) => {
  const m = /^\/get-app(?:\/([^/]+))?\/?$/.exec(path);
  return m ? (m[1] && SLUG_RE.test(m[1]) ? m[1] : null) : undefined;
};

export const validRef = (v: string | null | undefined) => (v && REF_RE.test(v) ? v : null);

/** The store a phone belongs to. iPadOS in desktop mode sends a Macintosh UA, so it reads as the web. */
export const storeFor = (ua: string | null | undefined): 'android' | 'ios' | null =>
  /Android/i.test(ua ?? '') ? 'android' : /iPhone|iPad|iPod/i.test(ua ?? '') ? 'ios' : null;

/** Play's Install Referrer carries the school and code through the install (read by the app on first launch). */
export function playUrl(url: string, school: string | null, ref: string | null) {
  const referrer = [['utm_source', 'bodhira'], ['utm_medium', 'get_app'], ['school', school], ['ref', ref]]
    .filter((p): p is [string, string] => !!p[1])
    .map(([k, v]) => `${k}=${v}`)
    .join('&');
  return `${url}${url.includes('?') ? '&' : '?'}referrer=${encodeURIComponent(referrer)}`;
}

/** An institute's sign-in link (…/login/<slug>) → its app link (…/get-app/<slug>); none → the plain /get-app. */
export const appLinkFor = (loginUrl: string | null | undefined) => (loginUrl ? loginUrl.replace(/\/login\/([^/]+)$/, '/get-app/$1') : '/get-app');

/** bodhira://login/<slug>: opens the app on that school's sign-in. */
export const appLoginUrl = (slug: string) => `bodhira://login/${slug}`;
