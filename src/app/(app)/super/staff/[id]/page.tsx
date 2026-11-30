import { Suspense } from "react";
import { StaffMemberClient } from "./staff-client";

/** 2026-11-30: loaded in the browser from the API (staff-client.tsx), not by the web server. */
export default function EditStaffPage() {
  return (
    <Suspense>
      <StaffMemberClient />
    </Suspense>
  );
}
