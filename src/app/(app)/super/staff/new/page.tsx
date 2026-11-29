import type { Metadata } from "next";
import { Panel, Trail } from "@/components/kit";
import { requireRole } from "@/lib/dal";
import { SUPER_ONLY } from "@/lib/roles";
import { FormHeader } from "../../institutions/list-parts";
import { StaffForm } from "../staff-form";

export const metadata: Metadata = { title: "Add staff" };

export default async function NewStaffPage() {
  await requireRole(...SUPER_ONLY);
  return (
    <div className="max-w-2xl space-y-6">
      <Trail items={[{ href: "/app/staff", label: "Staff" }, { label: "Add staff" }]} />
      <FormHeader eyebrow="Platform team" title="Add staff" subtitle="A content manager, sales, accounts or SEO account. They sign in with the email and password you set." />
      <Panel><StaffForm staff={null} /></Panel>
    </div>
  );
}
