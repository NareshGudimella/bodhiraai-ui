import type { Metadata } from "next";
import { PageHero, Trail } from "@/components/kit";
import { PageForm } from "../page-form";

export const metadata: Metadata = { title: "New page" };

/** 2026-11-30: no data to load; proxy.ts and the API check the role (ROLE_AREAS: WEBSITE). */
export default function NewCmsPage() {
  return (
    <div className="space-y-6">
      <Trail
        items={[
          { href: "/app/website/pages", label: "Pages" },
          { label: "New page" },
        ]}
      />
      <PageHero
        eyebrow="Website content"
        title="New page"
        subtitle="Create the page, then add its section blocks."
      />
      <PageForm page={null} split />
    </div>
  );
}
