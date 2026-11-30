"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BrowserApiError, browserApi, type Envelope } from "./browser-api";

/** Recently loaded answers by key: going back to a page shows them at once while they reload. */
const cache = new Map<string, Envelope<unknown>>();

/**
 * not in legacy (2026-11-29): loads `path` (with `query`) from the API in the browser.
 * Shows the cached answer at once, then the fresh one; `reload()` loads again; `update()`
 * changes the shown data (after a save). A newer request always wins over an older one.
 */
export function useBrowserData<T>(
  path: string | null,
  query: Record<string, string | number | boolean | undefined> = {},
) {
  const key = path
    ? `${path}?${new URLSearchParams(
        Object.entries(query)
          .filter(([, v]) => v !== undefined && v !== "")
          .map(([k, v]) => [k, String(v)]),
      )}`
    : null;
  const [state, setState] = useState<{
    key: string | null;
    value: Envelope<T> | null;
    error: BrowserApiError | null;
    loading: boolean;
  }>(() => ({
    key,
    value: key ? ((cache.get(key) as Envelope<T> | undefined) ?? null) : null,
    error: null,
    loading: !!key,
  }));
  const latest = useRef(0);
  const queryRef = useRef(query);
  queryRef.current = query;

  const load = useCallback(async () => {
    if (!key || !path) return;
    const id = ++latest.current;
    setState((s) => ({
      key,
      value:
        s.key === key
          ? s.value
          : ((cache.get(key) as Envelope<T> | undefined) ?? null),
      error: null,
      loading: true,
    }));
    try {
      const value = await browserApi<T>(path, { query: queryRef.current });
      cache.set(key, value);
      if (id === latest.current)
        setState({ key, value, error: null, loading: false });
    } catch (e) {
      if (id === latest.current)
        setState((s) => ({
          ...s,
          error:
            e instanceof BrowserApiError
              ? e
              : new BrowserApiError("Something went wrong. Try again.", 0),
          loading: false,
        }));
    }
  }, [key, path]);

  useEffect(() => {
    void load();
  }, [load]);

  const update = useCallback(
    (fn: (value: Envelope<T>) => Envelope<T>) =>
      setState((s) => {
        if (!s.value) return s;
        const value = fn(s.value);
        if (s.key) cache.set(s.key, value);
        return { ...s, value };
      }),
    [],
  );

  const shown = state.key === key ? state.value : null;
  return {
    data: shown?.data ?? null,
    meta: shown?.meta ?? null,
    error: state.error,
    loading: state.loading && !shown,
    refreshing: state.loading && !!shown,
    reload: load,
    update,
  };
}
