import { Suspense } from "react";
import { TeacherStudentClient } from "./student-client";

/** 2026-11-30: loaded in the browser from the API (student-client.tsx), not by the web server. */
export default function TeacherStudentPage() {
  return (
    <Suspense>
      <TeacherStudentClient />
    </Suspense>
  );
}
