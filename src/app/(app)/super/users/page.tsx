import { redirect } from "next/navigation";
import { requireRole } from "@/lib/dal";
import { SUPER_ONLY } from "@/lib/roles";
import { pageForRole, rolePagePath, userRolePage } from "./user-roles";

/**
 * Users moved to one page per role (2026-11-29, not in legacy): /super/users/students, …/teachers, …/parents,
 * …/institution-admins, …/super-admins. Old links (`?role=teacher&school_id=…&q=…`) land on the matching page.
 */
export default async function SuperUsersPage({ searchParams }: PageProps<"/super/users">) {
  await requireRole(...SUPER_ONLY);
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const role = one("role");
  const slug = pageForRole(role);
  if (slug === null) redirect(`/app/staff${role ? `?role=${encodeURIComponent(role)}` : ""}`);
  const keep = new URLSearchParams();
  for (const k of ["q", "school_id"]) if (one(k)) keep.set(k, one(k));
  if (role === "branch_manager") keep.set("type", role);
  redirect(`${rolePagePath(userRolePage(slug)!)}${keep.size ? `?${keep}` : ""}`);
}
