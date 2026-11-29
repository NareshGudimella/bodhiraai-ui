"use client";

export type Cycle = "monthly" | "yearly";

/** Monthly / yearly switch shared by the pricing page and the paywall. */
export function CycleToggle({ cycle, onChange, saving }: { cycle: Cycle; onChange: (c: Cycle) => void; saving: string }) {
  const tab = (c: Cycle, label: React.ReactNode) => (
    <button
      type="button"
      role="tab"
      aria-selected={cycle === c}
      onClick={() => onChange(c)}
      className="rounded-full px-4 py-1.5 text-sm font-semibold text-ink-2 transition hover:text-ink aria-selected:bg-brand aria-selected:text-on-brand aria-selected:shadow-xs"
    >
      {label}
    </button>
  );
  return (
    <div role="tablist" aria-label="Billing cycle" className="inline-flex rounded-full bg-card p-1 ring-1 ring-line">
      {tab("monthly", "Monthly")}
      {tab("yearly", <>Yearly <span className="ml-1 text-[10px] font-bold opacity-80">{saving}</span></>)}
    </div>
  );
}
