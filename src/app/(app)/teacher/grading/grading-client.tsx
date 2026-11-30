"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { inputClass } from "@/components/form";
import {
  EmptyState,
  PageHero,
  Panel,
  Segmented,
  StatusPill,
  heroSecondary,
} from "@/components/kit";
import { Pagination } from "@/components/list-tools";
import { buttonClass } from "@/components/ui";
import { BrowserApiError, browserApi } from "@/lib/browser-api";
import { L, numberProps } from "@/lib/input-limits";
import { mediaUrlBrowser } from "@/lib/media-browser";
import { fileNameOf } from "@/lib/signed-file";
import type { GradingRow } from "@/lib/teacher-api";
import { useBrowserData } from "@/lib/use-browser-data";
import { usePaywallOn402 } from "@/components/browser-page";
import { Avatar, plural } from "../parts";

type Meta = {
  current_page: number;
  last_page: number;
  total: number;
  pending: number;
  graded: number;
};

const when = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Kolkata",
      }).format(new Date(iso))
    : "–";

/**
 * not in legacy (2026-11-29): every hand-in to the teacher's assignments, graded right here.
 * Loaded and saved in the browser straight from the API (lib/browser-api.ts), not by the web server.
 */
export function GradingClient() {
  const sp = useSearchParams();
  const status = sp.get("show") === "graded" ? "graded" : "pending";
  const page = Math.max(1, Number(sp.get("page")) || 1);
  const {
    data,
    meta: rawMeta,
    error,
    loading,
    reload,
  } = useBrowserData<GradingRow[]>("/teacher/submissions", { status, page });
  usePaywallOn402(error);
  if (loading)
    return (
      <div
        className="h-96 animate-pulse rounded-2xl bg-card ring-1 ring-line"
        aria-busy="true"
        aria-label="Loading submissions"
      />
    );
  if (error || !data || !rawMeta) {
    return (
      <Panel>
        <EmptyState
          icon="📥"
          title="Couldn't load submissions"
          hint={error?.message}
          action={
            <button
              type="button"
              onClick={() => void reload()}
              className={heroSecondary}
            >
              Try again
            </button>
          }
        />
      </Panel>
    );
  }
  const items = data;
  const meta = rawMeta as unknown as Meta;
  const late = items.filter((s) => s.late).length;

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Teaching"
        title="Grading"
        subtitle={
          meta.pending
            ? `${plural(meta.pending, "submission")} waiting for marks, oldest first.`
            : "You're all caught up."
        }
        actions={
          <Link
            href="/app/assignments"
            className="kbtn2 rounded-lg bg-card px-3 py-2 text-sm font-medium text-ink ring-1 ring-line transition hover:bg-primary-light"
          >
            All assignments
          </Link>
        }
        stats={[
          {
            label: "To grade",
            value: meta.pending,
            hint: meta.pending ? "handed in, not marked" : "nothing waiting",
          },
          { label: "Graded", value: meta.graded, hint: "all time" },
          {
            label: "Late on this page",
            value: late,
            hint: "handed in after the due date",
          },
        ]}
      />

      <Panel
        flush
        title={status === "pending" ? "Waiting for marks" : "Graded"}
        subtitle={plural(meta.total, "submission")}
        action={
          <Segmented
            label="Show"
            items={[
              {
                key: "pending",
                href: "/app/grading",
                on: status === "pending",
                label: "To grade",
                count: meta.pending,
              },
              {
                key: "graded",
                href: "/app/grading?show=graded",
                on: status === "graded",
                label: "Graded",
                count: meta.graded,
              },
            ]}
          />
        }
      >
        {items.length ? (
          <ul className="divide-y divide-line">
            {items.map((s) => {
              const file = mediaUrlBrowser(s.file_url);
              return (
                <li
                  key={s.id}
                  className="grid gap-4 px-5 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]"
                >
                  <div className="flex min-w-0 gap-3">
                    <Avatar
                      src={mediaUrlBrowser(s.student.avatar)}
                      name={s.student.name}
                      className="size-10 text-sm"
                    />
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm">
                        <Link
                          href={`/app/students/${s.student.public_id ?? s.student.id}`}
                          className="font-medium text-ink hover:underline"
                        >
                          {s.student.name}
                        </Link>
                        <span className="text-ink-3"> · </span>
                        <Link
                          href={`/app/assignments/${s.assignment.slug ?? s.assignment.id}`}
                          className="text-ink-2 hover:underline"
                        >
                          {s.assignment.title}
                        </Link>
                      </p>
                      <p className="text-xs text-ink-3">
                        {[
                          s.assignment.class,
                          s.assignment.subject,
                          `Handed in ${when(s.submitted_at)}`,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {s.late && <StatusPill tone="danger">Late</StatusPill>}
                        {s.graded_at ? (
                          <StatusPill tone="success">
                            Graded {s.score ?? "–"}/
                            {s.assignment.max_marks ?? "–"}
                          </StatusPill>
                        ) : (
                          <StatusPill tone="warning">To grade</StatusPill>
                        )}
                      </div>
                      {s.note && (
                        <p className="line-clamp-4 whitespace-pre-line text-sm text-ink-2">
                          {s.note}
                        </p>
                      )}
                      {file && (
                        <a
                          href={file}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-sm font-medium text-primary-dark hover:underline"
                        >
                          <span aria-hidden>📎</span>{" "}
                          {fileNameOf(file, "Submitted file")}
                        </a>
                      )}
                    </div>
                  </div>
                  <BrowserGradeForm
                    submissionId={s.id}
                    maxMarks={s.assignment.max_marks ?? 100}
                    score={s.score}
                    feedback={s.feedback}
                    onSaved={() => void reload()}
                  />
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            icon="📥"
            title={
              status === "pending" ? "Nothing to grade" : "Nothing graded yet"
            }
            hint={
              status === "pending"
                ? "New hand-ins from your classes land here."
                : "Marked work shows up here."
            }
          />
        )}
        {meta.last_page > 1 && (
          <div className="border-t border-line px-5 py-3">
            <Pagination
              base="/app/grading"
              params={
                new URLSearchParams(
                  status === "graded" ? { show: "graded" } : {},
                )
              }
              page={meta.current_page}
              lastPage={meta.last_page}
              total={meta.total}
              perPage={20}
            />
          </div>
        )}
      </Panel>
    </div>
  );
}

/** Score and feedback for one hand-in, saved straight to the API (POST /teacher/submissions/{id}/grade). */
function BrowserGradeForm({
  submissionId,
  maxMarks,
  score,
  feedback,
  onSaved,
}: {
  submissionId: number;
  maxMarks: number;
  score: number | null;
  feedback: string | null;
  onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      await browserApi(`/teacher/submissions/${submissionId}/grade`, {
        body: { score: form.get("score"), feedback: form.get("feedback") },
      });
      setSaved(true);
      onSaved();
    } catch (err) {
      setError(
        err instanceof BrowserApiError
          ? (err.errors?.score?.[0] ?? err.errors?.feedback?.[0] ?? err.message)
          : "Could not save the grade.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      onSubmit={(e) => void submit(e)}
      className="flex flex-wrap items-end gap-2"
    >
      <label className="w-32 text-xs">
        <span className="mb-1 block font-medium text-ink-3">
          Score <span className="sr-only">out of {maxMarks}</span>
          <span aria-hidden>/ {maxMarks}</span>
        </span>
        <input
          name="score"
          {...numberProps([0, Math.min(maxMarks, L.scoreMax)])}
          defaultValue={score ?? ""}
          placeholder={`0–${maxMarks}`}
          required
          className={inputClass}
        />
      </label>
      <label className="min-w-48 flex-1 text-xs">
        <span className="mb-1 block font-medium text-ink-3">Feedback</span>
        <input
          name="feedback"
          maxLength={L.feedback}
          defaultValue={feedback ?? ""}
          placeholder="Optional note for the student"
          className={inputClass}
        />
      </label>
      <button type="submit" disabled={busy} className={buttonClass}>
        {busy ? "Saving…" : "Save grade"}
      </button>
      <p className="w-full text-xs empty:hidden" role="status">
        {error ? (
          <span className="text-danger">{error}</span>
        ) : saved ? (
          <span className="text-success">Graded.</span>
        ) : null}
      </p>
    </form>
  );
}
