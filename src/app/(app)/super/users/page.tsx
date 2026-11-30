import { Suspense } from "react";
import { UsersRedirect } from "./users-redirect-client";

/**
 * Users moved to one page per role (2026-11-29, not in legacy): /super/users/students, …/teachers, …/parents,
 * …/institution-admins, …/super-admins. Old links (`?role=teacher&school_id=…&q=…`) land on the matching page
 * (2026-11-30: the redirect happens in the browser).
 */
export default function SuperUsersPage() {
  return (
    <Suspense>
      <UsersRedirect />
    </Suspense>
  );
}
