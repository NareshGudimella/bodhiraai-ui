import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero, Trail } from "@/components/kit";
import { cmsApi, RESOURCE_SLUGS } from "@/lib/cms-api";
import { ResourceForm } from "../resource-form";
import { requireRole } from "@/lib/dal";
import { WEBSITE } from "@/lib/roles";

export const metadata: Metadata = { title: "Web Studio" };

export default async function NewResourcePage({ params }: PageProps<"/cms/[resource]/new">) {
  await requireRole(...WEBSITE);
  const { resource } = await params;
  if (!RESOURCE_SLUGS.includes(resource as (typeof RESOURCE_SLUGS)[number])) notFound();
  const { fields, labels } = await cmsApi.resource(resource);
  return (
    <div className="space-y-6">
      <Trail items={[{ href: `/app/website/${resource}`, label: labels[1] }, { label: `New ${labels[0].toLowerCase()}` }]} />
      <PageHero eyebrow="Website collection" title={`New ${labels[0].toLowerCase()}`} subtitle={`Add it to ${labels[1].toLowerCase()} on the public site.`} />
      <ResourceForm slug={resource} fields={fields} row={null} imageUrls={{}} />
    </div>
  );
}
