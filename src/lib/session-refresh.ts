import type { NextRequest, NextResponse } from "next/server";
import { needsRefresh, peekClaims } from "./jwt-peek";
import { proxySecretHeader } from "./proxy-secret";

/**
 * not in legacy (2026-11-29): keeps a web session going. The access token (a JWT) lasts
 * 15 minutes; before it runs out, proxy.ts trades the refresh token for a new pair
 * (POST /auth/refresh) and the request goes on with the new access token. Runs in the
 * proxy, so it reads the request's cookies itself (no next/headers).
 */
const API_URL = process.env.API_URL ?? "http://localhost:4000/api/v1";
const TOKEN = "bodhira_token";
const REFRESH = "bodhira_refresh";
const ROLE = "bodhira_role";
const COOKIE = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 90,
};

export type Refreshed =
  | { kind: "fresh"; access: string; refresh: string; role: string | undefined }
  /** The API ended the session (expired, signed out elsewhere, blocked): sign in again. */
  | { kind: "ended" };

/**
 * Trades a refresh token for a new pair at the API (POST /auth/refresh), as the visitor
 * (their address goes along for the API's rate limits, as lib/api.ts visitorHeaders).
 * `ended`: the API refused it (sign in again); null: the API couldn't be reached.
 */
export async function exchangeRefresh(
  refresh: string,
  from: Headers,
): Promise<Refreshed | null> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
    ...proxySecretHeader(),
  };
  const client = from.get("x-client-ip");
  if (headers["X-Proxy-Secret"] && client) headers["X-Client-IP"] = client;
  else {
    const forwarded = from.get("x-forwarded-for") ?? from.get("x-real-ip");
    if (forwarded) headers["X-Forwarded-For"] = forwarded;
  }
  try {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers,
      body: JSON.stringify({ refresh_token: refresh }),
      signal: AbortSignal.timeout(5_000),
    });
    if (res.status === 401) return { kind: "ended" };
    if (!res.ok) return null; // the API is busy or down: carry on, the page shows its own error
    const { data } = (await res.json()) as {
      data: { access_token: string; refresh_token: string };
    };
    return {
      kind: "fresh",
      access: data.access_token,
      refresh: data.refresh_token,
      role: peekClaims(data.access_token)?.role,
    };
  } catch {
    return null;
  }
}

/** A new pair when the access token is about to expire and there is a refresh token; null to leave the request as it is. */
export async function refreshSession(
  req: NextRequest,
): Promise<Refreshed | null> {
  const refresh = req.cookies.get(REFRESH)?.value;
  if (!refresh || !needsRefresh(req.cookies.get(TOKEN)?.value)) return null;
  return exchangeRefresh(refresh, req.headers);
}

/** The request's Cookie header with the new session in place, so this same request renders signed in. */
export function cookieHeaderWith(
  req: NextRequest,
  s: Extract<Refreshed, { kind: "fresh" }>,
): string {
  const jar = new Map(req.cookies.getAll().map((c) => [c.name, c.value]));
  jar.set(TOKEN, s.access);
  jar.set(REFRESH, s.refresh);
  if (s.role) jar.set(ROLE, s.role);
  return [...jar].map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("; ");
}

/** Stores the new session in the browser, or forgets an ended one. */
export function applySession(
  res: NextResponse,
  s: Refreshed | null,
): NextResponse {
  if (!s) return res;
  if (s.kind === "ended") {
    for (const name of [TOKEN, REFRESH, ROLE]) res.cookies.delete(name);
    return res;
  }
  res.cookies.set(TOKEN, s.access, COOKIE);
  res.cookies.set(REFRESH, s.refresh, COOKIE);
  if (s.role) res.cookies.set(ROLE, s.role, COOKIE);
  return res;
}
