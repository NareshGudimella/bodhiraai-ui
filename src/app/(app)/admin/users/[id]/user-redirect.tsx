"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import type { AdminUser } from "@/lib/admin-api";
import { personHref } from "@/lib/people";

/** 2026-11-30: loaded in the browser (not in legacy). Moved 2026-11-29: profiles live in their section (/app/teachers/<id>, …). */
export function UserRedirect() {
  const router = useRouter();
  const { id = "" } = useParams<{ id: string }>();
  const { data: u, gate } = usePageData<AdminUser>(
    `/admin/users/${encodeURIComponent(id)}`,
    {},
    "user",
  );
  useEffect(() => {
    if (u) router.replace(personHref(u.role, u.public_id ?? u.id));
  }, [u, router]);
  return gate ?? <PageSkeleton label="Opening profile" />;
}
