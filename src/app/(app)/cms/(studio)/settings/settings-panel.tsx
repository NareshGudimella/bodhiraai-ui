"use client";

import { useState } from "react";
import { Panel } from "@/components/kit";
import type { SettingField } from "@/lib/cms-api";
import { secondaryButtonClass } from "@/components/ui";
import { SettingsForm } from "./settings-form";

const blank = (x: unknown) => x === null || x === undefined || x === "";

/** not in legacy: one settings group read-only first; Edit opens the form, Cancel closes it unsaved. */
export function SettingsPanel({ group, label, fields, values, previews }: {
  group: string; label: string; fields: SettingField[]; values: Record<string, unknown>; previews: Record<string, string | null>;
}) {
  const [editing, setEditing] = useState(false);
  const show = (f: SettingField) => {
    const x = values[f.key];
    if (f.type === "boolean") {
      return (
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden className={`size-2 rounded-full ${x ? "bg-success" : "bg-ink-3"}`} />
          {x ? "On" : "Off"}
        </span>
      );
    }
    if (blank(x)) return <span className="text-ink-3">Not set</span>;
    if (f.type === "image") {
      return (
        <span className="flex flex-wrap items-center gap-3">
          {previews[f.key] && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previews[f.key]!} alt="" onError={(e) => { e.currentTarget.hidden = true; }} className="h-10 max-w-32 rounded bg-[repeating-conic-gradient(var(--page)_0_25%,var(--card)_0_50%)] bg-[length:12px_12px] object-contain ring-1 ring-line" />
          )}
          <code className="break-all text-[12px] text-ink-2">{String(x)}</code>
        </span>
      );
    }
    if (f.type === "color") {
      return (
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className="size-4 rounded ring-1 ring-line" style={{ background: String(x) }} />
          <code className="text-[12px]">{String(x)}</code>
        </span>
      );
    }
    if (f.type === "code") return <code className="line-clamp-2 break-all text-[12px] text-ink-2">{String(x)}</code>;
    return <span className="whitespace-pre-line">{String(x)}</span>;
  };
  return (
    <Panel
      title={label}
      subtitle={editing ? "Change the fields, then save." : "What the public site uses now."}
      action={
        <button type="button" onClick={() => setEditing(!editing)} aria-expanded={editing} className={`${secondaryButtonClass} px-3 py-1.5 text-sm`}>
          {editing ? "Cancel" : "Edit"}
        </button>
      }
    >
      {editing ? (
        <SettingsForm group={group} fields={fields} values={values} previews={previews} />
      ) : (
        <dl className="divide-y divide-line text-sm">
          {fields.map((f) => (
            <div key={f.key} className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-4">
              <dt className="text-ink-3">{f.label}</dt>
              <dd className="min-w-0 break-words text-ink">{show(f)}</dd>
            </div>
          ))}
        </dl>
      )}
    </Panel>
  );
}
