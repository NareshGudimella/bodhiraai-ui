"use client";

import { PageSkeleton, usePageData } from "@/components/browser-page";
import { useShell } from "@/components/client-shell";
import { Panel, Trail } from "@/components/kit";
import type { superApi } from "@/lib/super-api";
import { PLAN_KEYS } from "../../browser-kit";
import { FormHeader } from "../list-parts";
import { SchoolForm } from "../school-form";

/** 2026-11-30: the form's options load in the browser (not in legacy). Creating stays a Server Action (it redirects to the new institution). */
export function NewSchoolClient() {
  const { user: me } = useShell();
  const { data, gate } = usePageData<
    Awaited<ReturnType<typeof superApi.schoolFormOptions>>
  >("/super/schools/form-options", {}, "the form");
  if (gate || !data) return gate;
  if (!me) return <PageSkeleton />;
  return (
    <div className="space-y-6">
      <Trail
        items={[
          { href: "/app/institutions", label: "Institutions" },
          { label: "Add institution" },
        ]}
      />
      <FormHeader
        eyebrow="New institution"
        title="Add institution"
        subtitle="Details, plan, syllabuses and the admin login, step by step. Nothing is saved until you create it."
      />
      <Panel>
        <SchoolForm
          money={me.role !== "sales"}
          plans={PLAN_KEYS}
          prices={data.plan_prices}
          limits={data.plan_limits}
          syllabi={data.syllabi}
          cancelHref="/app/institutions"
        />
      </Panel>
    </div>
  );
}
