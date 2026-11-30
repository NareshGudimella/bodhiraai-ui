import type { Metadata } from "next";
import { Suspense } from "react";
import { CmsPostsClient } from "./posts-client";

export const metadata: Metadata = { title: "Posts" };

/** Legacy `cms.posts.index` (status and category filters). 2026-11-30: loads in the browser from the API (posts-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <CmsPostsClient />
    </Suspense>
  );
}
