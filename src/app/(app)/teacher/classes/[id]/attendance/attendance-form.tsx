"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FormMessage, inputClass } from "@/components/form";
import { buttonClass } from "@/components/ui";
import { BrowserApiError, browserApi } from "@/lib/browser-api";
import type { AttendanceSheet } from "@/lib/teacher-api";
import { DATE_MAX, DATE_MIN } from "@/lib/input-limits";

const STATUSES = [
  {
    value: "present",
    label: "Present",
    short: "P",
    on: "has-checked:bg-success has-checked:text-white has-checked:ring-success",
    dot: "bg-success",
  },
  {
    value: "absent",
    label: "Absent",
    short: "A",
    on: "has-checked:bg-danger has-checked:text-white has-checked:ring-danger",
    dot: "bg-danger",
  },
  {
    value: "late",
    label: "Late",
    short: "L",
    on: "has-checked:bg-warning has-checked:text-white has-checked:ring-warning",
    dot: "bg-warning",
  },
  {
    value: "excused",
    label: "Excused",
    short: "E",
    on: "has-checked:bg-ink-2 has-checked:text-white has-checked:ring-ink-2",
    dot: "bg-ink-3",
  },
];

const shift = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
const ghost =
  "rounded-lg bg-card px-3 py-2 text-sm font-medium text-ink ring-1 ring-line transition hover:bg-primary-light disabled:opacity-40";

/** Marks save straight to the API from the browser (2026-11-30); `onSaved` reloads the sheet. */
export function AttendanceForm({
  sheet,
  onSaved,
}: {
  sheet: AttendanceSheet;
  onSaved: () => void;
}) {
  const router = useRouter();
  const [state, setState] = useState<{ ok: boolean; message: string }>();
  const [pending, setPending] = useState(false);
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const records: Record<string, string> = {};
    for (const [key, value] of form.entries()) {
      const m = /^status\[(\d+)\]$/.exec(key);
      if (m && typeof value === "string" && value) records[m[1]] = value;
    }
    setPending(true);
    setState(undefined);
    try {
      const r = await browserApi<{ saved: number }>(
        `/teacher/classes/${sheet.class.id}/attendance`,
        { body: { date: form.get("date"), records } },
      );
      setState({
        ok: true,
        message: `Attendance saved for ${r.data.saved} student${r.data.saved === 1 ? "" : "s"}.`,
      });
      onSaved();
    } catch (err) {
      setState({
        ok: false,
        message:
          err instanceof BrowserApiError
            ? err.message
            : "Could not save attendance.",
      });
    } finally {
      setPending(false);
    }
  };
  const [marks, setMarks] = useState<Record<number, string>>(
    Object.fromEntries(
      sheet.records.map((r) => [r.student_id, r.status ?? ""]),
    ),
  );
  const markAll = (value: string) =>
    setMarks(
      Object.fromEntries(sheet.records.map((r) => [r.student_id, value])),
    );
  const go = (date: string) => router.push(`?date=${date}`);
  const total = sheet.records.length;
  const counts = Object.fromEntries(
    STATUSES.map((s) => [
      s.value,
      sheet.records.filter((r) => marks[r.student_id] === s.value).length,
    ]),
  );
  const unmarked = sheet.records.filter((r) => !marks[r.student_id]).length;
  const prev = shift(sheet.date, -1);
  const next = shift(sheet.date, 1);

  return (
    <form onSubmit={(e) => void save(e)} className="space-y-4">
      <div className="flex flex-wrap items-end gap-3 rounded-2xl bg-card p-4 shadow-card ring-1 ring-line">
        <div className="flex items-end gap-1.5">
          <button
            type="button"
            onClick={() => go(prev)}
            disabled={prev < DATE_MIN}
            aria-label="Previous day"
            className={ghost}
          >
            ‹
          </button>
          <label className="text-sm">
            <span className="mb-1 block text-xs font-medium text-ink-3">
              Date
            </span>
            <input
              type="date"
              name="date"
              required
              min={DATE_MIN}
              max={DATE_MAX}
              defaultValue={sheet.date}
              onChange={(e) => e.target.value && go(e.target.value)}
              className={inputClass}
            />
          </label>
          <button
            type="button"
            onClick={() => go(next)}
            disabled={next > DATE_MAX}
            aria-label="Next day"
            className={ghost}
          >
            ›
          </button>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => markAll("present")}
            className={ghost}
          >
            <span
              aria-hidden
              className="mr-1.5 inline-block size-2 rounded-full bg-success"
            />
            Mark all present
          </button>
          <button
            type="button"
            onClick={() => markAll("absent")}
            className={ghost}
          >
            <span
              aria-hidden
              className="mr-1.5 inline-block size-2 rounded-full bg-danger"
            />
            Mark all absent
          </button>
        </div>
      </div>

      <section
        aria-label="Students"
        className="overflow-clip rounded-2xl bg-card shadow-card ring-1 ring-line"
      >
        <header
          className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-5 py-3 text-sm"
          aria-live="polite"
        >
          {STATUSES.map((s) => (
            <span
              key={s.value}
              className="inline-flex items-center gap-1.5 text-ink-2"
            >
              <span aria-hidden className={`size-2 rounded-full ${s.dot}`} />
              {s.label}{" "}
              <span className="font-semibold tabular-nums text-ink">
                {counts[s.value]}
              </span>
            </span>
          ))}
          <span
            className={`inline-flex items-center gap-1.5 ${unmarked ? "font-medium text-warning" : "text-ink-3"}`}
          >
            {unmarked
              ? `${unmarked} of ${total} not marked`
              : `All ${total} marked`}
          </span>
        </header>
        {total ? (
          <ol className="divide-y divide-line">
            {sheet.records.map((r, i) => (
              // Each student is a labelled radio group ("Attendance for <name>"), and the
              // chips show a focus ring for keyboard users. not in legacy
              <li key={r.student_id}>
                <fieldset className="flex flex-wrap items-center justify-between gap-3 px-5 py-2.5">
                  <legend className="sr-only">
                    Attendance for {r.name}
                    {r.roll_no ? `, roll ${r.roll_no}` : ""}
                  </legend>
                  <span
                    className="flex min-w-0 items-center gap-3 text-sm"
                    aria-hidden
                  >
                    <span className="w-8 shrink-0 text-right text-xs tabular-nums text-ink-3">
                      {r.roll_no ?? i + 1}
                    </span>
                    <span className="truncate font-medium text-ink">
                      {r.name}
                    </span>
                  </span>
                  <span
                    role="radiogroup"
                    aria-label={`Attendance for ${r.name}`}
                    className="flex gap-1"
                  >
                    {STATUSES.map((s) => (
                      <label
                        key={s.value}
                        title={s.label}
                        className={`cursor-pointer select-none rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink-2 ring-1 ring-inset ring-line transition not-has-checked:hover:bg-primary-light has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary ${s.on}`}
                      >
                        <input
                          type="radio"
                          className="sr-only"
                          name={`status[${r.student_id}]`}
                          value={s.value}
                          checked={marks[r.student_id] === s.value}
                          onChange={() =>
                            setMarks((m) => ({ ...m, [r.student_id]: s.value }))
                          }
                        />
                        <span aria-hidden className="sm:hidden">
                          {s.short}
                        </span>
                        <span className="max-sm:sr-only">{s.label}</span>
                      </label>
                    ))}
                  </span>
                </fieldset>
              </li>
            ))}
          </ol>
        ) : (
          <p className="px-6 py-14 text-center text-sm text-ink-3">
            No students in this class yet.
          </p>
        )}
        <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-line bg-card px-5 py-3 shadow-[0_-4px_12px_-8px_rgb(0_0_0/0.15)] lg:sticky lg:bottom-0">
          <div className="mr-auto min-w-0">
            <FormMessage state={state} />
          </div>
          <span className="text-xs text-ink-3">
            {total - unmarked} of {total} marked
          </span>
          <button type="submit" disabled={pending} className={buttonClass}>
            {pending ? "Saving…" : "Save attendance"}
          </button>
        </footer>
      </section>
    </form>
  );
}
