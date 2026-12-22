"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { EmptyState, Panel, StatusPill, heroPrimary } from "@/components/kit";
import {
  ModalButton,
  useCloseOnSuccess,
  useModalClose,
} from "@/components/kit-dialog";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { deleteBranch, saveBranch, toggleBranch } from "@/lib/branch-actions";
import { L } from "@/lib/input-limits";
import type { Branch, BranchUnassigned } from "@/lib/super-api";
import { DEFAULT_GRADES, gradeOrder, gradeSpan } from "@/lib/grades";
import { UiIcon } from "@/components/ui-icon";
import { LoginAsButton } from "@/components/login-as-button";

const count = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;
const smallBtn =
  "rounded-lg px-2.5 py-1 text-xs font-medium ring-1 ring-line transition";
/** Card accents, picked by position so neighbours differ. */
const ACCENTS = [
  "#7c3aed",
  "#2563eb",
  "#059669",
  "#d97706",
  "#db2777",
  "#0891b2",
];
const NOT_HERE =
  "Branches are added by the institution's admin. From here you can edit them, switch them off, delete them and change the branch limit.";
const day = (iso: string) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));

/**
 * not in legacy: an institution's branches within its `max_branches` cap.
 * `schoolId` null is the institution admin's own page; a number is a school
 * opened by super, accounts or sales (its Branches tab).
 * 2026-11-29: one card per branch with its people by role, managers and classes.
 */
export function BranchManager({
  schoolId,
  max,
  branches,
  unassigned,
  loginAs = false,
  canAdd = false,
  canDelete = false,
  gradeOptions = DEFAULT_GRADES,
  onChanged,
}: {
  schoolId: number | null;
  /** not in legacy (2026-12-22): the institution's grades, to choose a branch's from. */
  gradeOptions?: string[];
  max: number;
  branches: Branch[];
  unassigned?: BranchUnassigned;
  loginAs?: boolean;
  /** not in legacy (2026-12-22): only the institution admin adds branches. */
  canAdd?: boolean;
  /** not in legacy (2026-12-05): only the Super Admin deletes branches. */
  canDelete?: boolean;
  onChanged?: () => void;
}) {
  const full = branches.length >= max;
  const own = schoolId === null;
  const totalStudents = branches.reduce(
    (n, b) => n + (b.students_count ?? 0),
    0,
  );
  const add = !canAdd ? null : (
    <ModalButton
      label="+ Add branch"
      title="Add branch"
      description="A campus or centre with its own manager, teachers and classes."
      className={heroPrimary}
    >
      <BranchForm
        schoolId={schoolId}
        branch={null}
        gradeOptions={gradeOptions}
        onChanged={onChanged}
      />
    </ModalButton>
  );
  return (
    <div className="@container space-y-5">
      {!own && (
        <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-card px-5 py-4 ring-1 ring-line">
          <div className="min-w-48 flex-1">
            <p className="flex items-baseline justify-between gap-2 text-sm">
              <span className="font-medium text-ink">
                {branches.length} of {max} {max === 1 ? "branch" : "branches"}{" "}
                used
              </span>
              <span
                className={`text-xs ${full ? "font-medium text-warning" : "text-ink-3"}`}
              >
                {full
                  ? "Limit reached"
                  : `${max - branches.length} more allowed`}
              </span>
            </p>
            <div
              role="progressbar"
              aria-label="Branches used"
              aria-valuenow={branches.length}
              aria-valuemin={0}
              aria-valuemax={max}
              className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line/70"
            >
              <div
                className={`h-full rounded-full ${full ? "bg-warning" : "bg-primary-dark"}`}
                style={{
                  width: `${max > 0 ? Math.min(100, (branches.length / max) * 100) : 0}%`,
                }}
              />
            </div>
          </div>
          {!full && add}
        </div>
      )}
      {!canAdd && (
        <p className="rounded-2xl bg-card px-5 py-3 text-sm text-ink-2 ring-1 ring-line">
          {NOT_HERE}
        </p>
      )}

      {own &&
        unassigned &&
        (unassigned.users > 0 || unassigned.classes > 0) && (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-warning/10 px-5 py-3.5 text-sm ring-1 ring-warning/25">
            <UiIcon icon="📍" className="size-5 shrink-0 text-warning" />
            <p className="min-w-0 flex-1 text-ink-2">
              <strong className="font-semibold text-ink">
                Not in any branch:
              </strong>{" "}
              {[
                unassigned.users && count(unassigned.users, "person", "people"),
                unassigned.classes &&
                  count(unassigned.classes, "class", "classes"),
              ]
                .filter(Boolean)
                .join(" and ")}
              . They belong to the whole institution until you assign a branch.
            </p>
            {unassigned.classes > 0 && (
              <Link
                href="/app/classes?branch=none"
                className="text-sm font-semibold text-ink hover:underline"
              >
                Review classes →
              </Link>
            )}
            {unassigned.users > 0 && (
              <Link
                href="/app/students"
                className="text-sm font-semibold text-ink hover:underline"
              >
                Review people →
              </Link>
            )}
          </div>
        )}

      {branches.length ? (
        <ul className="grid gap-5 @2xl:grid-cols-2 @6xl:grid-cols-3">
          {branches.map((b, i) => (
            <BranchCard
              key={b.id}
              schoolId={schoolId}
              branch={b}
              accent={ACCENTS[i % ACCENTS.length]}
              totalStudents={totalStudents}
              loginAs={loginAs}
              canDelete={canDelete}
              gradeOptions={gradeOptions}
              onChanged={onChanged}
            />
          ))}
          {!full && canAdd && (
            <li className="grid min-h-48 place-items-center rounded-2xl border-2 border-dashed border-line p-6 text-center">
              <div className="space-y-3">
                <p className="text-sm text-ink-3">
                  {max - branches.length} more{" "}
                  {max - branches.length === 1 ? "branch" : "branches"} allowed
                  on this plan
                </p>
                {add}
              </div>
            </li>
          )}
        </ul>
      ) : (
        <Panel>
          <EmptyState
            icon="🏬"
            title="No branches yet"
            hint={
              canAdd
                ? "Add the first campus or centre. Each one gets its own manager, teachers and classes."
                : NOT_HERE
            }
            action={!full && add}
          />
        </Panel>
      )}
      {full && (
        <p className="text-xs text-ink-3">
          {own
            ? "The branch limit is reached. Ask the Bodhira team to raise it."
            : "The branch limit is reached. Raise it in Settings to let the institution add more."}
        </p>
      )}
    </div>
  );
}

function BranchCard({
  schoolId,
  branch: b,
  accent,
  totalStudents,
  loginAs,
  canDelete,
  gradeOptions,
  onChanged,
}: {
  schoolId: number | null;
  gradeOptions: string[];
  branch: Branch;
  accent: string;
  totalStudents: number;
  loginAs: boolean;
  canDelete: boolean;
  onChanged?: () => void;
}) {
  const [state, remove, pending] = useActionState(
    () => deleteBranch(schoolId, b.id),
    undefined,
  );
  // The admin's branches page loads in the browser, so a Server Action's refresh() doesn't update it: it passes `onChanged`.
  useEffect(() => {
    if (state?.ok) onChanged?.();
  }, [state, onChanged]);
  const active = b.status === "active";
  const own = schoolId === null;
  const detailed = b.students_count !== undefined;
  const [students, teachers, parents] = [
    b.students_count ?? 0,
    b.teachers_count ?? 0,
    b.parents_count ?? 0,
  ];
  const share = totalStudents
    ? Math.round((students / totalStudents) * 100)
    : 0;
  const place = [b.address, b.city, b.state].filter(Boolean).join(", ");
  return (
    <li
      className={`flex flex-col overflow-hidden rounded-2xl bg-card ring-1 ring-line ${active ? "" : "opacity-75"}`}
    >
      <div className="h-1" style={{ background: accent }} aria-hidden />
      <div className="flex items-start gap-3 px-5 pt-4">
        <span
          aria-hidden
          className="grid size-11 shrink-0 place-items-center rounded-xl text-base font-semibold"
          style={{
            background: `color-mix(in srgb, ${accent} 12%, var(--card))`,
            color: accent,
          }}
        >
          {(b.code || b.name).slice(0, 2).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2">
            <span className="truncate text-[15px] font-semibold text-ink">
              {b.name}
            </span>
            {b.code && (
              <span className="rounded-md bg-page px-1.5 py-0.5 font-mono text-[11px] text-ink-2 ring-1 ring-inset ring-line">
                {b.code}
              </span>
            )}
          </p>
          <p className="mt-0.5 flex items-center gap-1 truncate text-[13px] text-ink-3">
            <UiIcon icon="📍" className="size-3.5 shrink-0" />
            {place || "No location added"}
          </p>
          <p className="mt-0.5 text-[13px] text-ink-2">
            <span className="text-ink-3">Grades:</span>{" "}
            <span className="font-medium">
              {b.grades?.length ? gradeSpan(b.grades) : "All grades"}
            </span>
          </p>
        </div>
        <StatusPill tone={active ? "success" : "neutral"}>
          {active ? "Active" : "Inactive"}
        </StatusPill>
      </div>

      {detailed ? (
        <dl className="mx-5 mt-4 grid grid-cols-4 divide-x divide-line rounded-xl bg-page ring-1 ring-line">
          {[
            ["Students", students],
            ["Teachers", teachers],
            ["Parents", parents],
            ["Classes", b.classes_count ?? 0],
          ].map(([label, v]) => (
            <div key={label} className="px-2 py-2.5 text-center">
              <dd className="text-lg font-semibold tabular-nums text-ink">
                {Number(v).toLocaleString("en-IN")}
              </dd>
              <dt className="text-[11px] text-ink-3">{label}</dt>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mx-5 mt-3 flex gap-3 text-xs text-ink-3">
          <span>{count(b.users_count ?? 0, "user")}</span>
          <span>{count(b.classes_count ?? 0, "class", "classes")}</span>
        </p>
      )}

      {detailed && (
        <div className="mx-5 mt-4 space-y-1.5 text-xs">
          <p className="flex justify-between text-ink-2">
            <span>Share of students</span>
            <span className="font-medium tabular-nums text-ink">{share}%</span>
          </p>
          <div className="h-1.5 overflow-hidden rounded-full bg-line/70">
            <div
              className="h-full rounded-full"
              style={{ width: `${share}%`, background: accent }}
            />
          </div>
          <p className="text-ink-3">
            {teachers
              ? `${Math.round(students / teachers)} students per teacher`
              : students
                ? "No teachers yet"
                : "No students yet"}
          </p>
        </div>
      )}

      {b.managers && (
        <div className="mx-5 mt-4 border-t border-line pt-3">
          <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-ink-3">
            Branch {b.managers.length > 1 ? "managers" : "manager"}
          </p>
          {b.managers.length ? (
            <ul className="space-y-2">
              {b.managers.map((m) => (
                <li key={m.id} className="flex items-center gap-2.5">
                  <span
                    aria-hidden
                    className="grid size-8 shrink-0 place-items-center rounded-full text-[11px] font-semibold"
                    style={{
                      background: `color-mix(in srgb, ${accent} 14%, var(--card))`,
                      color: accent,
                    }}
                  >
                    {m.name
                      .split(/\s+/)
                      .map((w) => w[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/app/admins/${m.id}`}
                      className="block truncate text-sm font-medium text-ink hover:underline"
                    >
                      {m.name}
                    </Link>
                    <p className="truncate text-xs text-ink-3">
                      {m.last_login_at
                        ? `Last sign-in ${day(m.last_login_at)}`
                        : "Never signed in"}
                      {m.status !== "active" && " · inactive"}
                    </p>
                  </div>
                  {/* not in legacy (2026-11-29): when a super admin has allowed it for this institution. */}
                  {own && loginAs && m.status === "active" && (
                    <LoginAsButton
                      id={m.id}
                      name={m.name}
                      back="/app/branches"
                    />
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center justify-between gap-2 rounded-lg bg-warning/10 px-3 py-2 text-xs text-ink-2">
              <span>No manager yet</span>
              {own && (
                <Link
                  href="/app/admins/new?role=branch_manager"
                  className="font-semibold text-ink hover:underline"
                >
                  Add one →
                </Link>
              )}
            </p>
          )}
        </div>
      )}

      {state && !state.ok && (
        <p role="alert" className="mx-5 mt-3 text-xs font-medium text-danger">
          {state.message}
        </p>
      )}
      <div aria-hidden className="min-h-4 flex-1" />
      <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3">
        {own && (
          <Link
            href={`/app/classes?branch=${b.id}`}
            className="mr-auto text-sm font-medium text-primary-dark hover:underline"
          >
            View classes →
          </Link>
        )}
        <ModalButton
          label="Edit"
          title={`Edit ${b.name}`}
          description="Name, code, location and the grades taught here."
          className={`${smallBtn} text-ink hover:bg-primary-light`}
        >
          <BranchForm
            schoolId={schoolId}
            branch={b}
            gradeOptions={gradeOptions}
            onChanged={onChanged}
          />
        </ModalButton>
        <form
          action={async () => {
            await toggleBranch(schoolId, b.id);
            onChanged?.();
          }}
        >
          <button
            className={`${smallBtn} text-ink-2 hover:bg-primary-light hover:text-ink`}
          >
            {active ? "Deactivate" : "Activate"}
          </button>
        </form>
        {canDelete && (
          <form
            action={remove}
            onSubmit={(e) => {
              if (!confirm(`Delete ${b.name}?`)) e.preventDefault();
            }}
          >
            <button
              disabled={pending}
              className={`${smallBtn} text-danger hover:bg-danger-light`}
            >
              Delete
            </button>
          </form>
        )}
      </div>
    </li>
  );
}

/** Add or edit form; lives in a ModalButton and closes once saved. */
function BranchForm({
  schoolId,
  branch,
  gradeOptions,
  onChanged,
}: {
  schoolId: number | null;
  branch: Branch | null;
  gradeOptions: string[];
  onChanged?: () => void;
}) {
  const [state, action, pending] = useActionState(
    saveBranch.bind(null, schoolId, branch?.id ?? null),
    undefined,
  );
  useCloseOnSuccess(state);
  useEffect(() => {
    if (state?.ok) onChanged?.();
  }, [state, onChanged]);
  const close = useModalClose();
  const e = state?.errors ?? {};
  const v = { ...branch, ...(state?.ok ? undefined : state?.values) } as Record<
    string,
    string | null | undefined
  >;
  return (
    <form
      action={action}
      className="space-y-4"
      key={`f-${JSON.stringify(state?.values ?? null)}`}
    >
      <Field label="Name" error={e.name}>
        <input
          name="name"
          required
          autoFocus
          maxLength={L.name}
          defaultValue={v.name ?? ""}
          placeholder="e.g. North Campus"
          className={inputClass}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Code" error={e.code}>
          <input
            name="code"
            maxLength={20}
            defaultValue={v.code ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="City" error={e.city}>
          <input
            name="city"
            maxLength={80}
            defaultValue={v.city ?? ""}
            className={inputClass}
          />
        </Field>
        <Field label="State" error={e.state}>
          <input
            name="state"
            maxLength={80}
            defaultValue={v.state ?? ""}
            className={inputClass}
          />
        </Field>
      </div>
      <Field label="Address" error={e.address}>
        <input
          name="address"
          maxLength={255}
          defaultValue={v.address ?? ""}
          className={inputClass}
        />
      </Field>
      <GradePicker
        options={gradeOptions}
        chosen={branch?.grades ?? []}
        error={e.grades}
      />
      {state?.ok === false && <FormMessage state={state} />}
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        {close && (
          <button
            type="button"
            onClick={close}
            className={secondaryButtonClass}
          >
            Cancel
          </button>
        )}
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Saving…" : branch ? "Save" : "Add branch"}
        </button>
      </div>
    </form>
  );
}

/**
 * not in legacy (2026-12-22): the grades a branch teaches, e.g. only 6 to 10. None
 * ticked means all of the institution's grades. Classes of other grades can't be made in it.
 */
function GradePicker({
  options,
  chosen,
  error,
}: {
  options: string[];
  chosen: string[];
  error?: string[];
}) {
  const all = [...new Set([...options, ...chosen])].sort(gradeOrder);
  const [on, setOn] = useState(
    () => new Set(chosen.map((g) => g.toLowerCase())),
  );
  const flip = (g: string) =>
    setOn((s) => {
      const n = new Set(s);
      if (n.has(g.toLowerCase())) n.delete(g.toLowerCase());
      else n.add(g.toLowerCase());
      return n;
    });
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-ink">
        Grades taught here
      </legend>
      <input type="hidden" name="grades_shown" value="1" />
      <div className="flex flex-wrap gap-1.5">
        {all.map((g) => {
          const ticked = on.has(g.toLowerCase());
          return (
            <label
              key={g}
              className={`inline-flex min-w-10 cursor-pointer items-center justify-center rounded-lg px-3 py-1.5 text-sm font-medium ring-1 ring-inset transition ${ticked ? "bg-primary-dark text-white ring-primary-dark" : "bg-card text-ink ring-line hover:bg-page"}`}
            >
              <input
                type="checkbox"
                name="grades"
                value={g}
                checked={ticked}
                onChange={() => flip(g)}
                className="sr-only"
              />
              {g}
            </label>
          );
        })}
      </div>
      <p className="text-xs text-ink-3">
        {on.size
          ? `Only Grade ${gradeSpan(all.filter((g) => on.has(g.toLowerCase())))} can have classes in this branch.`
          : "None ticked: the branch teaches every grade."}
      </p>
      {error?.[0] && <p className="text-xs text-danger">{error[0]}</p>}
    </fieldset>
  );
}
