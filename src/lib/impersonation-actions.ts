'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { api, apiEnvelope, ApiError } from './api';
import { idSeg } from './api-path';
import { needsRefresh } from './jwt-peek';
import { getCurrentUser, requireRole } from './dal';
import { setFlash } from './flash';
import { homeFor } from './roles';
import { safeNextPath } from './safe-path';
import { clearImpersonator, getImpersonator, getRefreshToken, getToken, setImpersonator, setSession } from './session';

/**
 * not in legacy (2026-11-29): "Login as". The API issues a 1-hour token for the
 * account (never another super admin; audited); the caller's own session is
 * kept aside until "Return to my account". A super admin may sign in as anyone else;
 * an institution admin as its own branch managers, when a super admin allows it.
 */
export async function loginAs(userId: number, back: string) {
  const me = await requireRole('super_admin', 'admin');
  const path = me.role === 'admin' ? `/admin/branches/managers/${idSeg(String(userId))}/impersonate` : `/super/users/${idSeg(String(userId))}/impersonate`;
  if (await getImpersonator()) {
    await setFlash('Return to your own account before signing in as someone else.');
    redirect(safeNextPath(back) ?? '/app/dashboard'); // security: `back` is a client-supplied action argument
  }
  const [own, ownRefresh] = await Promise.all([getToken(), getRefreshToken()]);
  let role: string;
  try {
    const data = await api<{ token: string; refresh_token?: string; user: { role: string } }>(path, { method: 'POST' });
    // Their own session waits aside; its refresh token keeps it usable after its access token expires.
    // After setSession, which drops any parked session.
    await setSession(data.token, data.user.role, data.refresh_token);
    await setImpersonator({ token: own!, refresh: ownRefresh, role: me.role, back: safeNextPath(back) ?? '/app/dashboard', name: me.name });
    role = data.user.role;
  } catch (e) {
    await setFlash(e instanceof ApiError ? e.message : 'Could not sign in as that account.');
    redirect(safeNextPath(back) ?? '/app/dashboard');
  }
  redirect(homeFor(role));
}

/** Ends a "Login as" session: revokes its token and restores the super admin's own. */
export async function returnToAccount() {
  const imp = await getImpersonator();
  if (!imp) redirect('/login');
  const name = await getCurrentUser().then((u) => u.name).catch(() => null);
  await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
  // Their own access token may have expired while it waited (up to an hour). The redirect
  // below renders in this same request, before proxy.ts could refresh it: refresh it here.
  let { token, refresh: refreshToken } = imp;
  if (refreshToken && needsRefresh(token)) {
    const fresh = await api<{ access_token: string; refresh_token: string }>('/auth/refresh', {
      body: { refresh_token: refreshToken },
      token: null,
    }).catch(() => null);
    if (fresh) ({ access_token: token, refresh_token: refreshToken } = fresh);
  }
  await setSession(token, imp.role, refreshToken);
  await clearImpersonator();
  if (name) await setFlash(`Signed out of ${name}'s account. You're back as ${imp.name}.`);
  redirect(safeNextPath(imp.back) ?? homeFor(imp.role));
}

/** not in legacy (2026-11-29): super admin switch for an institution's admins' "Login as". */
export async function setSchoolLoginAs(schoolId: number, enabled: boolean) {
  await requireRole('super_admin');
  try {
    const r = await apiEnvelope(`/super/schools/${idSeg(schoolId)}/login-as`, { method: 'PATCH', body: { enabled } });
    await setFlash(r.message ?? 'Saved.');
  } catch (e) {
    await setFlash(e instanceof ApiError ? e.message : 'Could not change Login as.');
  }
  refresh();
}
