"use client";

import { useShell } from "@/components/client-shell";
import { PageSkeleton, usePaywallOn402 } from "@/components/browser-page";
import { PageHero, Trail } from "@/components/kit";
import type { adminApi } from "@/lib/admin-api";
import { useBrowserData } from "@/lib/use-browser-data";
import { ImportWizard } from "./import-wizard";

type Branches = Awaited<ReturnType<typeof adminApi.branches>>;
type Classes = Awaited<ReturnType<typeof adminApi.classes>>;
type Seats = Awaited<ReturnType<typeof adminApi.seats>>;

/** not in legacy (2026-11-29): bulk student import from a CSV, with parents, class, year and branch. 2026-11-30: the page loads in the browser; the CSV check and import stay Server Actions (import-wizard.tsx). */
export function ImportClient() {
  const { user: me } = useShell();
  // Branch choices: the admin's own; a branch manager is pinned to its branch by the API. Each part may fail without failing the page.
  const branches = useBrowserData<Branches>(
    me?.role === "admin" ? "/admin/branches" : null,
  );
  const classes = useBrowserData<Classes>("/admin/classes");
  const seats = useBrowserData<Seats>("/admin/users/seats");
  usePaywallOn402(classes.error);
  // An admin always gets a branches answer (data or error), so no data and no error yet means it has not started.
  if (
    !me ||
    classes.loading ||
    seats.loading ||
    (me.role === "admin" && !branches.data && !branches.error)
  )
    return <PageSkeleton label="Loading import" />;
  const branchList = branches.data?.branches ?? [];
  const classList = classes.data ?? [];
  const left = seats.data
    ? Math.max(0, seats.data.students_max - seats.data.students_used)
    : null;
  return (
    <div className="space-y-6">
      <Trail
        items={[
          { href: "/app/students", label: "Students" },
          { label: "Import" },
        ]}
      />
      <PageHero
        eyebrow="People"
        title="Import students"
        subtitle="Add many students at once from a spreadsheet: their class, academic year, branch and parent. Everything is checked before anything is saved."
        icon="📥"
        stats={[
          {
            label: "Seats left",
            value: left ?? "–",
            hint: seats.data
              ? `of ${seats.data.students_max} student seats`
              : undefined,
          },
          {
            label: "Classes",
            value: classList.length,
            hint: "to place students in",
          },
          ...(me.role === "admin"
            ? [
                {
                  label: "Branches",
                  value: branchList.length,
                  hint: branchList.length
                    ? "name or code in the file"
                    : "whole institution",
                },
              ]
            : []),
          { label: "Per file", value: 500, hint: "students at most" },
        ]}
      />
      <ImportWizard
        manager={me.role === "branch_manager"}
        branches={branchList.map((b) => ({ name: b.name, code: b.code }))}
        classes={classList.map((c) => ({
          label: c.label,
          year: c.academic_year,
        }))}
        onImported={() => {
          void classes.reload();
          void seats.reload();
        }}
      />
    </div>
  );
}
