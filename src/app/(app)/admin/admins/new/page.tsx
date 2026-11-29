import type { Metadata } from "next";
import { requireRole } from "@/lib/dal";
import { ADMIN_ONLY } from "@/lib/roles";
import { NewPerson } from "../../people/new-person";

export const metadata: Metadata = { title: "Add to Admins & managers" };

export default async function Page({ searchParams }: PageProps<"/admin/admins/new">) {
  await requireRole(...ADMIN_ONLY); // branch managers have no admins section
  const { role } = await searchParams;
  return <NewPerson section="admins" role={typeof role === "string" ? role : undefined} />;
}
