import type { Metadata } from "next";
import { PageHero, Trail } from "@/components/kit";
import { PlanForm } from "../plan-form";

export const metadata: Metadata = { title: "Add plan" };

/** 2026-11-30: no data to load, so no role check here: proxy.ts and the API enforce MONEY for /super/plans. */
export default function NewPlanPage() {
  return (
    <div className="space-y-6">
      <Trail
        items={[
          { href: "/app/plans", label: "Plans & pricing" },
          { label: "Add plan" },
        ]}
      />
      <PageHero
        eyebrow="Billing"
        title="Add plan"
        subtitle="Set the name, prices, features and, for a school plan, how many teachers, students and branches it gives; the preview shows the card customers will see."
        icon="🏷️"
      />
      <PlanForm />
    </div>
  );
}
