import type { Metadata } from "next";
import { Panel, Trail } from "@/components/kit";
import { requireRole } from "@/lib/dal";
import { CONTENT } from "@/lib/roles";
import { FormHeader } from "../../institutions/list-parts";
import { BoardForm } from "../board-form";

export const metadata: Metadata = { title: "Add board" };

export default async function NewBoardPage() {
  await requireRole(...CONTENT);
  return (
    <div className="max-w-2xl space-y-6">
      <Trail items={[{ href: "/app/curriculum", label: "Curriculum" }, { label: "Add board" }]} />
      <FormHeader eyebrow="Curriculum" title="Add board" subtitle="A national, state or international board. Its syllabuses are added from the Curriculum page." />
      <Panel><BoardForm /></Panel>
    </div>
  );
}
