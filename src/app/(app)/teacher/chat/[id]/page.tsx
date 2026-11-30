import { Suspense } from "react";
import { ChatPage } from "@/components/inbox/chat-page";

/** 2026-11-30: loaded in the browser from the API (components/inbox/chat-page.tsx); the client reads the id with useParams(). */
export default function TeacherConversationPage() {
  return (
    <Suspense>
      <ChatPage basePath="/app/messages" />
    </Suspense>
  );
}
