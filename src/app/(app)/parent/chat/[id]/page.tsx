import { ChatPage } from "@/components/inbox/chat-page";

export default async function ParentConversationPage({ params }: PageProps<"/parent/chat/[id]">) {
  return <ChatPage basePath="/app/messages" id={(await params).id} />;
}
