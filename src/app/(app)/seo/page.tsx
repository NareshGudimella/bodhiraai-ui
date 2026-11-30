import type { Metadata } from "next";
import { Suspense } from "react";
import { SeoOverviewClient } from "./seo-client";

export const metadata: Metadata = { title: "SEO overview" };

/** not in legacy: counts and the pages and posts that need SEO work, each linking to its editor. `?issue=` and `?type=` filter on this page. 2026-11-30: loads in the browser from the API (seo-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <SeoOverviewClient />
    </Suspense>
  );
}
