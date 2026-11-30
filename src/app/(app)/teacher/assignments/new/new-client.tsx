"use client";

import { useSearchParams } from "next/navigation";
import {
  LoadFailed,
  usePageData,
  usePaywallOn402,
} from "@/components/browser-page";
import { PageHero, Trail } from "@/components/kit";
import type { ClassDetail, ClassSummary } from "@/lib/teacher-api";
import { useBrowserData } from "@/lib/use-browser-data";
import { AssignmentForm } from "./assignment-form";

/** 2026-11-30: loaded in the browser (not in legacy). `?class=` picks which class's subjects to offer. The form still posts as a Server Action (file upload, then a redirect). */
export function NewAssignmentClient() {
  const requested = useSearchParams().get("class");
  const {
    data: classes,
    gate,
    reload,
  } = usePageData<ClassSummary[]>("/teacher/classes", {}, "classes");
  // The URL carries the class slug; the form posts the numeric id (`class_id`). An old `?class=<id>` still works.
  const match = classes
    ? requested
      ? classes.find((c) => c.slug === requested || String(c.id) === requested)
      : classes[0]
    : undefined;
  const classId = match ? String(match.id) : (requested ?? undefined);
  const { data: detail, error } = useBrowserData<ClassDetail>(
    classes && classId
      ? `/teacher/classes/${encodeURIComponent(match?.slug ?? classId)}`
      : null,
  );
  usePaywallOn402(error);
  if (gate) return gate;
  if (!classes) return null;
  if (error)
    return (
      <LoadFailed error={error} what="the class" reload={() => void reload()} />
    );
  return (
    <div className="space-y-6">
      <Trail
        items={[
          { href: "/app/assignments", label: "Assignments" },
          { label: "New assignment" },
        ]}
      />
      <PageHero
        icon="📝"
        eyebrow="Assignments"
        title="New assignment"
        subtitle="Set work for one of your classes. It is published straight away."
      />
      <AssignmentForm
        classes={classes}
        classId={classId}
        subjects={detail?.class.subjects ?? []}
      />
    </div>
  );
}
