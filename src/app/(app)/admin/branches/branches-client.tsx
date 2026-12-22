"use client";

import { BranchManager } from "@/components/branches/branch-manager";
import { usePageData } from "@/components/browser-page";
import { EmptyState, PageHero, Panel } from "@/components/kit";
import { ProgressRing } from "@/components/charts/ProgressRing";
import type { adminApi } from "@/lib/admin-api";
import type { ClassGrades } from "@/lib/grades";
import { useBrowserData } from "@/lib/use-browser-data";

type Branches = Awaited<ReturnType<typeof adminApi.branches>>;

/** not in legacy: the institution's branches, within the cap Bodhira sets (max_branches). 2026-11-30: loaded in the browser; the branch forms reload it after a change. */
export function BranchesClient() {
  const { data, gate, reload } = usePageData<Branches>(
    "/admin/branches",
    {},
    "branches",
  );
  // not in legacy (2026-12-22): the institution's grades, to choose each branch's from.
  const { data: gradeData } = useBrowserData<ClassGrades>("/admin/class-grades");
  if (gate) return gate;
  if (!data) return null;
  const { max_branches: max, branches, unassigned, login_as: loginAs } = data;
  const sum = (k: "students_count" | "teachers_count" | "classes_count") =>
    branches.reduce((n, b) => n + (b[k] ?? 0), 0);
  const managed = branches.filter((b) => b.managers?.length).length;
  const single = max <= 1 && !branches.length;
  const active = branches.filter((b) => b.status === "active").length;
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Organisation"
        title="Branches"
        subtitle="Campuses or centres of your institution"
        icon="🏬"
        stats={
          single
            ? undefined
            : [
                {
                  label: "Branches",
                  value: `${branches.length} / ${max}`,
                  hint:
                    branches.length >= max
                      ? "limit reached"
                      : `${max - branches.length} more allowed`,
                },
                {
                  label: "Active",
                  value: active,
                  hint:
                    branches.length - active
                      ? `${branches.length - active} inactive`
                      : "all active",
                },
                {
                  label: "Students",
                  value: sum("students_count").toLocaleString("en-IN"),
                  hint: `${sum("teachers_count")} teachers in branches`,
                },
                {
                  label: "Classes",
                  value: sum("classes_count"),
                  hint: unassigned?.classes
                    ? `${unassigned.classes} not in a branch`
                    : "all in a branch",
                },
              ]
        }
        aside={
          single ? undefined : (
            <ProgressRing
              value={
                branches.length
                  ? Math.round((managed / branches.length) * 100)
                  : null
              }
              label="Have a manager"
              caption={`${managed} of ${branches.length} branches`}
              size={76}
            />
          )
        }
      />
      {single ? (
        <Panel>
          <EmptyState
            icon="📍"
            title="Your plan covers a single location"
            hint="To run several branches, each with its own branch manager, teachers and classes, ask the Bodhira team to enable multi-branch for your institution."
          />
        </Panel>
      ) : (
        <BranchManager
          schoolId={null}
          max={max}
          branches={branches}
          unassigned={unassigned}
          loginAs={loginAs}
          canAdd
          gradeOptions={gradeData?.grades.map((g) => g.grade)}
          onChanged={reload}
        />
      )}
    </div>
  );
}
