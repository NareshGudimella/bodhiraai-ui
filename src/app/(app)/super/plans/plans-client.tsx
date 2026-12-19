"use client";

import Link from "next/link";
import {
  EmptyState,
  PageHero,
  Panel,
  StatusPill,
  heroPrimary,
  plural,
} from "@/components/kit";
import { deletePlan, togglePlan } from "@/lib/super-actions";
import { usePageData } from "@/components/browser-page";
import type { Plan, superApi } from "@/lib/super-api";
import { LIMIT_ROWS, limitLines } from "@/lib/plan-limits";
import { ConfirmButton } from "@/components/confirm-button";
import { inr } from "../format";
import { saving, usageOf, type Usage } from "./plan-usage";

// 2026-11-30: loaded in the browser (not in legacy). Hide/Activate and Delete stay Server Actions (they refresh the public pricing cache); the list reloads after them.
type Revenue = Awaited<ReturnType<typeof superApi.revenue>>;

const GROUPS: [Plan["audience"], string, string, string][] = [
  [
    "individual",
    "Individual plans",
    "Students pay for these at sign-up and on the paywall.",
    "student",
  ],
  [
    "school",
    "Institution plans",
    "Institutions are billed on these; Super Admin grants them per institution.",
    "institution",
  ],
];

const smallBtn =
  "relative z-10 rounded-md px-2.5 py-1 text-xs font-medium ring-1 ring-inset transition";

function PlanCard({
  p,
  u,
  share,
  reload,
}: {
  p: Plan;
  u: Usage;
  share: number;
  reload: () => void;
}) {
  const off = saving(p);
  return (
    <li
      className={`group relative flex flex-col overflow-hidden rounded-2xl bg-card shadow-card ring-1 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg ${p.is_featured ? "ring-2 ring-brand" : "ring-line"} ${p.is_active ? "" : "opacity-75"}`}
    >
      {p.is_featured && (
        <span className="absolute right-4 top-0 rounded-b-md bg-brand px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-on-brand">
          Featured
        </span>
      )}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start gap-3 pr-16">
          <div className="min-w-0">
            <Link
              href={`/app/plans/${p.slug ?? p.id}`}
              className="block truncate text-[15px] font-semibold text-ink after:absolute after:inset-0 group-hover:underline"
            >
              {p.name}
            </Link>
            <p className="truncate font-mono text-[11px] text-ink-3">{p.key}</p>
          </div>
        </div>
        {p.tagline && (
          <p className="mt-1.5 text-[13px] text-ink-2">{p.tagline}</p>
        )}

        <div className="mt-4 flex flex-wrap items-end gap-x-2 gap-y-1">
          <p className="flex items-baseline gap-1">
            <span className="text-3xl font-semibold tabular-nums tracking-tight text-ink">
              {p.monthly_price ? inr(p.monthly_price) : "Free"}
            </span>
            {p.monthly_price > 0 && (
              <span className="text-xs text-ink-3">/month</span>
            )}
          </p>
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs tabular-nums text-ink-3">
          {p.yearly_price > 0 && <span>{inr(p.yearly_price)}/year</span>}
          {off > 0 && (
            <span className="rounded-full bg-success/10 px-1.5 py-0.5 text-[10px] font-semibold text-success">
              Save {off}% yearly
            </span>
          )}
          {p.trial_days > 0 && (
            <span className="rounded-full bg-warning-light px-1.5 py-0.5 text-[10px] font-semibold text-warning">
              {p.trial_days}-day trial
            </span>
          )}
        </p>

        {/* Live usage */}
        <div className="mt-4 rounded-xl bg-page/60 p-3 ring-1 ring-inset ring-line">
          <div className="grid grid-cols-3 gap-2">
            <Figure label="Paying" value={u.paying.toLocaleString("en-IN")} />
            {p.audience === "individual" ? (
              <Figure
                label="On trial"
                value={u.trialing.toLocaleString("en-IN")}
                tone={u.trialing ? "warning" : undefined}
              />
            ) : (
              <Figure
                label="Lapsed"
                value={u.lapsed.toLocaleString("en-IN")}
                tone={u.lapsed ? "danger" : undefined}
              />
            )}
            <Figure label="MRR" value={inr(u.mrr)} />
          </div>
          <div className="mt-2.5 flex items-center gap-2">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-primary-light">
              <span
                className="block h-full rounded-full bg-brand"
                style={{ width: `${share}%` }}
              />
            </span>
            <span className="text-[10px] tabular-nums text-ink-3">
              {share}% of{" "}
              {p.audience === "school" ? "institution" : "individual"} MRR
            </span>
          </div>
        </div>

        {/* not in legacy (2026-12-19): what the plan allows */}
        {p.audience === "school" && (
          <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl p-3 ring-1 ring-inset ring-line">
            {LIMIT_ROWS.map(([key, label]) => (
              <Figure
                key={key}
                label={label}
                value={p[key]?.toLocaleString("en-IN") ?? "Not set"}
              />
            ))}
          </div>
        )}

        {!!p.features?.length && (
          <ul className="mt-4 space-y-1.5 text-xs text-ink-2">
            {p.features.map((f, i) => (
              <li key={i} className="flex gap-2">
                <svg
                  aria-hidden
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="mt-px size-3.5 shrink-0 text-success"
                >
                  <path d="m5 10.5 3 3 7-7" />
                </svg>
                <span className="min-w-0">{f}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto pt-4">
          <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3">
            <StatusPill tone={p.is_active ? "success" : "neutral"}>
              {p.is_active ? "Live" : "Hidden"}
            </StatusPill>
            <span className="relative z-10 ml-auto flex items-center gap-2">
              <Link
                href={`/app/plans/${p.slug ?? p.id}`}
                className={`${smallBtn} bg-card text-ink ring-line hover:bg-primary-light`}
              >
                Edit
              </Link>
              <form
                action={async () => {
                  await togglePlan(p.id);
                  reload();
                }}
              >
                <button
                  className={`${smallBtn} bg-card text-ink-2 ring-line hover:bg-primary-light`}
                >
                  {p.is_active ? "Hide" : "Activate"}
                </button>
              </form>
              <ConfirmButton
                action={async () => {
                  await deletePlan(p.id);
                  reload();
                }}
                message={`Delete the ${p.name} plan?`}
                className={`${smallBtn} text-danger ring-danger/30 hover:bg-danger-light`}
              >
                Delete
              </ConfirmButton>
            </span>
          </div>
        </div>
      </div>
    </li>
  );
}

function Figure({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "warning" | "danger";
}) {
  return (
    <div className="min-w-0">
      <p className="truncate text-[10px] uppercase tracking-wide text-ink-3">
        {label}
      </p>
      <p
        className={`truncate text-sm font-semibold tabular-nums ${tone === "danger" ? "text-danger" : tone === "warning" ? "text-warning" : "text-ink"}`}
      >
        {value}
      </p>
    </div>
  );
}

export function PlansClient() {
  const a = usePageData<Plan[]>("/super/plans", {}, "plans");
  const b = usePageData<Revenue>("/super/revenue", {}, "plans");
  const { data: plans, reload } = a;
  const rev = b.data;
  if (!plans || !rev) return a.gate ?? b.gate;
  const usage = new Map(plans.map((p) => [p.id, usageOf(p, rev)]));
  const u = (p: Plan) => usage.get(p.id)!;
  const mrrOf = (a: Plan["audience"]) =>
    plans.filter((p) => p.audience === a).reduce((n, p) => n + u(p).mrr, 0);
  const totalMrr = mrrOf("individual") + mrrOf("school");
  const paying = plans.reduce((n, p) => n + u(p).paying, 0);
  const trialing = plans.reduce((n, p) => n + u(p).trialing, 0);
  const lapsed = plans.reduce((n, p) => n + u(p).lapsed, 0);
  const active = plans.filter((p) => p.is_active).length;
  const top = [...plans].sort((a, b) => u(b).mrr - u(a).mrr)[0];
  const freeSchools = rev.by_plan.find((x) => x.plan === "free")?.count ?? 0;
  const bestSaving = Math.max(0, ...plans.map(saving));

  return (
    <div className="space-y-8">
      <PageHero
        eyebrow="Billing"
        icon="🏷️"
        title="Plans & pricing"
        subtitle="The catalogue the pricing page, paywall and checkout read, with how many customers are on each plan today."
        chips={[
          ...plans
            .filter((p) => p.is_featured)
            .map((p) => ({ label: `★ ${p.name}`, tone: "brand" as const })),
          ...(lapsed
            ? [
                {
                  label: `${plural(lapsed, "lapsed institution")}`,
                  tone: "danger" as const,
                },
              ]
            : []),
        ]}
        actions={
          <Link href="/app/plans/new" className={heroPrimary}>
            + Add plan
          </Link>
        }
        stats={[
          {
            label: "Plans",
            value: plans.length,
            hint: `${active} live · ${plans.length - active} hidden`,
          },
          {
            label: "Paying customers",
            value: paying.toLocaleString("en-IN"),
            hint: trialing
              ? `+ ${trialing.toLocaleString("en-IN")} on trial`
              : freeSchools
                ? `${plural(freeSchools, "institution")} on Free`
                : "on paid plans",
          },
          {
            label: "Plan MRR",
            value: inr(totalMrr),
            hint: (
              <>
                ARR {inr(totalMrr * 12)} ·{" "}
                <Link
                  href="/app/revenue"
                  className="font-medium text-brand hover:underline"
                >
                  Revenue
                </Link>
              </>
            ),
          },
          {
            label: "Top earner",
            value: top && u(top).mrr ? top.name : "—",
            hint:
              top && u(top).mrr
                ? `${inr(u(top).mrr)}/mo${bestSaving ? ` · yearly saves up to ${bestSaving}%` : ""}`
                : "no paid customers yet",
          },
        ]}
      />

      {plans.length ? (
        <>
          {GROUPS.map(([audience, title, hint, unit]) => {
            const list = plans.filter((p) => p.audience === audience);
            if (!list.length) return null;
            const mrr = mrrOf(audience);
            const customers = list.reduce((n, p) => n + u(p).paying, 0);
            return (
              <section key={audience} aria-labelledby={`plans-${audience}`}>
                <div className="mb-3 flex flex-wrap items-end gap-x-4 gap-y-1">
                  <div className="min-w-0">
                    <h2
                      id={`plans-${audience}`}
                      className="text-base font-semibold tracking-tight text-ink"
                    >
                      {title}
                    </h2>
                    <p className="text-xs text-ink-3">{hint}</p>
                  </div>
                  <span className="hidden h-px flex-1 self-center bg-line sm:block" />
                  <p className="text-xs tabular-nums text-ink-3">
                    {plural(list.length, "plan")} ·{" "}
                    <b className="font-semibold text-ink">
                      {plural(customers, `paying ${unit}`)}
                    </b>{" "}
                    · <b className="font-semibold text-ink">{inr(mrr)}</b>/mo
                    {audience === "school" && freeSchools > 0 && (
                      <> · {plural(freeSchools, "institution")} on Free</>
                    )}
                  </p>
                </div>
                <ul className="grid gap-4 [&>*]:min-w-0 md:grid-cols-2 xl:grid-cols-3">
                  {list.map((p) => (
                    <PlanCard
                      key={p.id}
                      p={p}
                      u={u(p)}
                      share={mrr ? Math.round((u(p).mrr / mrr) * 100) : 0}
                      reload={() => void reload()}
                    />
                  ))}
                </ul>
              </section>
            );
          })}

          <Panel
            flush
            title="Compare plans"
            subtitle="Prices, yearly savings and live usage side by side"
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="bg-page/60 text-left text-[11px] uppercase tracking-wide text-ink-3">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Plan</th>
                    <th className="px-3 py-2.5 font-medium">For</th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      Monthly
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      Yearly
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      Saving
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      Trial
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium">
                      Paying
                    </th>
                    <th className="px-3 py-2.5 text-right font-medium">MRR</th>
                    <th className="px-5 py-2.5 text-right font-medium">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {plans.map((p) => (
                    <tr
                      key={p.id}
                      className="group relative transition hover:bg-primary-light/40"
                    >
                      <td className="px-5 py-3">
                        <Link
                          href={`/app/plans/${p.slug ?? p.id}`}
                          className="font-medium text-ink after:absolute after:inset-0 group-hover:underline"
                        >
                          {p.is_featured && (
                            <span className="text-brand">★ </span>
                          )}
                          {p.name}
                        </Link>
                        <p className="text-[11px] text-ink-3">
                          {limitLines(p).join(" · ") ||
                            plural(p.features?.length ?? 0, "feature")}
                        </p>
                      </td>
                      <td className="px-3 py-3 text-ink-2">
                        {p.audience === "school" ? "Institutions" : "Students"}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-ink">
                        {inr(p.monthly_price)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-ink-2">
                        {inr(p.yearly_price)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {saving(p) ? (
                          <span className="font-medium text-success">
                            {saving(p)}%
                          </span>
                        ) : (
                          <span className="text-ink-3">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-ink-2">
                        {p.trial_days ? `${p.trial_days} days` : "—"}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-ink">
                        {u(p).paying.toLocaleString("en-IN")}
                        {u(p).trialing > 0 && (
                          <span className="block text-[10px] text-warning">
                            +{u(p).trialing} trial
                          </span>
                        )}
                        {u(p).lapsed > 0 && (
                          <span className="block text-[10px] text-danger">
                            {u(p).lapsed} lapsed
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold tabular-nums text-ink">
                        {inr(u(p).mrr)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <StatusPill tone={p.is_active ? "success" : "neutral"}>
                          {p.is_active ? "Live" : "Hidden"}
                        </StatusPill>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      ) : (
        <div className="rounded-2xl bg-card shadow-card ring-1 ring-line">
          <EmptyState
            icon="🏷️"
            title="No plans yet"
            hint="Add the plans pricing pages and checkout offer."
            action={
              <Link href="/app/plans/new" className={heroPrimary}>
                + Add plan
              </Link>
            }
          />
        </div>
      )}
    </div>
  );
}
