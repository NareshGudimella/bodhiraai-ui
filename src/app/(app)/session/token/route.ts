import { NextResponse, type NextRequest } from 'next/server';
import { needsRefresh, peekClaims } from '@/lib/jwt-peek';
import { applySession, exchangeRefresh } from '@/lib/session-refresh';

const NO_STORE = { 'Cache-Control': 'private, no-store' };

/**
 * not in legacy (2026-11-29): the browser's access token. Signed-in pages load their data
 * straight from the API (lib/browser-api.ts) with a 15-minute access token kept in memory;
 * this hands it over. The refresh token never leaves its httpOnly cookie: when the access
 * token is about to expire, or the page asks (`?renew=1`, after the API answered 401), this
 * trades the refresh token for a new pair and rotates the cookies.
 *
 * Same-site only: another site's page can't call it with the visitor's cookies (and has no
 * CORS to read the answer anyway).
 */
export async function GET(req: NextRequest) {
  const site = req.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin' && site !== 'none') {
    return NextResponse.json({ message: 'Forbidden.' }, { status: 403, headers: NO_STORE });
  }
  const access = req.cookies.get('bodhira_token')?.value;
  const refresh = req.cookies.get('bodhira_refresh')?.value;
  const renew = req.nextUrl.searchParams.has('renew');

  // For the browser shell (2026-11-29): the visitor's language cookie and the login-as state
  // (only the admin's name: their tokens stay in the httpOnly cookie).
  const extra = sessionExtras(req);
  if (access && !renew && !needsRefresh(access)) return token(access, extra);
  if (!refresh) return ended(null);

  const next = await exchangeRefresh(refresh, req.headers);
  if (!next) return NextResponse.json({ message: 'The server is busy. Try again.' }, { status: 503, headers: NO_STORE });
  if (next.kind === 'ended') return ended(next);
  return applySession(token(next.access, extra), next);
}

function sessionExtras(req: NextRequest) {
  const locale = req.cookies.get('bodhira_locale')?.value ?? null;
  let viewingAs: { admin: string } | null = null;
  try {
    const imp = JSON.parse(req.cookies.get('bodhira_impersonator')?.value ?? 'null') as { name?: string } | null;
    if (imp?.name) viewingAs = { admin: imp.name };
  } catch {
    viewingAs = null;
  }
  return { locale, viewing_as: viewingAs };
}

function token(access: string, extra: ReturnType<typeof sessionExtras>) {
  const claims = peekClaims(access);
  return NextResponse.json({ access_token: access, expires_at: claims?.exp ?? null, role: claims?.role ?? null, ...extra }, { headers: NO_STORE });
}

/** The session is over: forget it (the page sends the visitor to sign in). */
function ended(s: Parameters<typeof applySession>[1]) {
  const res = NextResponse.json({ message: 'Your session has ended. Please sign in again.', code: 'session_expired' }, { status: 401, headers: NO_STORE });
  return s ? applySession(res, s) : res;
}
