"use client";

import { notFound, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { EmptyState, Panel, heroSecondary } from "@/components/kit";
import type { BrowserApiError } from "@/lib/browser-api";
import { homeFor, type Role } from "@/lib/roles";
import { useShell } from "@/components/client-shell";
import { useBrowserData } from "@/lib/use-browser-data";

/** 2026-11-30: loaded in the browser (not in legacy). Shared states for pages that load their data from the API in the browser. */

/** The server `load()` sent 402 to the paywall; so does this. */
export function usePaywallOn402(error: BrowserApiError | null) {
  const router = useRouter();
  useEffect(() => {
    if (error?.status === 402) router.replace("/app/paywall");
  }, [error, router]);
}

export const PageSkeleton = ({ label = "Loading" }: { label?: string }) => (
  <div
    className="h-96 animate-pulse rounded-2xl bg-card ring-1 ring-line"
    aria-busy="true"
    aria-label={label}
  />
);

/** Error state: 404/403 show the not-found page (as the server `load()` did); anything else offers Try again. */
export function LoadFailed({
  error,
  what,
  icon = "⚠️",
  reload,
}: {
  error: BrowserApiError | null;
  what: string;
  icon?: string;
  reload: () => void;
}) {
  if (error?.status === 404 || error?.status === 403) notFound();
  return (
    <Panel>
      <EmptyState
        icon={icon}
        title={`Couldn't load ${what}`}
        hint={error?.message}
        action={
          <button
            type="button"
            onClick={() => reload()}
            className={heroSecondary}
          >
            Try again
          </button>
        }
      />
    </Panel>
  );
}

/**
 * useBrowserData plus what the server `load()` did: 402 → /app/paywall, 404/403 → not found.
 * `gate` is the skeleton or error to render instead of the page until `data` is there (null after that;
 * a null payload that loaded fine has no gate, so the page shows its own empty state).
 */
export function usePageData<T>(
  path: string | null,
  query: Record<string, string | number | boolean | undefined> = {},
  what = "this page",
  skeleton?: ReactNode,
) {
  const r = useBrowserData<T>(path, query);
  usePaywallOn402(r.error);
  const gate: ReactNode =
    r.data !== null || (!r.loading && !r.error) ? null : r.loading ||
      r.error?.status === 402 ||
      r.error?.code === "password_change_required" ? ( // browserApi is already going to /app/change-password
      (skeleton ?? <PageSkeleton />)
    ) : (
      <LoadFailed error={r.error} what={what} reload={() => void r.reload()} />
    );
  return { ...r, gate };
}

/** A page's requireRole() where it is narrower than its area (ROLE_AREAS): another role goes to its own home. Render nothing unless `ok`. */
export function useRoleGate(roles: Role[]) {
  const router = useRouter();
  const { user } = useShell();
  const ok = !!user && roles.includes(user.role as Role);
  useEffect(() => {
    if (user && !ok) router.replace(homeFor(user.role));
  }, [user, ok, router]);
  return { user, ok };
}

/** lib/canonical.ts in the browser: an old numeric link goes to the slug/public-id URL (`rest` follows it). */
export function useCanonical(
  param: string,
  ref: string | null | undefined,
  base: string,
  rest = "",
) {
  const router = useRouter();
  useEffect(() => {
    if (ref && /^\d+$/.test(param))
      router.replace(`${base}/${encodeURIComponent(ref)}${rest}`);
  }, [param, ref, base, rest, router]);
}
