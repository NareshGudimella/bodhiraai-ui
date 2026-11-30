"use client";

import { useState, type ComponentProps } from "react";
import { secondaryButtonClass } from "@/components/ui";
import { SyllabusForm } from "../../../syllabus-form";

type Props = Required<
  Pick<
    ComponentProps<typeof SyllabusForm>,
    "id" | "boards" | "existing" | "initial"
  >
> & { onSaved: () => void };

/** not in legacy: the syllabus settings read-only, with Edit opening the form (Cancel closes it unsaved). */
export function SettingsPanel({
  id,
  boards,
  existing,
  initial,
  onSaved,
}: Props) {
  const [editing, setEditing] = useState(false);
  const v = initial;
  const board = boards.find((b) => b.code === v.board);
  const rows: [string, string][] = [
    ["Board", board ? `${board.name} (${board.code})` : (v.board ?? "")],
    ["Class", v.grade ? `Class ${v.grade}` : ""],
    ["Academic year", v.academic_year || "Not set"],
    ["Term", v.term || "Not set"],
    ["Name", v.name ?? ""],
    ["Description", v.description || "None"],
    ["Sort order", v.sort_order ?? "0"],
    [
      "Status",
      v.is_active === "0"
        ? "Inactive (hidden)"
        : "Active (visible to schools & students)",
    ],
  ];
  return (
    <aside
      aria-labelledby="settings-title"
      className="h-fit rounded-card bg-card p-5 shadow-card ring-1 ring-line xl:sticky xl:top-20"
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 id="settings-title" className="text-base font-semibold text-ink">
            Syllabus settings
          </h2>
          <p className="mt-0.5 text-xs text-ink-3">
            {editing
              ? "Change the fields, then save."
              : "Board, class, year, term, name and visibility."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(!editing)}
          aria-expanded={editing}
          className={`${secondaryButtonClass} shrink-0 px-3 py-1.5 text-sm`}
        >
          {editing ? "Cancel" : "Edit"}
        </button>
      </div>
      {editing ? (
        <SyllabusForm
          id={id}
          boards={boards}
          existing={existing}
          initial={initial}
          onSaved={() => {
            setEditing(false);
            onSaved();
          }}
        />
      ) : (
        <dl className="divide-y divide-line text-sm">
          {rows.map(([label, value]) => (
            <div
              key={label}
              className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 py-2.5 first:pt-0 last:pb-0"
            >
              <dt className="text-ink-3">{label}</dt>
              <dd
                className={`break-words ${/^(Not set|None)$/.test(value) ? "text-ink-3" : "text-ink"}`}
              >
                {label === "Status" ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden
                      className={`size-2 rounded-full ${v.is_active === "0" ? "bg-ink-3" : "bg-success"}`}
                    />
                    {value}
                  </span>
                ) : (
                  value
                )}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </aside>
  );
}
