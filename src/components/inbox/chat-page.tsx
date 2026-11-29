import Link from "next/link";
import { inboxApi } from "@/lib/inbox-api";
import { canonical } from "@/lib/canonical";
import { getT } from "@/lib/i18n";
import { PANES } from "./chat-index";
import { ChatThread } from "./chat-thread";
import { ConversationList, PartnerBadge } from "./conversation-list";

/** Shared /<role>/chat/[id] page body: the conversation list beside the thread on desktop. Opening the thread marks incoming messages read. */
export async function ChatPage({ basePath, id }: { basePath: string; id: string }) {
  const [{ conversation, messages }, t, conversations, contacts] = await Promise.all([
    inboxApi.conversation(id),
    getT(),
    inboxApi.conversations(),
    inboxApi.contacts(),
  ]);
  canonical(id, conversation.public_id, basePath);
  const existing = new Set(conversations.map((c) => c.partner?.id));
  // The list was read alongside the thread, so this conversation's own unread badge is already cleared.
  const list = conversations.map((c) => (c.id === conversation.id ? { ...c, unread_count: 0 } : c));
  return (
    <>
      <h1 className="sr-only">{conversation.partner?.name ?? "Conversation"}</h1>
      <div className={`${PANES} lg:h-[calc(100dvh-9rem)]`}>
        <div className="hidden min-h-0 border-r border-line lg:block">
          <ConversationList basePath={basePath} conversations={list} contacts={contacts.filter((c) => !existing.has(c.partner.id))} active={conversation.id} />
        </div>
        <section aria-label="Conversation" className="flex h-[calc(100dvh-7.5rem)] min-h-[24rem] flex-col lg:h-auto lg:min-h-0">
          <header className="flex items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
            <Link href={basePath} className="-ml-1 rounded-lg p-1.5 text-ink-3 hover:bg-primary-light hover:text-ink lg:hidden" aria-label="Back to messages">
              <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12.5 15l-5-5 5-5" /></svg>
            </Link>
            <PartnerBadge name={conversation.partner?.name} />
            <div className="min-w-0">
              <p className="truncate font-semibold text-ink">{conversation.partner?.name ?? "Conversation"}</p>
              {conversation.partner?.role_label && <p className="truncate text-xs text-ink-3">{conversation.partner.role_label}</p>}
            </div>
          </header>
          <ChatThread
            key={conversation.id}
            conversationId={conversation.id}
            initial={messages}
            labels={{ placeholder: t("Type a message…"), send: t("Send") }}
          />
        </section>
      </div>
    </>
  );
}
