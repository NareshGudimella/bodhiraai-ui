import type { Metadata } from "next";
import { Suspense } from "react";
import { PeopleList } from "../people/people-list";

export const metadata: Metadata = { title: "Admins & managers" };

/** 2026-11-30: loaded in the browser from the API (people/people-list.tsx), not by the web server. Branch managers are sent home by the list itself (no admins section). */
export default function Page() {
  return (
    <Suspense>
      <PeopleList section="admins" />
    </Suspense>
  );
}
