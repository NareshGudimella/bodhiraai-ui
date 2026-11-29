/** Small Web Studio presentation helpers (not in legacy, 2026-11-29); the kit itself is components/kit.tsx. */

export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;

/** Pill tone for a content or lead status. */
export const statusTone = (s: string): "success" | "warning" | "neutral" | "danger" =>
  ["published", "subscribed", "replied", "closed", "scheduled"].includes(s) ? "success"
    : ["draft", "new", "pending", "contacted"].includes(s) ? "warning"
      : s === "unsubscribed" ? "danger" : "neutral";

export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const Chevron = () => (
  <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 size-4 shrink-0 text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-ink">
    <path d="M7.5 5l5 5-5 5" />
  </svg>
);

/** Small bordered action used inside rows and cards (`relative z-10` so it sits above a row link). */
export const smallButton = "relative z-10 rounded-lg px-2.5 py-1 text-xs font-medium text-ink-2 ring-1 ring-inset ring-line transition hover:bg-primary-light hover:text-ink disabled:opacity-40";
export const dangerButton = "relative z-10 rounded-lg px-2.5 py-1 text-xs font-medium text-danger ring-1 ring-inset ring-danger/30 transition hover:bg-danger-light";

