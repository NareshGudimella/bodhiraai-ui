"use client";

import { useEffect, useState } from "react";
import { browserApi } from "@/lib/browser-api";

/** 2026-11-30: loaded in the browser (not in legacy). Tab counts for an API without `meta.summary`: its own total per status for the same search. */
export function useStatusCounts(
  path: string,
  statuses: string[],
  q: string,
  enabled: boolean,
) {
  const [done, setDone] = useState<{
    key: string;
    counts: Record<string, number>;
  } | null>(null);
  const key = `${path}|${q}|${statuses}`;
  useEffect(() => {
    if (!enabled) return;
    let off = false;
    void Promise.all(
      statuses.map(
        async (s) =>
          [
            s,
            await browserApi<unknown[]>(path, {
              query: { status: s, q, per_page: 1 },
            })
              .then((r) => Number(r.meta?.total ?? 0))
              .catch(() => 0),
          ] as const,
      ),
    ).then((e) => !off && setDone({ key, counts: Object.fromEntries(e) }));
    return () => {
      off = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);
  return done?.key === key ? done.counts : null;
}
