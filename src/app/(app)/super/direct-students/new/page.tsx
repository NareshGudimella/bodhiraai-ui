import type { Metadata } from "next";
import { Panel, Trail } from "@/components/kit";
import { billingApi } from "@/lib/billing-api";
import { requireRole } from "@/lib/dal";
import { STAFF_ALL } from "@/lib/roles";
import { superApi } from "@/lib/super-api";
import { FormHeader } from "../../institutions/list-parts";
import { DirectStudentForm } from "../student-form";

export const metadata: Metadata = { title: "Add student" };

export default async function NewDirectStudentPage() {
  await requireRole(...STAFF_ALL);
  const [{ individual }, { syllabi }] = await Promise.all([billingApi.pricing(), superApi.schoolFormOptions()]);
  return (
    <div className="max-w-2xl space-y-6">
      <Trail items={[{ href: "/app/individual-students", label: "Individual students" }, { label: "Add student" }]} />
      <FormHeader eyebrow="Bodhira Direct" title="Add student" subtitle="An individual student, outside any institution. They start the same trial as self sign-up." />
      <Panel><DirectStudentForm plans={individual} syllabi={syllabi} /></Panel>
    </div>
  );
}
