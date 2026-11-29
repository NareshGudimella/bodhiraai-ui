import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { DetailList, PageHero, Panel, Trail } from "@/components/kit";
import { canonical } from "@/lib/canonical";
import { cmsApi, RESOURCE_SLUGS, rowRef, type ResourceField } from "@/lib/cms-api";
import { mediaUrl } from "@/lib/media";
import { ResourceForm } from "../resource-form";
import { EditButton, EditSwitch } from "../../../../super/institutions/read-only-panel";
import { requireRole } from "@/lib/dal";
import { WEBSITE } from "@/lib/roles";

export const metadata: Metadata = { title: "Web Studio" };

export default async function EditResourcePage({ params }: PageProps<"/cms/[resource]/[id]">) {
  await requireRole(...WEBSITE);
  const { resource, id } = await params;
  if (!RESOURCE_SLUGS.includes(resource as (typeof RESOURCE_SLUGS)[number])) notFound();
  const { row, fields, labels, toggleable } = await cmsApi.resourceRow(resource, id);
  canonical(id, rowRef(row), `/app/website/${resource}`);
  const imageUrls = Object.fromEntries(
    fields.filter((f) => f.type === "image").map((f) => [f.name, typeof row[f.name] === "string" ? mediaUrl(row[f.name] as string) : null]),
  );
  const name = fields.find((f) => f.col && !["image", "boolean"].includes(f.type));
  const title = name && row[name.name] ? String(row[name.name]) : `Edit ${labels[0].toLowerCase()}`;
  // Same split as ResourceForm: switches, numbers and colours on the side.
  const aside = fields.filter((f) => ["boolean", "number", "color"].includes(f.type));
  const main = fields.filter((f) => !aside.includes(f));
  const show = (f: ResourceField): ReactNode => {
    const x = row[f.name];
    if (f.type === "boolean") {
      return <span className="inline-flex items-center gap-1.5"><span aria-hidden className={`size-2 rounded-full ${x ? "bg-success" : "bg-ink-3"}`} />{x ? "Yes" : "No"}</span>;
    }
    if (x === null || x === undefined || x === "") return <span className="text-ink-3">Not set</span>;
    if (f.type === "image") {
      return imageUrls[f.name]
        // eslint-disable-next-line @next/next/no-img-element -- stored media on another origin
        ? <img src={imageUrls[f.name]!} alt="" className="size-20 rounded-xl object-cover ring-1 ring-line" />
        : <code className="break-all text-[12px] text-ink-2">{String(x)}</code>;
    }
    if (f.type === "color") {
      return <span className="inline-flex items-center gap-2"><span aria-hidden className="size-4 rounded ring-1 ring-line" style={{ background: String(x) }} /><code className="text-[12px]">{String(x)}</code></span>;
    }
    if (f.type === "textarea" || f.type === "richtext") return <p className="line-clamp-4 whitespace-pre-line">{String(x)}</p>;
    return String(x);
  };
  return (
    <div className="space-y-6">
      <Trail items={[{ href: `/app/website/${resource}`, label: labels[1] }, { label: title }]} />
      <PageHero
        eyebrow={labels[0]}
        title={title}
        chips={toggleable ? [{ label: row.is_active ? "Visible" : "Hidden", tone: row.is_active ? "success" : "neutral" }] : undefined}
      />
      <EditSwitch
        view={
          <div className="grid items-start gap-6 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1fr)_22rem]">
            <Panel title={labels[0]} subtitle="What the public site shows." action={<EditButton />}>
              <DetailList items={main.map((f) => [f.label, show(f)])} />
            </Panel>
            {aside.length > 0 && (
              <Panel title="Display">
                <DetailList items={aside.map((f) => [f.label, show(f)])} />
              </Panel>
            )}
          </div>
        }
      >
        <ResourceForm slug={resource} fields={fields} row={row} imageUrls={imageUrls} />
      </EditSwitch>
    </div>
  );
}
