import type { Metadata } from "next";
import { Panel, Trail } from "@/components/kit";
import { FormHeader } from "../../institutions/list-parts";
import { StaffForm } from "../staff-form";

export const metadata: Metadata = { title: "Add staff" };

/** 2026-11-30: no data to load; the role check is the proxy's (ROLE_AREAS gives /super/staff to super admins only) and the API's. */
export default function NewStaffPage() {
  return (
    <div className="max-w-2xl space-y-6">
      <Trail
        items={[{ href: "/app/staff", label: "Staff" }, { label: "Add staff" }]}
      />
      <FormHeader
        eyebrow="Platform team"
        title="Add staff"
        subtitle="A content manager, sales, accounts or SEO account. They sign in with the email and password you set."
      />
      <Panel>
        <StaffForm staff={null} />
      </Panel>
    </div>
  );
}
