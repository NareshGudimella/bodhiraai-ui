import type { Metadata } from "next";
import { Panel, Trail } from "@/components/kit";
import { PLAN_KEYS, superApi } from "@/lib/super-api";
import { SchoolForm } from "../school-form";
import { FormHeader } from "../list-parts";
import { requireRole } from "@/lib/dal";
import { STAFF_ALL } from "@/lib/roles";

export const metadata: Metadata = { title: "Add institution" };

export default async function NewSchoolPage() {
  const me = await requireRole(...STAFF_ALL);
  const { syllabi, plan_prices } = await superApi.schoolFormOptions();
  return (
    <div className="space-y-6">
      <Trail items={[{ href: "/app/institutions", label: "Institutions" }, { label: "Add institution" }]} />
      <FormHeader eyebrow="New institution" title="Add institution" subtitle="Details, plan, syllabuses and the admin login, step by step. Nothing is saved until you create it." />
      <Panel>
        <SchoolForm money={me.role !== "sales"} plans={PLAN_KEYS} prices={plan_prices} syllabi={syllabi} cancelHref="/app/institutions" />
      </Panel>
    </div>
  );
}
