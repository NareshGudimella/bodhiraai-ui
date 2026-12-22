import { NextRequest, NextResponse } from 'next/server';
import { areaRoles, GUEST_ONLY, homeFor, PROTECTED_PREFIXES, ROLE_HOME, type Role } from '@/lib/roles';
import { cleanPath, internalPath, isAppPath, prefixedPath, renamedPath } from '@/lib/routes';
import { proxySecretHeader } from './lib/proxy-secret';
import { applySession, cookieHeaderWith, refreshSession } from './lib/session-refresh';
import { fetchSelf } from './lib/self-fetch';
import { siteUrl } from './lib/site-url';
import { getAppSlug, playUrl, REF_COOKIE, storeFor, validRef } from './lib/get-app';

const API_URL = process.env.API_URL ?? 'http://localhost:4000/api/v1';
const BLOG_POST = /^\/blog\/([^/]+)$/;

/**
 * Optimistic cookie-only checks. Real authorisation happens in each dashboard
 * layout via requireRole(). The one API call: whether a blog post exists.
 */
export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;

  // A missing post must answer 404 like legacy. Under cacheComponents the
  // site's pages resume from a prerendered shell that is already sent as 200,
  // so a page's notFound() can't set the status, and a rewrite can't either.
  // Check first and answer with the site's 404 page (rendered by /site-404).
  // Any other API answer leaves it to the page.
  const post = BLOG_POST.exec(path);
  if (post && (await postMissing(post[1]))) {
    // This server's own /site-404 (not the public URL, which may be behind a proxy).
    const page = await fetchSelf('/site-404', req.nextUrl.href, { headers: { Accept: 'text/html' } });
    return new Response(page.body, {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-cache, no-store, max-age=0, must-revalidate' },
    });
  }

  // not in legacy (2026-11-29): a new access token before this one expires (lib/session-refresh.ts).
  const session = await refreshSession(req);
  let token = req.cookies.get('bodhira_token')?.value;
  let role = req.cookies.get('bodhira_role')?.value;
  let forward: Headers | undefined;
  if (session?.kind === 'ended') token = undefined;
  else if (session) {
    token = session.access;
    role = session.role ?? role;
    forward = new Headers(req.headers);
    forward.set('cookie', cookieHeaderWith(req, session));
  }
  // not in legacy (2026-12-05): a referral link (?ref=<code>) on any page is remembered for 30 days; a newer link wins.
  // The student sign-up sends it with the account (lib/billing-actions.ts).
  const ref = validRef(req.nextUrl.searchParams.get('ref'));
  const done = (res: NextResponse) => {
    if (ref) res.cookies.set(REF_COOKIE, ref, { maxAge: 30 * 86_400, path: '/', sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
    return applySession(res, session);
  };

  // not in legacy (2026-12-05): /get-app[/<school>] sends a phone to its store (the download page shows for everyone else, or
  // while that store's listing isn't set in Web Studio).
  const appSlug = getAppSlug(path);
  const store = appSlug === undefined ? null : storeFor(req.headers.get('user-agent'));
  if (store) {
    const url = (await appLinks())?.[`${store}_url`];
    if (url) return done(NextResponse.redirect(store === 'android' ? playUrl(url, appSlug ?? null, ref) : url, 302));
  }

  const toLogin = () => {
    const url = siteUrl('/login', req.nextUrl.href);
    url.searchParams.set('next', path);
    return done(NextResponse.redirect(url, 302));
  };
  const go = (to: string) => done(NextResponse.redirect(siteUrl(`${to}${req.nextUrl.search}`, req.nextUrl.href), 302));

  // Legacy's shared URLs (/account/settings, /chat/…, /notifications/…/read) to the clean ones.
  const legacy = legacyCleanUrl(path);
  if (legacy) return go(legacy);
  // not in legacy (2026-11-29): renamed addresses (/app/tests → /app/tests).
  const renamed = renamedPath(path);
  if (renamed) return go(renamed);

  // not in legacy (2026-11-29): the old role-prefixed URLs (/super/plans, /teacher/classes/5, …)
  // move to clean ones (/plans, /classes/5), so bookmarks and emailed links keep working.
  const clean = cleanPath(path);
  if (clean && clean !== path) return go(clean);
  // Clean URLs from before the /app prefix (/dashboard, /classes/5).
  const prefixed = prefixedPath(path);
  if (prefixed) return go(prefixed);

  const under = (p: string) => path === p || path.startsWith(`${p}/`);
  const guestPage = GUEST_ONLY.some((p) => under(p));
  // Signed-in users hitting /login or sign-up land on their dashboard (legacy `guest` middleware).
  // Not /register/student: a signed-in student may be mid sign-up (not in legacy, 2026-12-06); the page sends finished accounts home.
  if (guestPage && token && role && !req.nextUrl.searchParams.has('expired') && !under('/register/student')) {
    return done(NextResponse.redirect(siteUrl(homeFor(role), req.nextUrl.href), 302));
  }

  // A clean URL shows the signed-in role's own page (lib/routes.ts); guest pages (/website/login) are open.
  let page = path;
  if (guestPage) page = internalPath(path, undefined) ?? path;
  else if (isAppPath(path)) {
    if (!token || !role) return toLogin();
    const own = internalPath(path, role) ?? (areaRoles(path)?.includes(role as Role) ? path : null);
    if (!own) return go(homeFor(role));
    page = own;
  }

  const isProtected = PROTECTED_PREFIXES.some((p) => page === p || page.startsWith(`${p}/`));
  if (isProtected && !token) return toLogin();

  // Another role's page: go home now instead of rendering into requireRole()'s redirect.
  const owners = areaRoles(page);
  if (owners && !owners.includes(role as Role) && token && role && role in ROLE_HOME) return go(homeFor(role));

  const request = forward ? { request: { headers: forward } } : undefined;
  // not in legacy (2026-12-22): Web Studio's "Use the new homepage design" shows the redesign (app/(preview)/home-preview) at /.
  if (path === '/' && (await homeDesign()) === 'new') {
    return done(NextResponse.rewrite(new URL(`/home-preview${req.nextUrl.search}`, req.url), request));
  }
  if (page !== path) return done(NextResponse.rewrite(new URL(`${page}${req.nextUrl.search}`, req.url), request));
  return done(NextResponse.next(request));
}

/** Legacy's shared URLs (one page per role now): their clean equivalents. */
function legacyCleanUrl(path: string): string | null {
  if (path === '/account/settings') return '/settings';
  if (/^\/notifications\/[^/]+\/read$/.test(path)) return '/notifications';
  const chat = /^\/chat(\/\d+)?$/.exec(path);
  return chat ? `/messages${chat[1] ?? ''}` : null;
}

async function postMissing(slug: string) {
  try {
    const res = await fetch(`${API_URL}/site/blog/${encodeURIComponent(slug)}/exists`, {
      headers: { Accept: 'application/json', ...proxySecretHeader() },
      signal: AbortSignal.timeout(3_000),
    });
    return res.status === 404;
  } catch {
    return false;
  }
}

/** The store listings from Web Studio (null when the API doesn't answer: the page then shows). */
async function appLinks(): Promise<{ android_url: string | null; ios_url: string | null } | null> {
  try {
    const res = await fetch(`${API_URL}/site/app-links`, {
      headers: { Accept: 'application/json', ...proxySecretHeader() },
      signal: AbortSignal.timeout(3_000),
    });
    return res.ok ? ((await res.json()) as { data: { android_url: string | null; ios_url: string | null } }).data : null;
  } catch {
    return null;
  }
}

/** Which homepage design Web Studio has on ('classic' when the API doesn't answer, so / always renders). */
async function homeDesign(): Promise<'new' | 'classic'> {
  try {
    const res = await fetch(`${API_URL}/site/home-design`, {
      headers: { Accept: 'application/json', ...proxySecretHeader() },
      signal: AbortSignal.timeout(2_000),
    });
    return res.ok && ((await res.json()) as { data?: { design?: string } }).data?.design === 'new' ? 'new' : 'classic';
  } catch {
    return 'classic';
  }
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)'],
};
