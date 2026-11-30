"use client";

import { Select } from "@/components/select";
import Link from "next/link";
import { useActionState, useEffect, useState, type ReactNode } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import {
  EmptyState,
  StatusPill,
  rowClass,
  rowLinkClass,
} from "@/components/kit";
import {
  ModalButton,
  useCloseOnSuccess,
  useModalClose,
} from "@/components/kit-dialog";
import { startChat } from "@/lib/inbox-actions";
import { BrowserApiError, browserApi } from "@/lib/browser-api";
import { addStudent, updateStudent } from "@/lib/teacher-actions";
import type { FormState } from "@/lib/action-result";
import { NewPasswordInput } from "@/components/new-password-input";
import {
  DOB_MIN,
  FILE,
  L,
  PHONE_HINT,
  digitsOnly,
  dobMax,
  emailProps,
  nameProps,
  phoneProps,
} from "@/lib/input-limits";
import { checkImage } from "@/lib/shrink-image";

export type RosterStudent = {
  id: number;
  public_id?: string;
  name: string;
  username: string | null;
  email: string | null;
  phone: string | null;
  gender: string | null;
  dob: string | null;
  status: string;
  roll_no: string | null;
  /** Resolved image URL (null: show the initial). */
  avatar?: string | null;
};

const STATUS_TONE: Record<
  string,
  "success" | "warning" | "neutral" | "danger"
> = { active: "success", on_hold: "warning", blocked: "danger" };
const STATUS_LABEL: Record<string, string> = {
  active: "Active",
  on_hold: "On hold",
  blocked: "Blocked",
};

/** Shared fields for add/edit (legacy storeStudent / updateStudent). */
function StudentFields({
  state,
  student,
}: {
  state: FormState;
  student?: RosterStudent;
}) {
  const e = state?.errors ?? {};
  const v = state?.ok === false ? (state.values ?? {}) : {};
  const val = (k: keyof RosterStudent) =>
    v[k] ?? (student?.[k] as string | null | undefined) ?? "";
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <Field label="Full name" error={e.name}>
          <input
            name="name"
            {...nameProps(L.nameLong)}
            defaultValue={val("name")}
            className={inputClass}
          />
        </Field>
        <Field label="Roll no." error={e.roll_no}>
          <input
            name="roll_no"
            maxLength={L.rollNo}
            defaultValue={val("roll_no")}
            className={inputClass}
          />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Email (optional)" error={e.email}>
          <input
            name="email"
            {...emailProps(L.emailRoster)}
            autoComplete="off"
            defaultValue={val("email")}
            className={inputClass}
          />
        </Field>
        <Field label="Phone (optional)" error={e.phone} hint={PHONE_HINT}>
          <input
            name="phone"
            {...phoneProps()}
            onInput={digitsOnly}
            autoComplete="off"
            defaultValue={val("phone")}
            className={inputClass}
          />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Date of birth" error={e.dob}>
          <input
            name="dob"
            type="date"
            min={DOB_MIN}
            max={dobMax()}
            defaultValue={val("dob")}
            className={inputClass}
          />
        </Field>
        <Field label="Gender" error={e.gender}>
          <Select
            name="gender"
            defaultValue={val("gender")}
            className={inputClass}
          >
            <option value="">—</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </Select>
        </Field>
        <Field
          label={student ? "New password" : "Password"}
          error={e.password}
          hint={student ? "Leave blank to keep." : "Optional."}
        >
          <NewPasswordInput name="password" className={inputClass} />
        </Field>
      </div>
      <Field label="Photo (optional)" error={e.avatar}>
        <input
          name="avatar"
          type="file"
          accept={FILE.avatar.accept}
          onChange={checkImage(FILE.avatar)}
          className="block w-full text-sm text-ink-2 file:mr-3 file:rounded-lg file:border-0 file:bg-primary-light file:px-3 file:py-1.5 file:text-sm file:text-brand"
        />
      </Field>
    </>
  );
}

/** The add-student form for the modal. It stays open on success: the message carries the new login username. */
function AddStudentForm({
  classId,
  onChanged,
}: {
  classId: number;
  onChanged: () => void;
}) {
  const [state, action, pending] = useActionState(
    addStudent.bind(null, classId),
    undefined,
  );
  const close = useModalClose();
  // The class page loads in the browser: a Server Action's refresh() no longer updates it.
  useEffect(() => {
    if (state?.ok) onChanged();
  }, [state, onChanged]);
  if (state?.ok)
    return (
      <div className="space-y-4">
        <FormMessage state={state} />
        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <button
            type="button"
            onClick={() => close?.()}
            className={buttonClass}
          >
            Done
          </button>
        </div>
      </div>
    );
  return (
    <form
      action={action}
      className="space-y-4"
      key={`edit-${JSON.stringify(state?.values)}`}
    >
      <StudentFields state={state} />
      <p className="text-xs text-ink-3">
        A school login username is created automatically.
      </p>
      <FormMessage state={state} />
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <button
          type="button"
          onClick={() => close?.()}
          className={secondaryButtonClass}
        >
          Cancel
        </button>
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Adding…" : "Add student"}
        </button>
      </div>
    </form>
  );
}

export function AddStudentButton({
  classId,
  className,
  onChanged,
}: {
  classId: number;
  className: string;
  onChanged: () => void;
}) {
  return (
    <ModalButton
      label="+ Add student"
      title="Add a student"
      description="Creates the student's account and puts them in this class."
      className={className}
      size="lg"
    >
      <AddStudentForm classId={classId} onChanged={onChanged} />
    </ModalButton>
  );
}

const SORTS = [
  ["name", "Name"],
  ["roll", "Roll no."],
] as const;

/** Roster with client-side search and sort (legacy class.blade.php: name or roll no; name A-Z or roll no). */
export function RosterList({
  classId,
  students,
  action,
  onChanged,
}: {
  classId: number;
  students: RosterStudent[];
  action?: ReactNode;
  onChanged: () => void;
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"name" | "roll">("name");
  const q = query.trim().toLowerCase();
  const shown = students
    .filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        (s.roll_no ?? "").toLowerCase().includes(q),
    )
    .sort((a, b) =>
      sort === "roll"
        ? (a.roll_no ?? "").localeCompare(b.roll_no ?? "", undefined, {
            numeric: true,
          }) || a.name.localeCompare(b.name)
        : a.name.localeCompare(b.name),
    );
  return (
    <section
      aria-labelledby="roster-title"
      className="overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div className="min-w-0">
          <h2 id="roster-title" className="text-base font-semibold text-ink">
            Students
          </h2>
          <p className="text-xs text-ink-3">
            {q
              ? `${shown.length} of ${students.length} shown`
              : `${students.length} ${students.length === 1 ? "student" : "students"} · open one for their progress`}
          </p>
        </div>
        {action}
      </header>
      {students.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-line bg-page/40 px-5 py-3">
          <label className="relative min-w-48 flex-1">
            <span className="sr-only">Search students</span>
            <svg
              aria-hidden
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3"
            >
              <path d="M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12Zm4.5-1.5L17 17" />
            </svg>
            <input
              type="search"
              maxLength={L.search}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or roll no…"
              className={`${inputClass} pl-9`}
            />
          </label>
          <div
            role="group"
            aria-label="Sort students"
            className="flex rounded-lg bg-page p-0.5 ring-1 ring-inset ring-line"
          >
            {SORTS.map(([k, label]) => (
              <button
                key={k}
                type="button"
                aria-pressed={sort === k}
                onClick={() => setSort(k)}
                className={`rounded-md px-2.5 py-1 text-[13px] font-medium transition ${sort === k ? "bg-card text-ink shadow-xs ring-1 ring-line" : "text-ink-2 hover:text-ink"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      {shown.length ? (
        <ul className="divide-y divide-line">
          {shown.map((s) => (
            <RosterRow
              key={s.id}
              classId={classId}
              student={s}
              onChanged={onChanged}
            />
          ))}
        </ul>
      ) : (
        <EmptyState
          icon="🧑‍🎓"
          title={
            students.length
              ? "No students match your search"
              : "No students in this class yet"
          }
          hint={
            students.length
              ? "Try a different name or roll number."
              : "Add the first student to start the roster."
          }
        />
      )}
    </section>
  );
}

function EditStudentForm({
  classId,
  student,
  onChanged,
}: {
  classId: number;
  student: RosterStudent;
  onChanged: () => void;
}) {
  const [state, action, pending] = useActionState(
    updateStudent.bind(null, classId, student.id),
    undefined,
  );
  const close = useModalClose();
  useCloseOnSuccess(state);
  useEffect(() => {
    if (state?.ok) onChanged();
  }, [state, onChanged]);
  return (
    <form
      action={action}
      className="space-y-4"
      key={`${state?.ok}-${JSON.stringify(state?.values)}`}
    >
      <StudentFields state={state} student={student} />
      <FormMessage state={state} />
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <button
          type="button"
          onClick={() => close?.()}
          className={secondaryButtonClass}
        >
          Cancel
        </button>
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}

const mini =
  "rounded-md bg-card px-2 py-1 text-xs font-medium text-ink-2 ring-1 ring-inset ring-line transition hover:bg-primary-light hover:text-ink";

export function RosterRow({
  classId,
  student,
  onChanged,
}: {
  classId: number;
  student: RosterStudent;
  onChanged: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  // Plain JSON writes go straight to the API from the browser (2026-11-30), then the class reloads.
  const write = async (method: string, path: string, body?: unknown) => {
    setError(null);
    try {
      await browserApi(
        `/teacher/classes/${classId}/students/${student.id}${path}`,
        { method, body },
      );
      onChanged();
    } catch (e) {
      setError(
        e instanceof BrowserApiError
          ? e.message
          : "Something went wrong. Try again.",
      );
    }
  };
  return (
    <li className={`${rowClass} flex-wrap items-center py-3`}>
      <span className="flex min-w-0 flex-1 basis-40 items-center gap-3">
        {student.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={student.avatar}
            alt=""
            className="size-10 shrink-0 rounded-full object-cover ring-1 ring-line"
          />
        ) : (
          <span
            aria-hidden
            className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-light font-semibold text-brand ring-1 ring-line"
          >
            {student.name.charAt(0).toUpperCase()}
          </span>
        )}
        <span className="min-w-0">
          <Link
            href={`/app/students/${student.public_id ?? student.id}`}
            className={rowLinkClass}
          >
            {student.name}
          </Link>
          <span className="block truncate text-xs text-ink-3">
            <span className="tabular-nums">Roll {student.roll_no ?? "—"}</span>
            {(student.username ?? student.email ?? student.phone) && (
              <> · {student.username ?? student.email ?? student.phone}</>
            )}
          </span>
        </span>
      </span>
      <StatusPill tone={STATUS_TONE[student.status] ?? "neutral"}>
        {STATUS_LABEL[student.status] ?? student.status}
      </StatusPill>
      <span className="relative z-10 flex flex-wrap items-center gap-1.5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void write("PATCH", "/status", {
              status: new FormData(e.currentTarget).get("status"),
            });
          }}
          className="flex items-center gap-1"
        >
          <label className="sr-only" htmlFor={`status-${student.id}`}>
            Status
          </label>
          <Select
            id={`status-${student.id}`}
            name="status"
            defaultValue={student.status}
            className="rounded-md border border-line bg-card px-2 py-1 text-xs"
          >
            <option value="active">Active</option>
            <option value="on_hold">On hold</option>
            <option value="blocked">Blocked</option>
          </Select>
          <button className={mini}>Set</button>
        </form>
        <form action={startChat.bind(null, "with-parent", student.id)}>
          <button className={mini} title="Chat with this student's parent">
            Chat parent
          </button>
        </form>
        <ModalButton
          label="Edit"
          title={`Edit ${student.name}`}
          description="Update the student's details or set a new password."
          className={mini}
          size="lg"
        >
          <EditStudentForm
            classId={classId}
            student={student}
            onChanged={onChanged}
          />
        </ModalButton>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (
              confirm(
                `Delete ${student.name}'s account? This removes their progress too.`,
              )
            )
              void write("DELETE", "");
          }}
        >
          <button className="rounded-md px-2 py-1 text-xs font-medium text-danger ring-1 ring-inset ring-danger/30 transition hover:bg-danger-light">
            Remove
          </button>
        </form>
      </span>
      {error && (
        <p role="alert" className="basis-full text-xs text-danger">
          {error}
        </p>
      )}
    </li>
  );
}
