"use client";

// 2026-11-30: loaded in the browser (not in legacy)

import { notFound, useParams } from "next/navigation";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { PageHero, Trail } from "@/components/kit";
import type { ResourceMeta, Row } from "@/lib/cms-api";
import { RESOURCE_SLUGS } from "@/lib/cms-shared";
import { ResourceForm } from "../resource-form";

export function NewResourceClient() {
  const { resource = "" } = useParams<{ resource: string }>();
  if (!RESOURCE_SLUGS.includes(resource as (typeof RESOURCE_SLUGS)[number]))
    notFound();
  const { data, gate } = usePageData<ResourceMeta & { rows: Row[] }>(
    `/cms/${encodeURIComponent(resource)}`,
    {},
    "the form",
  );
  if (gate) return gate;
  if (!data) return <PageSkeleton />;
  const { fields, labels } = data;
  return (
    <div className="space-y-6">
      <Trail
        items={[
          { href: `/app/website/${resource}`, label: labels[1] },
          { label: `New ${labels[0].toLowerCase()}` },
        ]}
      />
      <PageHero
        eyebrow="Website collection"
        title={`New ${labels[0].toLowerCase()}`}
        subtitle={`Add it to ${labels[1].toLowerCase()} on the public site.`}
      />
      <ResourceForm slug={resource} fields={fields} row={null} imageUrls={{}} />
    </div>
  );
}
