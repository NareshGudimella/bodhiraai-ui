/**
 * not in legacy (2026-11-29): reading the web session's access token (a JWT) without
 * verifying it, only to decide when to refresh it (lib/session-refresh.ts); the API verifies.
 * No imports, so the node tests load it as is.
 */

/** Refresh this long before the access token expires (clock differences, slow pages). */
const EARLY_S = 60;

export type Claims = { exp?: number; role?: string };

/** The access token's claims, unverified: only to decide whether to refresh (the API verifies). */
export function peekClaims(jwt: string | undefined): Claims | null {
  const part = jwt?.split('.')[1];
  if (!part) return null;
  try {
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))) as Claims;
  } catch {
    return null;
  }
}

/** True when there is no usable access token: missing, not a JWT, or expiring within EARLY_S. */
export function needsRefresh(access: string | undefined, now = Date.now()): boolean {
  const exp = peekClaims(access)?.exp;
  return typeof exp !== 'number' || exp - EARLY_S <= now / 1000;
}

