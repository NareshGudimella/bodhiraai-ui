import type { PricePlan } from "@/lib/site-api";

/** Whole-percent saving of the yearly price over twelve monthly payments (0 when there is none). not in legacy */
export function yearlySavingPct(plan: Pick<PricePlan, "monthly_price" | "yearly_price">): number {
  const twelve = plan.monthly_price * 12;
  return twelve > 0 && plan.yearly_price < twelve ? Math.round(((twelve - plan.yearly_price) / twelve) * 100) : 0;
}

/** The largest yearly saving across plans, for "save up to" copy. not in legacy */
export function maxYearlySavingPct(plans: PricePlan[]): number {
  return plans.reduce((max, p) => Math.max(max, yearlySavingPct(p)), 0);
}

const INHERITS = /^everything in (.+?)(?:,? plus.*)?$/i;

/**
 * The pricing page's comparison table (not in legacy, 2026-11-29): one row per feature line across
 * the plans, in first-seen order. "Everything in Basic" gives a plan every line of the plan whose
 * name ends with "Basic" and stays out of the rows itself.
 */
export function featureMatrix(plans: Pick<PricePlan, "name" | "features">[]): { feature: string; has: boolean[] }[] {
  const own = (p: (typeof plans)[number]) => p.features ?? [];
  const resolve = (p: (typeof plans)[number], seen: Set<string>): Set<string> => {
    const out = new Set<string>();
    if (seen.has(p.name)) return out;
    seen.add(p.name);
    for (const f of own(p)) {
      const m = f.trim().match(INHERITS);
      const parent = m && plans.find((q) => q !== p && q.name.toLowerCase().endsWith(m[1].toLowerCase()));
      if (parent) resolve(parent, seen).forEach((x) => out.add(x));
      else out.add(f.trim());
    }
    return out;
  };
  const sets = plans.map((p) => resolve(p, new Set()));
  const rows = [...new Set(sets.flatMap((s) => [...s]))];
  return rows.map((feature) => ({ feature, has: sets.map((s) => s.has(feature)) }));
}
