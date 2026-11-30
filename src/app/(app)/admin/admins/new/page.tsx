import type { Metadata } from "next";
import { Suspense } from "react";
import { NewPerson } from "../../people/new-person";

export const metadata: Metadata = { title: "Add to Admins & managers" };

/** 2026-11-30: loaded in the browser (people/new-person.tsx; it reads `?role=` itself). Admins only: proxy.ts (ROLE_AREAS, /admin/admins) sends branch managers away, as the old requireRole() did. */
export default function Page() {
  return (
    <Suspense>
      <NewPerson section="admins" />
    </Suspense>
  );
}
