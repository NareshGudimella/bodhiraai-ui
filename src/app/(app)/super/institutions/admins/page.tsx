import { redirect } from "next/navigation";
import { requireRole } from "@/lib/dal";
import { STAFF_ALL } from "@/lib/roles";
import { superApi } from "@/lib/super-api";

/**
 * Institution admins moved into each institution's page, Admins tab (2026-11-29, not in legacy). Old links:
 * `?school_id=<id>` opens that institution's tab; anything else goes to the institutions list.
 */
export default async function InstitutionAdminsRedirect({ searchParams }: PageProps<"/super/institutions/admins">) {
  await requireRole(...STAFF_ALL);
  const raw = (await searchParams).school_id;
  const id = typeof raw === "string" && /^\d+$/.test(raw) ? raw : null;
  if (id) {
    const school = await superApi.school(id).then((r) => r.school).catch(() => null);
    if (school) redirect(`/app/institutions/${school.slug ?? school.id}?tab=admins`);
  }
  redirect("/app/institutions");
}
