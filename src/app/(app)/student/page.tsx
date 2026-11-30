import { Suspense } from "react";
import { StudentHomeClient } from "./home-client";

/** 2026-11-30: loads in the browser from the API (home-client.tsx). */
export default function StudentHome() {
  return (
    <Suspense>
      <StudentHomeClient />
    </Suspense>
  );
}
