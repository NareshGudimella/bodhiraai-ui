"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { browserApi } from "@/lib/browser-api";
import type { SchoolModel } from "@/lib/super-api";

/**
 * Institution admins moved into each institution's page, Admins tab (2026-11-29, not in legacy). Old links:
 * `?school_id=<id>` opens that institution's tab; anything else goes to the institutions list.
 * 2026-11-30: the redirect happens in the browser.
 */
export function AdminsRedirect() {
  const router = useRouter();
  const raw = useSearchParams().get("school_id");
  useEffect(() => {
    const id = raw && /^\d+$/.test(raw) ? raw : null;
    if (!id) return router.replace("/app/institutions");
    let live = true;
    browserApi<{ school: SchoolModel }>(`/super/schools/${id}`).then(
      (r) =>
        live &&
        router.replace(
          `/app/institutions/${r.data.school.slug ?? r.data.school.id}?tab=admins`,
        ),
      () => live && router.replace("/app/institutions"),
    );
    return () => {
      live = false;
    };
  }, [raw, router]);
  return null;
}
