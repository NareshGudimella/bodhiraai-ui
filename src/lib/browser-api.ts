"use client";

/**
 * not in legacy (2026-11-29): signed-in pages call the API straight from the browser, so the web
 * server doesn't do that work. The access token (15 minutes) lives in this module's memory only;
 * it comes from this site's /session/token, which keeps the refresh token in an httpOnly cookie.
 *
 * Where the browser reaches the API (DEPLOY.md, "Browser API"):
 *  - production: this site's own /api/v1, which the Cloudflare Worker forwards to the API at the
 *    edge with X-Proxy-Secret and the visitor's IP (worker/index.ts): no Next server, no CORS;
 *  - development (no Worker): the local API;
 *  - NEXT_PUBLIC_API_URL (build time; production: https://api.bodhiraai.com/api/v1) is used
 *    on the signed-in pages under /app only (not in legacy, 2026-12-06): the API lets that
 *    browser origin in without the proxy secret (CORS_ORIGINS). The public site keeps /api/v1.
 */
const DEFAULT_API_URL =
  process.env.NODE_ENV === "development"
    ? "http://localhost:4000/api/v1"
    : "/api/v1";

export function browserApiUrl(
  pathname: string = window.location.pathname,
): string {
  const direct = process.env.NEXT_PUBLIC_API_URL;
  return direct && /^\/app(\/|$)/.test(pathname) ? direct : DEFAULT_API_URL;
}
const EARLY_MS = 60_000;

export class BrowserApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly errors?: Record<string, string[]>,
  ) {
    super(message);
  }
}

export type Envelope<T> = {
  data: T;
  meta: Record<string, unknown> | null;
  message: string | null;
};

/** What /session/token says about this browser's session besides the token (2026-11-29). */
export type SessionInfo = {
  role: string | null;
  locale: string | null;
  viewing_as: { admin: string } | null;
};

let current: { token: string; expiresAt: number; info: SessionInfo } | null =
  null;
let pending: Promise<string> | null = null;

/** Sends the visitor to sign in again, back to this page afterwards. */
function signInAgain(): never {
  const next = `${window.location.pathname}${window.location.search}`;
  // A full page load on purpose: it also drops this page's in-memory state and token.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign(`/login?next=${encodeURIComponent(next)}`);
  throw new BrowserApiError(
    "Your session has ended. Please sign in again.",
    401,
    "session_expired",
  );
}

/** A usable access token: the one in memory, or a new one from /session/token (one request at a time). */
export function accessToken(renew = false): Promise<string> {
  if (!renew && current && current.expiresAt - EARLY_MS > Date.now())
    return Promise.resolve(current.token);
  pending ??= (async () => {
    try {
      const res = await fetch(`/session/token${renew ? "?renew=1" : ""}`, {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (res.status === 401) signInAgain();
      if (!res.ok)
        throw new BrowserApiError("The server is busy. Try again.", res.status);
      const body = (await res.json()) as {
        access_token: string;
        expires_at: number | null;
      } & SessionInfo;
      current = {
        token: body.access_token,
        expiresAt: (body.expires_at ?? Date.now() / 1000 + 60) * 1000,
        info: {
          role: body.role ?? null,
          locale: body.locale ?? null,
          viewing_as: body.viewing_as ?? null,
        },
      };
      return current.token;
    } finally {
      pending = null;
    }
  })();
  return pending;
}

/** Forget the token in memory: the shell calls it on mount, since signing in, login-as and returning change the session behind it. */
export function resetSession() {
  current = null;
}

/** The session's language and login-as state (loads the token first if needed). */
export async function sessionInfo(): Promise<SessionInfo> {
  await accessToken();
  return current!.info;
}

type Query = Record<string, string | number | boolean | null | undefined>;

/** Calls the API as the signed-in user and returns the `{ data, meta, message }` envelope. */
export async function browserApi<T>(
  path: string,
  init: {
    method?: string;
    body?: unknown;
    query?: Query;
    signal?: AbortSignal;
  } = {},
  retried = false,
): Promise<Envelope<T>> {
  const url = new URL(`${browserApiUrl()}${path}`, window.location.origin);
  for (const [k, v] of Object.entries(init.query ?? {}))
    if (v !== undefined && v !== null && v !== "")
      url.searchParams.set(k, String(v));
  const token = await accessToken(retried);
  const res = await fetch(url, {
    method: init.method ?? (init.body === undefined ? "GET" : "POST"),
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
      ...(init.body !== undefined && { "Content-Type": "application/json" }),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: init.signal,
  });
  // The token was refused (ended elsewhere, or a new APP_SECRET): renew once, then sign in again.
  if (res.status === 401 && !retried) return browserApi<T>(path, init, true);
  if (res.status === 401) signInAgain();
  const body = (await res.json().catch(() => null)) as {
    success?: boolean;
    data?: T;
    meta?: Record<string, unknown>;
    message?: string;
    code?: string;
    errors?: Record<string, string[]>;
  } | null;
  // not in legacy (2026-12-06): a temporary password set by staff must be changed first; the API refuses everything else until then.
  if (
    res.status === 403 &&
    body?.code === "password_change_required" &&
    window.location.pathname !== "/app/change-password"
  )
    // A full page load, as signInAgain() does: nothing from this page should keep running.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/app/change-password");
  if (!res.ok || body?.success === false) {
    throw new BrowserApiError(
      body?.message ?? "Something went wrong. Try again.",
      res.status,
      body?.code,
      body?.errors,
    );
  }
  return {
    data: body?.data as T,
    meta: body?.meta ?? null,
    message: body?.message ?? null,
  };
}
