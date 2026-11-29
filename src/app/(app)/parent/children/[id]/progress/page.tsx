import { EmptyState, Panel } from "@/components/kit";
import { canonical } from "@/lib/canonical";
import { parentApi } from "@/lib/parent-api";
import { studentView } from "../../../../admin/people/insights";
import { ChildHeader } from "../child-header";

/** not in legacy (2026-11-29): the child's learning: lessons, tests, activity, attendance and coursework. */
export default async function ChildProgressPage({ params }: PageProps<"/parent/children/[id]/progress">) {
  const { id } = await params;
  const [child, ins] = await Promise.all([parentApi.child(id), parentApi.progress(id)]);
  canonical(id, child.student.public_id, "/app/children", "/progress");
  const view = ins ? studentView(ins, "parent") : null;
  return (
    <div className="space-y-6">
      <ChildHeader id={id} current="/progress" student={child.student} school={child.student.school?.name} stats={view?.stats} />
      {view ? (
        <div className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">{view.main}</div>
          <div className="space-y-6">{view.side}</div>
        </div>
      ) : <Panel><EmptyState icon="📈" title="Nothing to show yet" hint="Progress appears once your child opens a lesson or takes a test." /></Panel>}
    </div>
  );
}
