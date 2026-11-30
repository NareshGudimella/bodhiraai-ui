"use client";

import {
  notFound,
  useParams,
  useRouter,
  useSearchParams,
} from "next/navigation";
import { useEffect } from "react";
import { RoleUsers } from "../role-users";
import { userRolePage } from "../user-roles";

/** 2026-11-30: loaded in the browser (not in legacy). One role's accounts; institution admins moved to a tab of Institutions, old links go there. */
export function RoleUsersClient() {
  const router = useRouter();
  const { role = "" } = useParams<{ role: string }>();
  const sp = useSearchParams();
  const page = userRolePage(role);
  useEffect(() => {
    if (page?.path) router.replace(`${page.path}${sp.size ? `?${sp}` : ""}`);
  }, [page, sp, router]);
  if (!page) notFound();
  if (page.path) return null;
  // The sidebar already lists each role's page, so no tab row here.
  return (
    <>
      <title>{`${page.title} · Bodhira`}</title>
      <RoleUsers page={page} nav={null} />
    </>
  );
}
