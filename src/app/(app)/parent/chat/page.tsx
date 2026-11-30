import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatIndex } from "@/components/inbox/chat-index";

export const metadata: Metadata = { title: "Messages" };

/** 2026-11-30: loaded in the browser from the API (components/inbox/chat-index.tsx). */
export default function ParentChatPage() {
  return (
    <Suspense>
      <ChatIndex basePath="/app/messages" />
    </Suspense>
  );
}
