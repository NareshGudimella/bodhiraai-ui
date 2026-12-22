"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { StatusPill, heroPrimary, heroSecondary } from "@/components/kit";
import { rowsFromCsv, toCsvLine } from "@/lib/csv";
import { CopyLink } from "../../people/invite";
import {
  checkImport,
  runImport,
  type CheckResult,
  type ImportRow,
  type RunResult,
} from "@/lib/import-actions";

const COLUMNS: [string, string, string][] = [
  ["name", "Required", "Student's full name"],
  ["grade", "Required", "Grade, e.g. 9"],
  ["section", "Optional", "Section, e.g. A: puts the student in that class"],
  ["academic_year", "Optional", "e.g. 2026-27 (blank: the current year)"],
  ["roll_no", "Optional", "Roll number in the class"],
  ["branch", "Optional", "Branch name or code (admins)"],
  ["email", "Optional", "Student email (unique)"],
  ["phone", "Optional", "Student phone, 10 digits (unique)"],
  ["username", "Optional", "Blank: generated"],
  [
    "password",
    "Optional",
    "Blank: an invite link (or a generated password, see below)",
  ],
  ["gender", "Optional", "male, female or other"],
  ["dob", "Optional", "2012-05-31 or 31/05/2012"],
  ["parent_name", "With parent", "Parent's full name"],
  ["parent_phone", "With parent", "10 digits (or parent_email)"],
  ["parent_email", "With parent", "An existing parent's email links them"],
  ["parent_relation", "Optional", "mother, father, guardian, …"],
  ["parent_password", "Optional", "Blank: generated for new parents"],
];
const FIELD_LABEL = Object.fromEntries(
  COLUMNS.map(([k]) => [k, k.replace(/_/g, " ")]),
);

const download = (name: string, lines: string[]) => {
  const url = URL.createObjectURL(
    new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" }),
  );
  const a = Object.assign(document.createElement("a"), {
    href: url,
    download: name,
  });
  a.click();
  URL.revokeObjectURL(url);
};

type Step = "upload" | "review" | "done";

/** not in legacy (2026-11-29): upload a CSV, review every row, import the valid ones, download the logins. */
export function ImportWizard({
  manager,
  branches,
  classes,
  fixed,
  onImported,
}: {
  manager: boolean;
  /**
   * not in legacy (2026-12-22): uploading into one section. These columns are filled in
   * for every row (and left out of the template), so the file holds only the students.
   */
  fixed?: Record<string, string>;
  branches: { name: string; code: string | null }[];
  classes: { label: string; year: string | null }[];
  onImported?: () => void;
}) {
  const [step, setStep] = useState<Step>("upload");
  const [file, setFile] = useState<string | null>(null);
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [notes, setNotes] = useState<string[]>([]);
  const [createClasses, setCreateClasses] = useState(false);
  // not in legacy (2026-12-05): rows without a password get an invite link (recommended) or a generated password.
  const [invite, setInvite] = useState(true);
  const [invited, setInvited] = useState(true); // what the finished import used
  const [check, setCheck] = useState<CheckResult | null>(null);
  const [result, setResult] = useState<RunResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [problemsOnly, setProblemsOnly] = useState(false);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  const columns = COLUMNS.filter(
    ([k]) => !(manager && k === "branch") && !(fixed && k in fixed),
  );
  const template = () => {
    const example: Record<string, string> = {
      name: "Asha Rao",
      grade: "9",
      section: "A",
      roll_no: "1",
      branch: manager ? "" : (branches[0]?.name ?? ""),
      gender: "female",
      dob: "31/05/2012",
      parent_name: "Ravi Rao",
      parent_phone: "9876543210",
      parent_relation: "father",
    };
    download(
      fixed?.grade
        ? `students-grade-${fixed.grade}-${fixed.section ?? ""}.csv`
        : "students-template.csv",
      [
        toCsvLine(columns.map(([k]) => k)),
        toCsvLine(columns.map(([k]) => example[k] ?? "")),
      ],
    );
  };

  const review = (rs: ImportRow[], create = createClasses) =>
    start(async () => {
      setError(null);
      const out = await checkImport(rs, create);
      if (!out.ok) return setError(out.message);
      setCheck(out.data);
      setStep("review");
    });

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setError(null);
    if (!/\.csv$/i.test(f.name))
      return setError(
        "Choose a .csv file. In Excel or Google Sheets: File → Save as / Download → CSV.",
      );
    if (f.size > 2_000_000) return setError("The file is larger than 2 MB.");
    const parsed = rowsFromCsv(await f.text());
    const missing = parsed.missing.filter((k) => !(fixed && k in fixed));
    if (missing.length)
      return setError(
        `The file needs these columns: ${missing.join(", ")}. Start from the template.`,
      );
    if (fixed) parsed.rows = parsed.rows.map((r) => ({ ...r, ...fixed }));
    if (!parsed.rows.length)
      return setError("The file has a header but no student rows.");
    if (parsed.rows.length > 500)
      return setError(
        `The file has ${parsed.rows.length} students; import up to 500 at a time.`,
      );
    setFile(f.name);
    setRows(parsed.rows);
    setNotes(
      parsed.unknown.length
        ? [`Ignored columns: ${parsed.unknown.join(", ")}.`]
        : [],
    );
    review(parsed.rows);
  };

  const run = () =>
    start(async () => {
      setError(null);
      const out = await runImport(rows, createClasses, invite);
      if (!out.ok) return setError(out.message);
      setResult(out.data);
      setInvited(invite);
      onImported?.(); // the page loads in the browser: refresh its seat and class counts
      setStep("done");
    });

  const logins = () => {
    if (!result) return;
    download("student-logins.csv", [
      toCsvLine([
        "row",
        "student",
        "username",
        "password",
        "invite link",
        "sign-in page",
        "class",
        "parent",
        "parent login",
        "parent password",
      ]),
      ...result.results
        .filter((r) => r.ok)
        .map((r) =>
          toCsvLine([
            r.row,
            r.student?.name,
            r.student?.username,
            r.student?.password ??
              (r.student?.invite_url ? "(invited)" : "(as given)"),
            r.student?.invite_url ?? "",
            r.student?.login_url ?? "",
            r.student?.class,
            r.parent?.name,
            r.parent?.login,
            r.parent
              ? (r.parent.password ??
                (r.parent.created ? "(see first row)" : "(existing account)"))
              : "",
          ]),
        ),
    ]);
  };
  const errorsCsv = () => {
    if (!check) return;
    const bad = new Set(check.rows.filter((r) => !r.ok).map((r) => r.row));
    const keys = COLUMNS.map(([k]) => k);
    download("students-to-fix.csv", [
      toCsvLine([...keys, "problems"]),
      ...rows.flatMap((r, i) =>
        bad.has(i + 2)
          ? [
              toCsvLine([
                ...keys.map((k) => r[k] ?? ""),
                Object.entries(check.rows[i].errors)
                  .map(([f, m]) => `${FIELD_LABEL[f] ?? f}: ${m}`)
                  .join(" | "),
              ]),
            ]
          : [],
      ),
    ]);
  };

  const shown = useMemo(
    () =>
      check
        ? check.rows.filter((r) => !problemsOnly || !r.ok || r.warnings.length)
        : [],
    [check, problemsOnly],
  );
  const steps: [Step, string][] = [
    ["upload", "Upload"],
    ["review", "Review"],
    ["done", "Done"],
  ];

  return (
    <div className="space-y-5">
      <ol
        className="flex flex-wrap items-center gap-2 text-sm"
        aria-label="Steps"
      >
        {steps.map(([k, label], i) => {
          const at = steps.findIndex(([s]) => s === step);
          return (
            <li key={k} className="flex items-center gap-2">
              <span
                className={`grid size-7 place-items-center rounded-full text-xs font-semibold ${i < at ? "bg-success text-white" : i === at ? "bg-ink text-card" : "bg-page text-ink-3 ring-1 ring-line"}`}
              >
                {i < at ? "✓" : i + 1}
              </span>
              <span
                className={i === at ? "font-medium text-ink" : "text-ink-3"}
              >
                {label}
              </span>
              {i < steps.length - 1 && (
                <span aria-hidden className="mx-1 h-px w-8 bg-line" />
              )}
            </li>
          );
        })}
      </ol>

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-danger-light px-4 py-3 text-sm text-danger ring-1 ring-danger/25"
        >
          {error}
        </p>
      )}

      {step === "upload" && (
        <div className="grid gap-5 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <section className="space-y-4 rounded-2xl bg-card p-6 shadow-card ring-1 ring-line">
            <h2 className="text-base font-semibold text-ink">
              1. Prepare your file
            </h2>
            <p className="text-sm text-ink-2">
              Download the template, fill one student per row, then save it as
              CSV (Excel: File → Save as → CSV; Google Sheets: File → Download →
              CSV).
            </p>
            <button type="button" onClick={template} className={heroSecondary}>
              ⬇ Download template
            </button>
            <h2 className="pt-2 text-base font-semibold text-ink">
              2. Upload it
            </h2>
            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                void onFile(e.dataTransfer.files[0]);
              }}
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line bg-page px-6 py-10 text-center transition hover:border-primary/60"
            >
              <span aria-hidden className="text-3xl">
                📄
              </span>
              <span className="text-sm font-medium text-ink">
                {pending
                  ? "Checking…"
                  : "Drop your CSV here, or click to choose"}
              </span>
              <span className="text-xs text-ink-3">
                Up to 500 students · 2 MB
              </span>
              <input
                ref={input}
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                onChange={(e) => {
                  void onFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
                disabled={pending}
              />
            </label>
            <fieldset className="space-y-2 text-sm text-ink-2">
              <legend className="mb-1 font-medium text-ink">
                Students without a password
              </legend>
              {(
                [
                  [
                    true,
                    "Invite students (recommended)",
                    "Each gets a link to set their own password, sent by email or WhatsApp when possible. You can copy every link after the import.",
                  ],
                  [
                    false,
                    "Generate passwords",
                    "A password is generated for each and shown once after the import.",
                  ],
                ] as const
              ).map(([on, label, hint]) => (
                <label key={label} className="flex items-start gap-2">
                  <input
                    type="radio"
                    name="invite"
                    checked={invite === on}
                    onChange={() => setInvite(on)}
                    className="mt-1"
                  />
                  <span>
                    <b className="font-medium text-ink">{label}</b>
                    <span className="block text-xs text-ink-3">{hint}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            {!fixed && (
              <label className="flex items-start gap-2 text-sm text-ink-2">
                <input
                  type="checkbox"
                  checked={createClasses}
                  onChange={(e) => setCreateClasses(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  <b className="font-medium text-ink">
                    Create missing classes.
                  </b>{" "}
                  A grade and section that doesn&apos;t exist yet for that year
                  is created instead of being flagged.
                </span>
              </label>
            )}
          </section>
          <section className="rounded-2xl bg-card shadow-card ring-1 ring-line">
            <h2 className="border-b border-line px-6 py-4 text-base font-semibold text-ink">
              Columns
            </h2>
            <ul className="divide-y divide-line text-sm">
              {columns.map(([k, need, hint]) => (
                <li key={k} className="flex items-baseline gap-3 px-6 py-2">
                  <code className="w-36 shrink-0 font-mono text-xs text-ink">
                    {k}
                  </code>
                  <span className="min-w-0 flex-1 text-ink-2">{hint}</span>
                  <span
                    className={`shrink-0 text-[11px] font-medium ${need === "Required" ? "text-danger" : need === "With parent" ? "text-warning" : "text-ink-3"}`}
                  >
                    {need}
                  </span>
                </li>
              ))}
            </ul>
            <div className="space-y-1 border-t border-line px-6 py-4 text-xs text-ink-3">
              <p>
                Headers like &ldquo;Student Name&rdquo;, &ldquo;Class&rdquo; or
                &ldquo;Father Phone&rdquo; are understood too. Siblings can
                share a parent: use the same parent phone or email.
              </p>
              {classes.length > 0 && (
                <p>
                  Classes now:{" "}
                  {classes
                    .slice(0, 8)
                    .map((c) => `${c.label}${c.year ? ` (${c.year})` : ""}`)
                    .join(", ")}
                  {classes.length > 8 ? "…" : ""}
                </p>
              )}
              {!manager && branches.length > 0 && (
                <p>
                  Branches:{" "}
                  {branches
                    .map((b) => (b.code ? `${b.name} (${b.code})` : b.name))
                    .join(", ")}
                </p>
              )}
              {manager && <p>Students you import join your branch.</p>}
            </div>
          </section>
        </div>
      )}

      {step === "review" && check && (
        <section className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {(
              [
                ["Rows", check.summary.total, ""],
                ["Ready", check.summary.valid, "text-success"],
                [
                  "Need fixing",
                  check.summary.invalid,
                  check.summary.invalid ? "text-danger" : "",
                ],
                ["New parents", check.summary.new_parents, ""],
                ["New classes", check.summary.new_classes, ""],
              ] as const
            ).map(([k, v, c]) => (
              <div
                key={k}
                className="rounded-2xl bg-card px-4 py-3 shadow-card ring-1 ring-line"
              >
                <p className="text-xs text-ink-3">{k}</p>
                <p
                  className={`text-2xl font-semibold tabular-nums ${c || "text-ink"}`}
                >
                  {v}
                </p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-card p-3 shadow-card ring-1 ring-line">
            <span className="px-2 text-sm text-ink-2">
              📄 {file} · academic year {check.summary.academic_year} unless
              given
              {check.summary.linked_parents
                ? ` · ${check.summary.linked_parents} existing parents linked`
                : ""}
            </span>
            {notes.map((n) => (
              <span key={n} className="text-xs text-warning">
                {n}
              </span>
            ))}
            <label className="ml-auto flex items-center gap-2 text-sm text-ink-2">
              <input
                type="checkbox"
                checked={problemsOnly}
                onChange={(e) => setProblemsOnly(e.target.checked)}
              />{" "}
              Problems and notes only
            </label>
          </div>
          <div className="overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line">
            <div className="max-h-[60vh] overflow-auto">
              <table className="data-table min-w-3xl">
                <thead>
                  <tr>
                    <th className="w-16">Row</th>
                    <th>Student</th>
                    <th>Class</th>
                    <th>Parent</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((c) => {
                    const r = rows[c.row - 2] ?? {};
                    return (
                      <tr
                        key={c.row}
                        className={c.ok ? "" : "bg-danger-light/40"}
                      >
                        <td className="tabular-nums text-ink-3">{c.row}</td>
                        <td>
                          <p className="font-medium text-ink">
                            {r.name || (
                              <span className="text-ink-3">(no name)</span>
                            )}
                          </p>
                          <p className="text-xs text-ink-3">
                            {[r.email, r.phone].filter(Boolean).join(" · ") ||
                              "no contact"}
                          </p>
                        </td>
                        <td className="whitespace-nowrap text-xs">
                          {r.grade
                            ? `Grade ${r.grade}${r.section ? ` - ${r.section.toUpperCase()}` : ""}`
                            : "–"}
                          {r.roll_no ? ` · #${r.roll_no}` : ""}
                        </td>
                        <td className="text-xs">
                          {r.parent_name ? (
                            `${r.parent_name}${r.parent_relation ? ` (${r.parent_relation})` : ""}`
                          ) : (
                            <span className="text-ink-3">–</span>
                          )}
                        </td>
                        <td>
                          {c.ok ? (
                            <StatusPill tone="success">Ready</StatusPill>
                          ) : (
                            <ul className="space-y-0.5 text-xs text-danger">
                              {Object.entries(c.errors).map(([f, m]) => (
                                <li key={f}>
                                  <b className="font-medium">
                                    {FIELD_LABEL[f] ?? f}:
                                  </b>{" "}
                                  {m}
                                </li>
                              ))}
                            </ul>
                          )}
                          {c.warnings.map((w) => (
                            <p key={w} className="mt-0.5 text-xs text-warning">
                              {w}
                            </p>
                          ))}
                        </td>
                      </tr>
                    );
                  })}
                  {!shown.length && (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-8 text-center text-sm text-ink-3"
                      >
                        No problems. Every row is ready.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setStep("upload");
                  setCheck(null);
                }}
                className={heroSecondary}
              >
                ← Choose another file
              </button>
              {check.summary.invalid > 0 && (
                <button
                  type="button"
                  onClick={errorsCsv}
                  className={heroSecondary}
                >
                  ⬇ Rows to fix (CSV)
                </button>
              )}
              {!createClasses &&
                check.rows.some((r) =>
                  r.errors.section?.includes("doesn't exist"),
                ) && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => {
                      setCreateClasses(true);
                      review(rows, true);
                    }}
                    className={heroSecondary}
                  >
                    Create missing classes and re-check
                  </button>
                )}
            </div>
            <button
              type="button"
              disabled={pending || !check.summary.valid}
              onClick={() => {
                if (
                  confirm(
                    `Import ${check.summary.valid} students${check.summary.invalid ? ` and skip ${check.summary.invalid} rows that need fixing` : ""}?`,
                  )
                )
                  run();
              }}
              className={heroPrimary}
            >
              {pending
                ? "Importing…"
                : check.summary.valid
                  ? `Import ${check.summary.valid} ${check.summary.valid === 1 ? "student" : "students"} →`
                  : "Nothing to import"}
            </button>
          </div>
        </section>
      )}

      {step === "done" && result && (
        <section className="space-y-4">
          <div className="rounded-2xl bg-card p-6 shadow-card ring-1 ring-line">
            <p className="text-lg font-semibold text-ink">
              ✓ {result.summary.imported}{" "}
              {result.summary.imported === 1 ? "student" : "students"} imported
              {result.summary.failed
                ? `, ${result.summary.failed} skipped`
                : ""}
              .
            </p>
            <p className="mt-1 text-sm text-ink-2">
              {invited ? (
                <>
                  Students without a password were invited: the link is sent by
                  email or WhatsApp when possible. Copy the links below or
                  download them, and share the rest yourself. Links work once
                  and expire in 7 days. Generated parent passwords are shown{" "}
                  <b>only once</b>.
                </>
              ) : (
                <>
                  Download the logins now: generated passwords are shown{" "}
                  <b>only once</b>. Share them with students and parents, and
                  ask them to change their password after signing in.
                </>
              )}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={logins} className={heroPrimary}>
                ⬇ Download logins (CSV)
              </button>
              <Link href="/app/students" className={heroSecondary}>
                Go to students
              </Link>
              <button
                type="button"
                onClick={() => {
                  setStep("upload");
                  setCheck(null);
                  setResult(null);
                  setRows([]);
                  setFile(null);
                }}
                className={heroSecondary}
              >
                Import another file
              </button>
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line">
            <div className="max-h-[60vh] overflow-auto">
              <table className="data-table min-w-3xl">
                <thead>
                  <tr>
                    <th className="w-16">Row</th>
                    <th>Student</th>
                    <th>Username</th>
                    <th>Class</th>
                    <th>Parent</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {result.results.map((r) => (
                    <tr key={r.row}>
                      <td className="tabular-nums text-ink-3">{r.row}</td>
                      <td className="font-medium text-ink">
                        {r.student ? (
                          <Link
                            href={`/app/students/${r.student.public_id ?? r.student.id}`}
                            className="hover:underline"
                          >
                            {r.student.name}
                          </Link>
                        ) : (
                          rows[r.row - 2]?.name
                        )}
                      </td>
                      <td className="font-mono text-xs">
                        {r.student?.username ?? "–"}
                        {r.student?.invite_url && (
                          <div className="mt-1 min-w-64">
                            <CopyLink url={r.student.invite_url} />
                          </div>
                        )}
                      </td>
                      <td className="text-xs">{r.student?.class ?? "–"}</td>
                      <td className="text-xs">
                        {r.parent
                          ? `${r.parent.name} · ${r.parent.created ? "new" : "existing"}`
                          : "–"}
                      </td>
                      <td>
                        {r.ok ? (
                          <StatusPill tone="success">Imported</StatusPill>
                        ) : (
                          <span className="text-xs text-danger">{r.error}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
