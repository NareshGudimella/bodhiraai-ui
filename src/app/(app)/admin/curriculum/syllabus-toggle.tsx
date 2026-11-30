"use client";

import { syllabusLabel } from "@/lib/boards";
import { useState, useTransition } from "react";
import { StatusPill } from "@/components/kit";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { BrowserApiError, browserApi } from "@/lib/browser-api";

const count = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

export function SyllabusToggle({
  syllabus: s,
  subscribed,
  onChanged,
}: {
  syllabus: {
    id: number;
    board: string;
    grade: string;
    name: string;
    description: string | null;
    subjects_count: number;
    academic_year?: string | null;
    term?: string | null;
    subjects?: {
      id: number;
      name: string;
      icon: string | null;
      chapters: number;
      lessons: number;
    }[];
  };
  subscribed: boolean;
  /** Loads the page's data again. */
  onChanged: () => void;
}) {
  // 2026-11-30: straight to the API from the browser (not in legacy).
  const [pending, start] = useTransition();
  const [state, setState] = useState<
    { ok: boolean; message: string } | undefined
  >();
  const toggle = () =>
    start(async () => {
      try {
        const r = await browserApi(`/admin/syllabi/${s.id}/toggle`, {
          method: "POST",
        });
        onChanged();
        setState({ ok: true, message: r.message ?? "Saved." });
      } catch (e) {
        setState({
          ok: false,
          message:
            e instanceof BrowserApiError
              ? e.message
              : "Something went wrong. Try again.",
        });
      }
    });
  return (
    <article
      className={`flex h-full flex-col overflow-hidden rounded-2xl bg-card shadow-card ring-1 transition ${subscribed ? "ring-success/40" : "ring-line"}`}
    >
      <span
        aria-hidden
        className={`h-1 w-full ${subscribed ? "bg-success" : "bg-line"}`}
      />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start gap-3">
          <span
            aria-hidden
            className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand text-[11px] font-bold uppercase text-on-brand"
          >
            {s.board.replace(/^STATE_/i, "").slice(0, 5)}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-ink">{s.name}</h2>
            <p className="text-xs text-ink-3">{syllabusLabel(s)}</p>
          </div>
          <StatusPill tone={subscribed ? "success" : "neutral"}>
            {subscribed ? "Subscribed" : "Not subscribed"}
          </StatusPill>
        </div>
        {s.description && (
          <p className="line-clamp-2 text-[13px] leading-relaxed text-ink-2">
            {s.description}
          </p>
        )}
        {/* not in legacy (2026-11-29): what the syllabus brings, subject by subject. */}
        {!!s.subjects?.length && (
          <>
            <ul className="flex flex-wrap gap-1.5">
              {s.subjects.slice(0, 6).map((x) => (
                <li
                  key={x.id}
                  className="inline-flex items-center gap-1 rounded-full bg-page px-2 py-0.5 text-xs text-ink-2 ring-1 ring-inset ring-line"
                  title={`${x.chapters} chapters · ${x.lessons} lessons`}
                >
                  <span aria-hidden>{x.icon ?? "📘"}</span>
                  {x.name}
                  <span className="text-ink-3">· {x.lessons}</span>
                </li>
              ))}
              {s.subjects.length > 6 && (
                <li className="px-1 text-xs text-ink-3">
                  +{s.subjects.length - 6} more
                </li>
              )}
            </ul>
            <p className="text-xs text-ink-3">
              {count(
                s.subjects.reduce((n, x) => n + x.chapters, 0),
                "chapter",
              )}{" "}
              ·{" "}
              {count(
                s.subjects.reduce((n, x) => n + x.lessons, 0),
                "lesson",
              )}
            </p>
          </>
        )}
        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          {s.subjects?.length ? (
            <span className="text-xs text-ink-3">
              {count(s.subjects.length, "subject")}
            </span>
          ) : (
            <span
              className={`rounded-md px-2 py-1 text-xs ${s.subjects_count ? "bg-page text-ink-2" : "bg-warning-light font-medium text-warning"}`}
            >
              📚{" "}
              {s.subjects_count
                ? count(s.subjects_count, "subject")
                : "No subjects yet"}
            </span>
          )}
          <form
            action={() => {
              if (
                !subscribed ||
                confirm(
                  `Unsubscribe from ${s.name}? Its subjects stop showing for your students and classes.`,
                )
              )
                toggle();
            }}
          >
            <button
              disabled={pending}
              className={`${subscribed ? secondaryButtonClass : buttonClass} px-3 py-1.5`}
            >
              {subscribed ? "Unsubscribe" : "Subscribe"}
            </button>
          </form>
        </div>
        {state?.message && (
          <p
            role="status"
            className={`text-xs ${state.ok ? "text-ink-2" : "text-danger"}`}
          >
            {state.message}
          </p>
        )}
      </div>
    </article>
  );
}
