"use client";

import { PageSkeleton, usePageData } from "@/components/browser-page";
import { Panel, Trail } from "@/components/kit";
import type { superApi } from "@/lib/super-api";
import { FormHeader } from "../../institutions/list-parts";
import { DirectStudentForm } from "../student-form";

/** 2026-11-30: the form's options load in the browser (not in legacy). Creating stays a Server Action (it redirects to the list). */
export function NewDirectStudentClient() {
  const pricing = usePageData<{ individual: { key: string; name: string }[] }>(
    "/pricing",
    {},
    "the form",
  );
  const options = usePageData<
    Awaited<ReturnType<typeof superApi.schoolFormOptions>>
  >("/super/schools/form-options", {}, "the form");
  if (pricing.gate || options.gate) return pricing.gate ?? options.gate;
  if (!pricing.data || !options.data) return <PageSkeleton />;
  return (
    <div className="max-w-2xl space-y-6">
      <Trail
        items={[
          { href: "/app/individual-students", label: "Individual students" },
          { label: "Add student" },
        ]}
      />
      <FormHeader
        eyebrow="Bodhira Direct"
        title="Add student"
        subtitle="An individual student, outside any institution. They start the same trial as self sign-up."
      />
      <Panel>
        <DirectStudentForm
          plans={pricing.data.individual}
          syllabi={options.data.syllabi}
        />
      </Panel>
    </div>
  );
}
