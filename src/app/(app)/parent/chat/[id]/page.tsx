import { ChatPage } from "@/components/inbox/chat-page";

export default async function ParentConversationPage({ params }: PageProps<"/parent/chat/[id]">) {
  return <ChatPage basePath="/messages" id={(await params).id} />;
}
