import { Suspense } from "react";
import { HomeClient } from "./home-client";

/** 2026-11-30: loaded in the browser from the API (home-client.tsx), not by the web server. */
export default function TeacherHome() {
  return (
    <Suspense>
      <HomeClient />
    </Suspense>
  );
}
