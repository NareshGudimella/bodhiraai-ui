"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { PageHero, Trail } from "@/components/kit";
import { usePageData } from "@/components/browser-page";
import type { Plan, superApi } from "@/lib/super-api";
import { PlanDetails } from "../plan-form";
import { saving, usageOf } from "../plan-usage";
import { inr } from "../../format";

// 2026-11-30: loaded in the browser (not in legacy)
type Revenue = Awaited<ReturnType<typeof superApi.revenue>>;

export function EditPlanClient() {
  const { id = "" } = useParams<{ id: string }>();
  const router = useRouter();
  const a = usePageData<Plan>(
    `/super/plans/${encodeURIComponent(id)}`,
    {},
    "this plan",
  );
  const b = usePageData<Revenue>("/super/revenue", {}, "this plan");
  const p = a.data;
  const rev = b.data;
  const slug = p?.slug;
  // Old numeric links go to the slug URL (lib/canonical.ts did this on the server).
  useEffect(() => {
    if (slug && /^\d+$/.test(id))
      router.replace(`/app/plans/${encodeURIComponent(slug)}`);
  }, [slug, id, router]);
  if (!p || !rev) return a.gate ?? b.gate;
  const u = usageOf(p, rev);
  const school = p.audience === "school";
  const off = saving(p);
  return (
    <div className="space-y-6">
      <title>{`${p.name} · Bodhira`}</title>
      <Trail
        items={[
          { href: "/app/plans", label: "Plans & pricing" },
          { label: p.name },
        ]}
      />
      <PageHero
        eyebrow={school ? "Institution plan" : "Individual plan"}
        title={p.name}
        subtitle={p.tagline ?? undefined}
        icon="🏷️"
        chips={[
          {
            label: p.is_active ? "Live" : "Hidden",
            tone: p.is_active ? "success" : "neutral",
          },
          ...(p.is_featured
            ? [{ label: "★ Featured", tone: "brand" as const }]
            : []),
          {
            label: <span className="font-mono">{p.key}</span>,
            tone: "outline" as const,
          },
        ]}
        stats={[
          {
            label: "Monthly",
            value: p.monthly_price ? inr(p.monthly_price) : "Free",
            hint: p.trial_days ? `${p.trial_days}-day free trial` : "no trial",
          },
          {
            label: "Yearly",
            value: p.yearly_price ? inr(p.yearly_price) : "—",
            hint: off ? (
              <span className="font-medium text-success">
                saves {off}% vs monthly
              </span>
            ) : (
              "no yearly saving"
            ),
          },
          {
            label: school ? "Paying institutions" : "Paying students",
            value: u.paying.toLocaleString("en-IN"),
            hint: school ? (
              u.lapsed ? (
                <span className="font-medium text-danger">
                  {u.lapsed.toLocaleString("en-IN")} lapsed
                </span>
              ) : (
                "none lapsed"
              )
            ) : (
              `${u.trialing.toLocaleString("en-IN")} on trial`
            ),
          },
          { label: "MRR", value: inr(u.mrr), hint: `ARR ${inr(u.mrr * 12)}` },
        ]}
      />
      <PlanDetails
        id={p.id}
        initial={{
          key: p.key,
          audience: p.audience,
          name: p.name,
          tagline: p.tagline ?? "",
          description: p.description ?? "",
          features: (p.features ?? []).join("\n"),
          monthly_price: String(p.monthly_price),
          yearly_price: String(p.yearly_price),
          trial_days: String(p.trial_days),
          is_featured: p.is_featured ? "1" : "0",
          is_active: p.is_active ? "1" : "0",
          sort_order: String(p.sort_order),
          max_teachers: String(p.max_teachers ?? ""),
          max_students: String(p.max_students ?? ""),
          max_branches: String(p.max_branches ?? ""),
        }}
        side={
          <div className="rounded-2xl bg-card p-4 text-xs shadow-card ring-1 ring-line">
            <p className="pb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-3">
              On this plan today
            </p>
            <dl className="grid grid-cols-2 gap-3">
              <div>
                <dt className="text-ink-3">Paying</dt>
                <dd className="text-base font-semibold tabular-nums text-ink">
                  {u.paying.toLocaleString("en-IN")}
                </dd>
              </div>
              <div>
                <dt className="text-ink-3">{school ? "Lapsed" : "On trial"}</dt>
                <dd
                  className={`text-base font-semibold tabular-nums ${school && u.lapsed ? "text-danger" : "text-ink"}`}
                >
                  {(school ? u.lapsed : u.trialing).toLocaleString("en-IN")}
                </dd>
              </div>
            </dl>
            <p className="mt-3 border-t border-line pt-3 text-ink-3">
              <Link
                href={school ? "/app/institutions" : "/app/subscriptions"}
                className="font-medium text-brand hover:underline"
              >
                {school ? "View institutions" : "View subscriptions"}
              </Link>
            </p>
          </div>
        }
      />
    </div>
  );
}
