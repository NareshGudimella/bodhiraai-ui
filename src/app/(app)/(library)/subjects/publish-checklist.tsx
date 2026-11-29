import type { ReactNode } from "react";
import { Panel } from "@/components/kit";

/**
 * not in legacy (2026-11-29): where a lesson or chapter stands against the publishing rules
 * (bodhiraai-api/src/content/readiness.ts). `missing` comes from the API's `readiness`.
 */
export function publishState(published: boolean, missing: string[], waiting = false) {
  if (published) return missing.length ? ("attention" as const) : ("live" as const);
  if (!missing.length) return "ready" as const;
  return waiting ? ("waiting" as const) : ("draft" as const);
}

const COPY = {
  live: { icon: "✓", tone: "bg-success/10 text-success ring-success/25", title: "Live", text: "Everything is complete and students can see it." },
  attention: { icon: "!", tone: "bg-danger-light text-danger ring-danger/25", title: "Needs attention", text: "Published before the publishing rules. Fix these; it stays live meanwhile." },
  ready: { icon: "✓", tone: "bg-success/10 text-success ring-success/25", title: "Ready to publish", text: "Everything is complete." },
  waiting: { icon: "⏳", tone: "bg-warning-light text-warning ring-warning/25", title: "Publishes when ready", text: "Saved as published: it goes live automatically once these are done." },
  draft: { icon: "•", tone: "bg-page text-ink-2 ring-line", title: "Draft", text: "To publish, first:" },
} as const;

export function PublishChecklist({ what, published, missing, waiting = false, action }: {
  what: "lesson" | "chapter";
  published: boolean;
  missing: string[];
  waiting?: boolean;
  action?: ReactNode;
}) {
  const state = publishState(published, missing, waiting);
  const c = COPY[state];
  return (
    <Panel title="Publishing" subtitle={`What this ${what} needs before students can see it`} action={action}>
      <div className={`flex items-start gap-3 rounded-xl p-3 ring-1 ring-inset ${c.tone}`}>
        <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-card text-xs font-bold ring-1 ring-inset ring-current/20">{c.icon}</span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">{c.title}</p>
          <p className="text-xs opacity-90">{c.text}</p>
        </div>
      </div>
      {missing.length > 0 && (
        <ul className="mt-3 space-y-2">
          {missing.map((m) => (
            <li key={m} className="flex items-start gap-2 text-sm text-ink">
              <span aria-hidden className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-warning-light text-[10px] font-bold text-warning">!</span>
              {m}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
