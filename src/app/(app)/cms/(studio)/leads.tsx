"use client";

import { Select } from "@/components/select";
import { ConfirmButton } from "@/components/confirm-button";
import { Segmented } from "@/components/kit";
import { deleteLead, setLeadStatus } from "@/lib/cms-actions";
import type { Lead } from "@/lib/cms-api";
import { mjY } from "@/lib/money";
import { StatusPill } from "@/components/kit";
import { useAfterAction } from "./studio-browser";
import { capital, dangerButton, smallButton, statusTone } from "./studio-ui";

/** One lead row: its fields, received date, status changer and delete. */
export function LeadCard({
  kind,
  lead,
  lines,
  statuses,
}: {
  kind: "demos" | "contacts" | "subscribers";
  lead: Lead;
  lines: (string | null | false | undefined)[];
  statuses?: readonly string[];
}) {
  const after = useAfterAction();
  const shown = lines.filter(Boolean) as string[];
  return (
    <li className="flex flex-wrap items-start gap-4 px-5 py-4 text-sm transition hover:bg-primary-light/30">
      <span
        aria-hidden
        className="grid size-9 shrink-0 place-items-center rounded-full bg-primary-light text-sm font-semibold uppercase text-brand ring-1 ring-line"
      >
        {(shown[0] ?? "?").trim().charAt(0)}
      </span>
      <span className="min-w-0 flex-1 basis-60 space-y-0.5">
        <span className="flex flex-wrap items-center gap-2">
          <span className="min-w-0 break-words font-medium text-ink">
            {shown[0]}
          </span>
          <StatusPill tone={statusTone(lead.status)}>
            {capital(lead.status)}
          </StatusPill>
        </span>
        {shown.slice(1).map((l, i) => (
          <span
            key={i}
            className={`block break-words text-xs ${l.length > 80 ? "mt-1.5 max-w-3xl rounded-lg bg-page px-3 py-2 leading-relaxed text-ink-2 ring-1 ring-inset ring-line" : "text-ink-3"}`}
          >
            {l}
          </span>
        ))}
        <span className="block text-[11px] text-ink-3">
          Received {mjY(lead.created_at)}
        </span>
      </span>
      <span className="flex flex-wrap items-center gap-2">
        {statuses && (
          <form
            action={after(
              setLeadStatus.bind(null, kind as "demos" | "contacts", lead.id),
            )}
            className="flex items-center gap-1"
          >
            <Select
              name="status"
              defaultValue={lead.status}
              aria-label="Status"
              className="rounded-lg border border-line bg-card px-2 py-1 text-xs capitalize"
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <button className={smallButton}>Save</button>
          </form>
        )}
        {kind !== "subscribers" &&
          typeof lead.email === "string" &&
          lead.email && (
            <a href={`mailto:${lead.email}`} className={smallButton}>
              {kind === "contacts" ? "Reply" : "Email"}
            </a>
          )}
        {kind === "demos" && typeof lead.phone === "string" && lead.phone && (
          <a href={`tel:${lead.phone}`} className={smallButton}>
            Call
          </a>
        )}
        <ConfirmButton
          action={after(deleteLead.bind(null, kind, lead.id))}
          message="Delete this record?"
          className={dangerButton}
        >
          Delete
        </ConfirmButton>
      </span>
    </li>
  );
}

/** Status filter (`?status=`, other params in `extra` kept), with a count per tab where known. */
export function StatusTabs({
  base,
  statuses,
  active,
  extra = "",
  counts,
}: {
  base: string;
  statuses: readonly string[];
  active: string | null;
  extra?: string;
  counts?: Record<string, number | undefined>;
}) {
  const href = (s: string | null) => {
    const p = new URLSearchParams({
      ...Object.fromEntries(new URLSearchParams(extra)),
      ...(s ? { status: s } : {}),
    });
    return p.size ? `${base}?${p}` : base;
  };
  // The wrapper caps the tabs at the row width, so they wrap on phones instead of overflowing.
  return (
    <div className="max-w-full">
      <Segmented
        label="Filter by status"
        items={[null, ...statuses].map((s) => ({
          key: s ?? "all",
          href: href(s),
          on: active === s || (!s && !active),
          label: s ? capital(s) : "All",
          count: counts?.[s ?? ""],
        }))}
      />
    </div>
  );
}
