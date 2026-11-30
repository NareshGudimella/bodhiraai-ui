import type { Metadata } from "next";
import { Suspense } from "react";
import { CurriculumBoardClient } from "./board-client";

export const metadata: Metadata = { title: "Board" };

/** 2026-11-30: loaded in the browser from the API (board-client.tsx), not by the web server.  */
export default function Page() {
  return (
    <Suspense>
      <CurriculumBoardClient />
    </Suspense>
  );
}
