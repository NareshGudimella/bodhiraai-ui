import type { Metadata } from "next";
import { PageHero, Trail } from "@/components/kit";
import { PageForm } from "../page-form";
import { requireRole } from "@/lib/dal";
import { WEBSITE } from "@/lib/roles";

export const metadata: Metadata = { title: "New page" };

export default async function NewCmsPage() {
  await requireRole(...WEBSITE);
  return (
    <div className="space-y-6">
      <Trail items={[{ href: "/app/website/pages", label: "Pages" }, { label: "New page" }]} />
      <PageHero eyebrow="Website content" title="New page" subtitle="Create the page, then add its section blocks." />
      <PageForm page={null} split />
    </div>
  );
}
