import type { Metadata } from "next";
import { Suspense } from "react";
import { PeopleList } from "../people/people-list";

export const metadata: Metadata = { title: "Students" };

/** 2026-11-30: loaded in the browser from the API (people/people-list.tsx), not by the web server. */
export default function Page() {
  return (
    <Suspense>
      <PeopleList section="students" />
    </Suspense>
  );
}
