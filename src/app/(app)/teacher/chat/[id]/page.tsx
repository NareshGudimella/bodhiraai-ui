import { ChatPage } from "@/components/inbox/chat-page";

export default async function TeacherConversationPage({ params }: PageProps<"/teacher/chat/[id]">) {
  return <ChatPage basePath="/messages" id={(await params).id} />;
}
