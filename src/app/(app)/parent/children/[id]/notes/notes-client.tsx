"use client";

import { useParams } from "next/navigation";
import { NotesViewer } from "@/components/notes/notes-viewer";
import type { parentApi } from "@/lib/parent-api";
import { usePageData, useCanonical } from "@/components/browser-page";
import ParentLoading from "@/app/(app)/parent/loading";
import { ChildHeader } from "../child-header";

type Child = Awaited<ReturnType<typeof parentApi.child>>;

/** not in legacy (2026-12-05): the study notes the child's teachers published for the child's class. */
export function ChildNotesClient() {
  const { id } = useParams<{ id: string }>();
  const path = `/parent/children/${encodeURIComponent(id)}`;
  const { data, gate } = usePageData<Child>(path, undefined, "this page", <ParentLoading />);
  useCanonical(id, data?.student.public_id, "/app/children", "/notes");
  if (!data) return gate;
  return (
    <div className="space-y-6">
      <ChildHeader id={id} current="/notes" student={data.student} school={data.student.school?.name} />
      <NotesViewer path={`${path}/notes`} />
    </div>
  );
}
