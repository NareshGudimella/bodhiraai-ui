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
  const { max_branches: max, branches } = await adminApi.branches();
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
          { label: "Users", value: branches.reduce((n, b) => n + (b.users_count ?? 0), 0), hint: "assigned to a branch" },
          { label: "Classes", value: branches.reduce((n, b) => n + (b.classes_count ?? 0), 0), hint: "assigned to a branch" },
        ]}
        aside={single ? undefined : <ProgressRing value={max > 0 ? Math.round((branches.length / max) * 100) : null} label="Branch limit used" size={76} />}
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
        <BranchManager schoolId={null} max={max} branches={branches} />
      )}
    </div>
  );
}
