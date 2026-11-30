import type { Metadata } from "next";
import { Suspense } from "react";
import { CmsMenusClient } from "./menus-client";

export const metadata: Metadata = { title: "Menus" };

/** Legacy `cms.menus.index`: one menu's items (top level, with children), the add form (a dialog, not in legacy). 2026-11-30: loads in the browser from the API (menus-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <CmsMenusClient />
    </Suspense>
  );
}
