import type { Metadata } from "next";
import { PageHero, Trail } from "@/components/kit";
import { PlanForm } from "../plan-form";
import { requireRole } from "@/lib/dal";
import { MONEY } from "@/lib/roles";

export const metadata: Metadata = { title: "Add plan" };

export default async function NewPlanPage() {
  await requireRole(...MONEY);
  return (
    <div className="space-y-6">
      <Trail items={[{ href: "/app/plans", label: "Plans & pricing" }, { label: "Add plan" }]} />
      <PageHero eyebrow="Billing" title="Add plan" subtitle="Set the name, prices and features; the preview shows the card customers will see." icon="🏷️" />
      <PlanForm />
    </div>
  );
}
