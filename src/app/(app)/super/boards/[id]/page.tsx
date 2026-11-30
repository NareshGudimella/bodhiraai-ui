import type { Metadata } from "next";
import { Suspense } from "react";
import { EditBoardClient } from "./edit-board-client";

export const metadata: Metadata = { title: "Edit board" };

/** 2026-11-30: loaded in the browser from the API (edit-board-client.tsx), not by the web server.  */
export default function Page() {
  return (
    <Suspense>
      <EditBoardClient />
    </Suspense>
  );
}
