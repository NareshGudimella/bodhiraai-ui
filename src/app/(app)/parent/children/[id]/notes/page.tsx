import { Suspense } from "react";
import { ChildNotesClient } from "./notes-client";

/** not in legacy (2026-12-05): loads in the browser from the API (notes-client.tsx). */
export default function Page() {
  return (
    <Suspense>
      <ChildNotesClient />
    </Suspense>
  );
}
