import type { Metadata } from "next";
import { PageHero, Trail } from "@/components/kit";
import { adminApi } from "@/lib/admin-api";
import { getCurrentUser } from "@/lib/dal";
import { ImportWizard } from "./import-wizard";

export const metadata: Metadata = { title: "Import students" };

/** not in legacy (2026-11-29): bulk student import from a CSV, with parents, class, year and branch. */
export default async function ImportStudentsPage() {
  const me = await getCurrentUser();
  const [branches, classes, seats] = await Promise.all([
    adminApi.branchOptions(me.role).catch(() => []),
    adminApi.classes().catch(() => []),
    adminApi.seats().catch(() => null),
  ]);
  const left = seats ? Math.max(0, seats.students_max - seats.students_used) : null;
  return (
    <div className="space-y-6">
      <Trail items={[{ href: "/app/students", label: "Students" }, { label: "Import" }]} />
      <PageHero
        eyebrow="People"
        title="Import students"
        subtitle="Add many students at once from a spreadsheet: their class, academic year, branch and parent. Everything is checked before anything is saved."
        icon="📥"
        stats={[
          { label: "Seats left", value: left ?? "–", hint: seats ? `of ${seats.students_max} student seats` : undefined },
          { label: "Classes", value: classes.length, hint: "to place students in" },
          ...(me.role === "admin" ? [{ label: "Branches", value: branches.length, hint: branches.length ? "name or code in the file" : "whole institution" }] : []),
          { label: "Per file", value: 500, hint: "students at most" },
        ]}
      />
      <ImportWizard
        manager={me.role === "branch_manager"}
        branches={branches.map((b) => ({ name: b.name, code: b.code }))}
        classes={classes.map((c) => ({ label: c.label, year: c.academic_year }))}
      />
    </div>
  );
}
