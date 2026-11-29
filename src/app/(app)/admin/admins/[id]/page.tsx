import { requireRole } from "@/lib/dal";
import { ADMIN_ONLY } from "@/lib/roles";
import { PersonPage } from "../../people/person-page";

export default async function Page({ params }: PageProps<"/admin/admins/[id]">) {
  await requireRole(...ADMIN_ONLY); // branch managers have no admins section
  return <PersonPage id={(await params).id} section="admins" />;
}
