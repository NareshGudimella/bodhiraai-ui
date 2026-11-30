"use client";

// 2026-11-30: loaded in the browser (not in legacy)

import Link from "next/link";
import { notFound, useParams, useSearchParams } from "next/navigation";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { ConfirmButton } from "@/components/confirm-button";
import {
  EmptyState,
  PageHero,
  Panel,
  Segmented,
  StatusPill,
  heroPrimary,
  rowClass,
  rowLinkClass,
} from "@/components/kit";
import { deleteResource, toggleResource } from "@/lib/cms-actions";
import type { ResourceField, ResourceMeta, Row } from "@/lib/cms-api";
import { RESOURCE_SLUGS, rowRef } from "@/lib/cms-shared";
import { mediaUrlBrowser as mediaUrl } from "@/lib/media-browser";
import { useAfterAction } from "../studio-browser";
import { Chevron, dangerButton, smallButton } from "../studio-ui";

const text = (v: unknown) =>
  v === null || v === undefined || v === "" ? "—" : String(v);

/** Legacy `cms.resource.index`: the schema's column fields, one row per record. The visibility tabs filter on this page (not in legacy). */
export function ResourceIndexClient() {
  const { resource = "" } = useParams<{ resource: string }>();
  if (!RESOURCE_SLUGS.includes(resource as (typeof RESOURCE_SLUGS)[number]))
    notFound();
  const show = useSearchParams().get("show");
  const r = usePageData<ResourceMeta & { rows: Row[] }>(
    `/cms/${encodeURIComponent(resource)}`,
    {},
    "the list",
  );
  const after = useAfterAction(() => void r.reload());
  if (r.gate) return r.gate;
  if (!r.data) return <PageSkeleton />;
  const { rows, fields, labels, toggleable } = r.data;
  const cols = fields.filter((f) => f.col);
  const image = cols.find((f) => f.type === "image");
  const title =
    cols.find((f) => f.type !== "image" && f.type !== "boolean") ?? cols[0];
  const flags = cols.filter(
    (f) => f.type === "boolean" && !(toggleable && f.name === "is_active"),
  );
  const rest = cols.filter(
    (f) => f !== image && f !== title && f.type !== "boolean",
  );
  const visible = rows.filter((r) => r.is_active).length;
  const filter =
    toggleable && (show === "visible" || show === "hidden") ? show : "";
  const shown = rows.filter(
    (r) => !filter || (filter === "visible") === Boolean(r.is_active),
  );
  const one = labels[0].toLowerCase();
  const many = labels[1].toLowerCase();
  const newButton = (
    <Link href={`/app/website/${resource}/new`} className={heroPrimary}>
      + New {one}
    </Link>
  );
  const cell = (f: ResourceField, row: Row) =>
    f.type === "boolean" ? (row[f.name] ? "Yes" : "No") : text(row[f.name]);

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Website collection"
        title={labels[1]}
        subtitle={`The ${many} shown on the public website.`}
        actions={newButton}
        stats={[
          {
            label: labels[1],
            value: rows.length,
            hint: rows.length ? undefined : `no ${many} yet`,
          },
          ...(toggleable
            ? [
                { label: "Visible", value: visible },
                { label: "Hidden", value: rows.length - visible },
              ]
            : []),
        ]}
      />
      <Panel
        title={`All ${many}`}
        subtitle={`Open a ${one} to edit it.`}
        flush
        action={
          toggleable && (
            <Segmented
              label="Visibility"
              items={[
                ["", "All", rows.length],
                ["visible", "Visible", visible],
                ["hidden", "Hidden", rows.length - visible],
              ].map(([v, label, n]) => ({
                key: String(v || "all"),
                href: v
                  ? `/app/website/${resource}?show=${v}`
                  : `/app/website/${resource}`,
                on: filter === v,
                label,
                count: Number(n),
              }))}
            />
          )
        }
      >
        {shown.length ? (
          <ul className="divide-y divide-line">
            {shown.map((row) => {
              const img =
                image && typeof row[image.name] === "string"
                  ? (row[image.name] as string)
                  : null;
              return (
                <li key={row.id} className={rowClass}>
                  {image &&
                    (img ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={mediaUrl(img) ?? img}
                        alt=""
                        className="size-11 shrink-0 rounded-lg object-cover ring-1 ring-line"
                      />
                    ) : (
                      <span
                        aria-hidden
                        className="grid size-11 shrink-0 place-items-center rounded-lg bg-page text-ink-3 ring-1 ring-line"
                      >
                        🖼️
                      </span>
                    ))}
                  <span className="min-w-0 flex-1">
                    <Link
                      href={`/app/website/${resource}/${rowRef(row) ?? row.id}`}
                      className={`${rowLinkClass} line-clamp-1`}
                    >
                      {title ? text(row[title.name]) : `#${row.id}`}
                    </Link>
                    {rest.length > 0 && (
                      <span className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-ink-3">
                        {rest.map((f) => (
                          <span
                            key={f.name}
                            className="min-w-0 max-w-md truncate"
                          >
                            <span className="text-ink-3/80">{f.label}:</span>{" "}
                            <span className="text-ink-2">{cell(f, row)}</span>
                          </span>
                        ))}
                      </span>
                    )}
                  </span>
                  <span className="flex shrink-0 flex-wrap items-center gap-2">
                    {flags.map((f) =>
                      row[f.name] ? (
                        <StatusPill key={f.name} tone="neutral">
                          {f.label}
                        </StatusPill>
                      ) : null,
                    )}
                    {toggleable && (
                      <StatusPill tone={row.is_active ? "success" : "neutral"}>
                        {row.is_active ? "Visible" : "Hidden"}
                      </StatusPill>
                    )}
                    {toggleable && (
                      <form
                        action={after(
                          toggleResource.bind(null, resource, row.id),
                        )}
                        className="relative z-10"
                      >
                        <button className={smallButton}>
                          {row.is_active ? "Hide" : "Show"}
                        </button>
                      </form>
                    )}
                    <ConfirmButton
                      action={after(
                        deleteResource.bind(null, resource, row.id),
                      )}
                      message={`Delete this ${one}?`}
                      className={dangerButton}
                    >
                      Delete
                    </ConfirmButton>
                  </span>
                  <Chevron />
                </li>
              );
            })}
          </ul>
        ) : rows.length ? (
          <EmptyState title={`No ${filter} ${many}`} hint="Try another tab." />
        ) : (
          <EmptyState
            title={`No ${many} yet`}
            hint={`Add the first ${one}; it shows on the public site once visible.`}
            action={newButton}
          />
        )}
      </Panel>
    </div>
  );
}
