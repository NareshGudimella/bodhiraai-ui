"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { pageForRole, rolePagePath, userRolePage } from "./user-roles";

/** 2026-11-30: redirects in the browser (not in legacy); the page no longer reads the request. */
export function UsersRedirect() {
  const router = useRouter();
  const sp = useSearchParams();
  useEffect(() => {
    const one = (k: string) => sp.get(k) ?? "";
    const role = one("role");
    const slug = pageForRole(role);
    if (slug === null)
      return router.replace(
        `/app/staff${role ? `?role=${encodeURIComponent(role)}` : ""}`,
      );
    const keep = new URLSearchParams();
    for (const k of ["q", "school_id"]) if (one(k)) keep.set(k, one(k));
    if (role === "branch_manager") keep.set("type", role);
    router.replace(
      `${rolePagePath(userRolePage(slug)!)}${keep.size ? `?${keep}` : ""}`,
    );
  }, [sp, router]);
  return null;
}
