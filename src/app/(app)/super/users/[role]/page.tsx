import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireRole } from "@/lib/dal";
import { SUPER_ONLY } from "@/lib/roles";
import { RoleUsers } from "../role-users";
import { userRolePage } from "../user-roles";

export async function generateMetadata({ params }: PageProps<"/super/users/[role]">): Promise<Metadata> {
  return { title: userRolePage((await params).role)?.title ?? "Users" };
}

/** One role's accounts (not in legacy). Institution admins moved to a tab of Institutions; old links go there. */
export default async function SuperRoleUsersPage({ params, searchParams }: PageProps<"/super/users/[role]">) {
  await requireRole(...SUPER_ONLY);
  const page = userRolePage((await params).role);
  if (!page) notFound();
  const sp = await searchParams;
  if (page.path) {
    const q = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : [])));
    redirect(`${page.path}${q.size ? `?${q}` : ""}`);
  }
  // The sidebar already lists each role's page, so no tab row here.
  return <RoleUsers page={page} searchParams={sp} nav={null} />;
}
