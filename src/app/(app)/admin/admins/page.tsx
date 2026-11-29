import type { Metadata } from "next";
import { requireRole } from "@/lib/dal";
import { ADMIN_ONLY } from "@/lib/roles";
import { PeopleList } from "../people/people-list";

export const metadata: Metadata = { title: "Admins & managers" };

export default async function Page({ searchParams }: PageProps<"/admin/admins">) {
  await requireRole(...ADMIN_ONLY); // branch managers have no admins section
  return <PeopleList section="admins" searchParams={await searchParams} />;
}
