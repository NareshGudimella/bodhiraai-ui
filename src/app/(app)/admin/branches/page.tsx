import type { Metadata } from "next";
import { BranchManager } from "@/components/branches/branch-manager";
import { EmptyState, PageHero, Panel } from "@/components/kit";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { requireRole } from "@/lib/dal";
import { adminApi } from "@/lib/admin-api";
import { ADMIN_ONLY } from "@/lib/roles";

export const metadata: Metadata = { title: "Branches" };

/** not in legacy: the institution's branches, within the cap Bodhira sets (max_branches). */
export default async function AdminBranchesPage() {
  await requireRole(...ADMIN_ONLY);
  const { max_branches: max, branches, unassigned, login_as: loginAs } = await adminApi.branches();
  const sum = (k: "students_count" | "teachers_count" | "classes_count") => branches.reduce((n, b) => n + (b[k] ?? 0), 0);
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
        stats={single ? undefined : [
          { label: "Branches", value: `${branches.length} / ${max}`, hint: branches.length >= max ? "limit reached" : `${max - branches.length} more allowed` },
          { label: "Active", value: active, hint: branches.length - active ? `${branches.length - active} inactive` : "all active" },
          { label: "Students", value: sum("students_count").toLocaleString("en-IN"), hint: `${sum("teachers_count")} teachers in branches` },
          { label: "Classes", value: sum("classes_count"), hint: unassigned?.classes ? `${unassigned.classes} not in a branch` : "all in a branch" },
        ]}
        aside={single ? undefined : <ProgressRing value={branches.length ? Math.round((managed / branches.length) * 100) : null} label="Have a manager" caption={`${managed} of ${branches.length} branches`} size={76} />}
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
        <BranchManager schoolId={null} max={max} branches={branches} unassigned={unassigned} loginAs={loginAs} />
      )}
    </div>
  );
}
