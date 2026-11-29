import type { Metadata } from "next";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { EmptyState, PageHero, Panel, StatusPill } from "@/components/kit";
import { billingApi } from "@/lib/billing-api";
import { mj, mjY, paise } from "@/lib/money";
import { PlanPicker } from "./plan-picker";
import { requireRole } from "@/lib/dal";
import { ADMIN_ONLY } from "@/lib/roles";

export const metadata: Metadata = { title: "Billing" };

const LABELS: Record<string, string> = {
  free: "Bodhira.ai Free",
  starter: "Bodhira.ai Starter",
  pro: "Bodhira.ai Pro 🚀",
  enterprise: "Bodhira.ai Enterprise",
};
const TONES: Record<string, "success" | "warning" | "danger"> = { paid: "success", pending: "warning", failed: "danger" };
const ucfirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Legacy BillingController::adminIndex (`billing.school`). */
export default async function AdminBillingPage() {
  await requireRole(...ADMIN_ONLY);
  const { school, payments, pricing, gateway, configured, students_used } = await billingApi.school();
  const current = school?.plan ?? "free";
  const maxStudents = school?.max_students ?? 500;
  const taglines: Record<string, string> = {
    free: "1 class · basic features · community support.",
    starter: "Up to 5 classes · email support · quizzes & assignments.",
    pro: `Up to ${maxStudents} students · All modules unlocked · Priority support.`,
    enterprise: "Multi-campus · dedicated support · custom integrations · SLA.",
  };
  const price = pricing[current] ?? 0;
  const seatPct = maxStudents > 0 ? Math.round((students_used / maxStudents) * 100) : null;
  const paid = payments.filter((p) => p.status === "paid");
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Billing · Current plan"
        title={LABELS[current] ?? ucfirst(current)}
        subtitle={taglines[current] ?? "Manage your school subscription."}
        icon="💳"
        chips={[
          { label: ucfirst(school?.status ?? "unknown"), tone: school?.status === "active" ? "success" : "neutral" },
          ...(!configured ? [{ label: `Demo mode · ${ucfirst(gateway)}`, tone: "warning" as const }] : []),
        ]}
        stats={[
          { label: "Monthly", value: price === 0 ? "Free" : paise(price * 100, 0) },
          { label: "Seats used", value: `${students_used} / ${maxStudents}`, hint: `${Math.max(0, maxStudents - students_used)} student seats left` },
          { label: "Next billing", value: school?.plan_expires_at ? mjY(school.plan_expires_at) : "—" },
        ]}
        aside={<ProgressRing value={seatPct} label="Seats used" size={76} color={seatPct !== null && seatPct >= 90 ? "var(--warning)" : undefined} />}
      />

      <Panel title="Choose a Plan" subtitle="Upgrade or switch your school's subscription. Paid plans open the payment gateway.">
        <PlanPicker pricing={pricing} current={current} />
      </Panel>

      <Panel title="Payment history" subtitle={payments.length ? `${payments.length} ${payments.length === 1 ? "payment" : "payments"} · ${paid.length} paid` : undefined} flush>
        {payments.length ? (
          <div className="overflow-x-auto">
            <table className="data-table min-w-xl">
              <thead>
                <tr><th>Invoice</th><th>Date</th><th className="num">Amount</th><th>Status</th><th>Period</th></tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="font-medium text-ink">#INV-{String(p.id).padStart(6, "0")}</td>
                    <td className="whitespace-nowrap">{mjY(p.created_at)}</td>
                    <td className="num font-medium text-ink">{paise(p.amount_paise, 0)}</td>
                    <td><StatusPill tone={TONES[p.status] ?? "neutral"}>{ucfirst(p.status)}</StatusPill></td>
                    <td className="whitespace-nowrap text-xs text-ink-3">
                      {p.period_start && p.period_end ? `${mj(p.period_start)} – ${mjY(p.period_end)}` : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState icon="🧾" title="No payments yet" hint="Invoices appear here after your first payment." />}
      </Panel>
    </div>
  );
}
