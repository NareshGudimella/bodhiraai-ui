import { notFound, permanentRedirect } from "next/navigation";
import { adminApi } from "@/lib/admin-api";
import { personHref } from "@/lib/people";

/** Moved 2026-11-29: profiles live in their section (/app/teachers/<id>, …). */
export default async function Page({ params }: PageProps<"/admin/users/[id]">) {
  const u = await adminApi.user((await params).id).catch(() => null);
  if (!u) notFound();
  permanentRedirect(personHref(u.role, u.public_id ?? u.id));
}
