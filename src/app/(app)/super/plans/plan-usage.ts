import type { Plan, superApi } from "@/lib/super-api";

type Revenue = Awaited<ReturnType<typeof superApi.revenue>>;
/** Live usage of one plan (not in legacy: read from /super/revenue). */
export type Usage = { paying: number; trialing: number; lapsed: number; mrr: number };

/** Yearly saving vs paying monthly for 12 months, in whole percent (0 when none). */
export const yearlySaving = (monthly: number, yearly: number) => (monthly > 0 && yearly > 0 ? Math.max(0, Math.round((1 - yearly / (monthly * 12)) * 100)) : 0);
export const saving = (p: Plan) => yearlySaving(p.monthly_price, p.yearly_price);

/** Institutions store the short plan key (`pro`); the plans table keys them `school_pro`. */
export function usageOf(p: Plan, r: Revenue): Usage {
  if (p.audience === "individual") {
    const i = r.individual.find((x) => x.plan === p.key);
    return { paying: i?.active ?? 0, trialing: i?.trialing ?? 0, lapsed: 0, mrr: (i?.active ?? 0) * (i?.monthly ?? p.monthly_price) };
  }
  const key = p.key.replace(/^school_/, "");
  const b = r.by_plan.find((x) => x.plan === key || x.plan === p.key);
  const lapsed = r.lapsed.filter((x) => x.plan === key || x.plan === p.key);
  return { paying: (b?.count ?? 0) - lapsed.length, trialing: 0, lapsed: lapsed.length, mrr: (b?.mrr_contribution ?? 0) - lapsed.reduce((n, x) => n + x.mrr, 0) };
}
