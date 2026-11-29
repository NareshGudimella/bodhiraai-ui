"use client";

import { syllabusLabel } from "@/lib/boards";
import { useActionState } from "react";
import { StatusPill } from "@/components/kit";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { toggleSyllabus } from "@/lib/admin-actions";

export function SyllabusToggle({
  syllabus: s,
  subscribed,
}: {
  syllabus: { id: number; board: string; grade: string; name: string; description: string | null; subjects_count: number; academic_year?: string | null; term?: string | null };
  subscribed: boolean;
}) {
  const [state, action, pending] = useActionState(toggleSyllabus.bind(null, s.id), undefined);
  return (
    <article className={`flex h-full flex-col overflow-hidden rounded-2xl bg-card shadow-card ring-1 transition ${subscribed ? "ring-success/40" : "ring-line"}`}>
      <span aria-hidden className={`h-1 w-full ${subscribed ? "bg-success" : "bg-line"}`} />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start gap-3">
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand text-[11px] font-bold uppercase text-on-brand">{s.board.replace(/^STATE_/i, "").slice(0, 5)}</span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-ink">{s.name}</h2>
            <p className="text-xs text-ink-3">{syllabusLabel(s)}</p>
          </div>
          <StatusPill tone={subscribed ? "success" : "neutral"}>{subscribed ? "Subscribed" : "Not subscribed"}</StatusPill>
        </div>
        {s.description && <p className="line-clamp-2 text-[13px] leading-relaxed text-ink-2">{s.description}</p>}
        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          <span className={`rounded-md px-2 py-1 text-xs ${s.subjects_count ? "bg-page text-ink-2" : "bg-warning-light font-medium text-warning"}`}>
            📚 {s.subjects_count ? `${s.subjects_count} ${s.subjects_count === 1 ? "subject" : "subjects"}` : "No subjects yet"}
          </span>
          <form action={action}>
            <button disabled={pending} className={`${subscribed ? secondaryButtonClass : buttonClass} px-3 py-1.5`}>
              {subscribed ? "Unsubscribe" : "Subscribe"}
            </button>
          </form>
        </div>
        {state?.message && <p role="status" className={`text-xs ${state.ok ? "text-ink-2" : "text-danger"}`}>{state.message}</p>}
      </div>
    </article>
  );
}
