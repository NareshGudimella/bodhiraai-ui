"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { browserApi } from "@/lib/browser-api";

// 2026-11-30: loaded in the browser (not in legacy). Helpers for the Web Studio pages that load straight from the API.

/** The page's `reload()`: forms below it call it after a Server Action (writes stay Server Actions so the public site's cache expires: updateTag('site')). */
export const ReloadContext = createContext<() => unknown>(() => {});

/**
 * Wraps a Server Action: the page's data reloads once it finished, also after a redirect to the same URL.
 * `own` is the page's own reload (the page itself sits above its ReloadContext); forms deeper down pass nothing.
 */
export function useAfterAction(own?: () => unknown) {
  const inherited = useContext(ReloadContext);
  const reload = own ?? inherited;
  return <A extends unknown[], R>(fn: (...args: A) => Promise<R>) =>
    async (...args: A) => {
      try {
        return await fn(...args);
      } finally {
        void reload();
      }
    };
}

/** The listed search params only, as the server pages' `toParams()` did. */
export const pickParams = (sp: URLSearchParams, keys: string[]) =>
  new URLSearchParams(
    keys.flatMap((k) => (sp.get(k) ? [[k, sp.get(k)!]] : [])),
  );

/** `meta.total` of the first page per status (filter tabs' counts); a failed request leaves that status undefined. null until loaded. */
export function useStatusCounts(
  path: string,
  statuses: readonly string[],
  extra: Record<string, string> = {},
) {
  const key = `${path}|${statuses}|${JSON.stringify(extra)}`;
  const [state, setState] = useState<{
    key: string;
    counts: Record<string, number | undefined>;
  } | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    let live = true;
    void Promise.all(
      statuses.map((s) =>
        browserApi<unknown>(path, { query: { ...extra, status: s } })
          .then((r) => Number((r.meta as { total?: number } | null)?.total))
          .catch(() => undefined),
      ),
    ).then(
      (totals) =>
        live &&
        setState({
          key,
          counts: Object.fromEntries(statuses.map((s, i) => [s, totals[i]])),
        }),
    );
    return () => {
      live = false;
    };
    // `key` stands for path, statuses and extra
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, round]);
  return {
    counts: state?.key === key ? state.counts : null,
    reload: () => setRound((n) => n + 1),
  };
}
