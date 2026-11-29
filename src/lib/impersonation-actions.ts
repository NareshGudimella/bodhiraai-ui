'use server';

import { redirect } from 'next/navigation';
import { api, ApiError } from './api';
import { idSeg } from './api-path';
import { getCurrentUser, requireRole } from './dal';
import { setFlash } from './flash';
import { homeFor } from './roles';
import { safeNextPath } from './safe-path';
import { clearImpersonator, getImpersonator, getToken, setImpersonator, setSession } from './session';

/**
 * not in legacy (2026-11-29): "Login as". The API issues a 1-hour token for the
 * account (never another super admin; audited); the super admin's own session is
 * kept aside until "Return to my account".
 */
export async function loginAs(userId: number, back: string) {
  const me = await requireRole('super_admin');
  if (await getImpersonator()) {
    await setFlash('Return to your own account before signing in as someone else.');
    redirect(back);
  }
  const own = await getToken();
  let role: string;
  try {
    const data = await api<{ token: string; user: { role: string } }>(`/super/users/${idSeg(String(userId))}/impersonate`, { method: 'POST' });
    await setImpersonator({ token: own!, role: me.role, back: safeNextPath(back) ?? '/dashboard', name: me.name });
    await setSession(data.token, data.user.role);
    role = data.user.role;
  } catch (e) {
    await setFlash(e instanceof ApiError ? e.message : 'Could not sign in as that account.');
    redirect(safeNextPath(back) ?? '/dashboard');
  }
  redirect(homeFor(role));
}

/** Ends a "Login as" session: revokes its token and restores the super admin's own. */
export async function returnToAccount() {
  const imp = await getImpersonator();
  if (!imp) redirect('/login');
  const name = await getCurrentUser().then((u) => u.name).catch(() => null);
  await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
  await setSession(imp.token, imp.role);
  await clearImpersonator();
  if (name) await setFlash(`Signed out of ${name}'s account. You're back as ${imp.name}.`);
  redirect(safeNextPath(imp.back) ?? homeFor(imp.role));
}
