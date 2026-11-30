"use client";

import { useParams } from "next/navigation";
import { EmptyState, Panel } from "@/components/kit";
import type { StudentInsights } from "@/lib/admin-api";
import type { parentApi } from "@/lib/parent-api";
import { studentView } from "../../../../admin/people/insights";
import { usePageData, useCanonical } from "@/components/browser-page";
import ParentLoading from "@/app/(app)/parent/loading";
import { ChildHeader } from "../child-header";

type Child = Awaited<ReturnType<typeof parentApi.child>>;

/** not in legacy (2026-11-29): the child's learning: lessons, tests, activity, attendance and coursework. */
export function ChildProgressClient() {
  const { id } = useParams<{ id: string }>();
  const path = `/parent/children/${encodeURIComponent(id)}`;
  const c1 = usePageData<Child>(
    path,
    undefined,
    "this page",
    <ParentLoading />,
  );
  const c2 = usePageData<StudentInsights | null>(
    `${path}/progress`,
    undefined,
    "this page",
    <ParentLoading />,
  );
  const child = c1.data;
  useCanonical(id, child?.student.public_id, "/app/children", "/progress");
  if (!child) return c1.gate;
  if (c2.gate) return c2.gate;
  const ins = c2.data;
  const view = ins ? studentView(ins, "parent") : null;
  return (
    <div className="space-y-6">
      <ChildHeader
        id={id}
        current="/progress"
        student={child.student}
        school={child.student.school?.name}
        stats={view?.stats}
      />
      {view ? (
        <div className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">{view.main}</div>
          <div className="space-y-6">{view.side}</div>
        </div>
      ) : (
        <Panel>
          <EmptyState
            icon="📈"
            title="Nothing to show yet"
            hint="Progress appears once your child opens a lesson or takes a test."
          />
        </Panel>
      )}
    </div>
  );
}
