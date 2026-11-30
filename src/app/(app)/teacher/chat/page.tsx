import type { Metadata } from "next";
import { Suspense } from "react";
import { TeacherChatClient } from "./chat-client";

export const metadata: Metadata = { title: "Messages" };

/** 2026-11-30: loaded in the browser from the API (chat-client.tsx), not by the web server. */
export default function TeacherChatPage() {
  return (
    <Suspense>
      <TeacherChatClient />
    </Suspense>
  );
}
