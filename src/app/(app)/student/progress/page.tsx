import type { Metadata } from "next";
import { EmptyState, PageHero, Panel, heroPrimary } from "@/components/kit";
import { studentApi } from "@/lib/student-api";
import { studentView } from "../../admin/people/insights";

export const metadata: Metadata = { title: "My progress" };

/** not in legacy (2026-11-29): the student's own learning summary, with the PDF report card. */
export default async function ProgressPage() {
  const ins = await studentApi.insights();
  const view = ins ? studentView(ins, "self") : null;
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Progress"
        title="My progress"
        subtitle="How you're doing: lessons, tests, attendance, coursework and the AI tutor."
        icon="📈"
        actions={<a href="/app/profile/report" className={heroPrimary}>⬇ Report card (PDF)</a>}
        stats={view?.stats}
      />
      {view ? (
        <div className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">{view.main}</div>
          <div className="space-y-6">{view.side}</div>
        </div>
      ) : (
        <Panel><EmptyState icon="📈" title="Nothing to show yet" hint="Open a lesson or take a test to get started." /></Panel>
      )}
    </div>
  );
}
