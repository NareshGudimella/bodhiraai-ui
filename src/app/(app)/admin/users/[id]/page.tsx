import { Suspense } from "react";
import { UserRedirect } from "./user-redirect";

/** Moved 2026-11-29: profiles live in their section. 2026-11-30: the user is looked up in the browser (user-redirect.tsx), not by the web server. */
export default function Page() {
  return (
    <Suspense>
      <UserRedirect />
    </Suspense>
  );
}
