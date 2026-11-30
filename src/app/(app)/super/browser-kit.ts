"use client";

import { useEffect, useRef, useState } from "react";
import type { FormState } from "@/lib/action-result";
import { BrowserApiError, browserApi } from "@/lib/browser-api";

/** 2026-11-30: loaded in the browser (not in legacy). Helpers for the super pages loaded straight from the API. */

/**
 * `meta.total` of one list request per entry in `queries` (page dropped, per_page=1): tab counts and breakdowns.
 * null until loaded, and while `queries` is null (not wanted yet).
 */
export function useTotals(
  path: string,
  queries: Record<string, string>[] | null,
) {
  const [state, setState] = useState<{ key: string; totals: number[] } | null>(
    null,
  );
  const key = queries ? `${path}|${JSON.stringify(queries)}` : null;
  useEffect(() => {
    if (!queries || !key) return;
    let live = true;
    void Promise.all(
      queries.map((q) => {
        const query: Record<string, string> = { ...q, per_page: "1" };
        delete query.page;
        return browserApi<unknown>(path, { query }).then((r) =>
          Number((r.meta as { total?: number } | null)?.total ?? 0),
        );
      }),
    )
      .then((totals) => live && setState({ key, totals }))
      .catch(() => {});
    return () => {
      live = false;
    };
    // `key` stands for path and queries
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return key && state?.key === key ? state.totals : null;
}

/** useTotals for filter tabs: the list's own filters (`base`) with each of `sets` merged in (a blank value drops the filter). */
export function useCounts(
  path: string,
  base: URLSearchParams,
  sets: Record<string, string>[],
) {
  return useTotals(
    path,
    sets.map((set) => {
      const p = new URLSearchParams(base);
      for (const [k, v] of Object.entries(set)) {
        if (v) p.set(k, v);
        else p.delete(k);
      }
      return Object.fromEntries(p);
    }),
  );
}

/** The listed text fields of a form for the API (a missing one is null), as the Server Actions' `pick()` did. */
export const pickForm = (form: FormData, fields: string[]) =>
  Object.fromEntries(
    fields.map((f) => [
      f,
      typeof form.get(f) === "string" ? form.get(f) : null,
    ]),
  );

/** Runs a write from a form and returns the FormState the Server Actions' `failure()` gave: message, Laravel `errors`, refill `values`. */
export async function writeForm(
  run: () => Promise<unknown>,
  form: FormData,
  fallback: string,
  ok: string,
  dropValues: string[] = [],
): Promise<NonNullable<FormState>> {
  try {
    await run();
    return { ok: true, message: ok };
  } catch (e) {
    const values = Object.fromEntries(
      [...form.entries()].filter(
        ([k, v]) =>
          typeof v === "string" &&
          !k.startsWith("$") &&
          !dropValues.includes(k),
      ) as [string, string][],
    );
    return {
      ok: false,
      message: e instanceof BrowserApiError ? e.message : fallback,
      errors: e instanceof BrowserApiError ? e.errors : undefined,
      values,
    };
  }
}

/** Calls `fn` (reload the page's data) each time a Server Action form's state turns out ok. */
export function useOnOk(state: { ok?: boolean } | undefined, fn?: () => void) {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });
  useEffect(() => {
    if (state?.ok) ref.current?.();
  }, [state]);
}

// Copies of the constants in lib/super-api.ts (server-only, so a client file cannot import them). Keep in step.
export const PLAN_KEYS = ["free", "starter", "pro", "enterprise"] as const;
export const ENQUIRY_STATUSES = [
  "new",
  "contacted",
  "enrolled",
  "closed",
] as const;
