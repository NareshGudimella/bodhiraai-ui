import { Suspense } from "react";
import { PersonPage } from "../../people/person-page";

/** 2026-11-30: loaded in the browser (people/person-page.tsx). Admins only: proxy.ts (ROLE_AREAS, /admin/admins) sends branch managers away, as the old requireRole() did. */
export default function Page() {
  return (
    <Suspense>
      <PersonPage section="admins" />
    </Suspense>
  );
}
