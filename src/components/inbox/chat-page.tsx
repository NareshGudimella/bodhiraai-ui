"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  LoadFailed,
  PageSkeleton,
  usePaywallOn402,
} from "@/components/browser-page";
import { useShell } from "@/components/client-shell";
import { BrowserApiError } from "@/lib/browser-api";
import type { inboxApi } from "@/lib/inbox-api";
import { useBrowserData } from "@/lib/use-browser-data";
import { PANES } from "./chat-index";
import { ChatThread } from "./chat-thread";
import { ConversationList, PartnerBadge } from "./conversation-list";
import { useChatLists } from "./use-chat";

type Thread = Awaited<ReturnType<typeof inboxApi.conversation>>;

/**
 * 2026-11-30: loaded in the browser (not in legacy). Shared /<role>/chat/[id] page body: the conversation list beside the thread on desktop.
 * Opening the thread marks incoming messages read.
 */
export function ChatPage({ basePath }: { basePath: string }) {
  const { t } = useShell();
  const router = useRouter();
  const id = String(useParams<{ id: string }>().id ?? "");
  // One path segment only (the server used seg()): "." and ".." would climb out of /chat.
  const ok = id !== "" && id !== "." && id !== "..";
  const thread = useBrowserData<Thread>(
    ok ? `/chat/${encodeURIComponent(id)}` : null,
  );
  const lists = useChatLists();
  const error = ok ? thread.error : new BrowserApiError("Not found.", 404);
  usePaywallOn402(error);
  const publicId = thread.data?.conversation.public_id;
  // Old numeric links go to the public_id URL (the server did a 308).
  useEffect(() => {
    if (publicId && /^\d+$/.test(id))
      router.replace(`${basePath}/${encodeURIComponent(publicId)}`);
  }, [publicId, id, basePath, router]);
  // A cached thread shows at once while it reloads: wait for the fresh one, so the message list never lags behind.
  if (ok && (thread.loading || thread.refreshing || lists.loading))
    return <PageSkeleton label="Loading conversation" />;
  if (error || !thread.data || !lists.conversations || !lists.contacts)
    return (
      <LoadFailed
        error={error ?? lists.error}
        what="conversation"
        icon="💬"
        reload={() => {
          void thread.reload();
          lists.reload();
        }}
      />
    );
  const { conversation, messages } = thread.data;
  const { conversations, contacts } = lists;
  const existing = new Set(conversations.map((c) => c.partner?.id));
  // The list was read alongside the thread, so this conversation's own unread badge is already cleared.
  const list = conversations.map((c) =>
    c.id === conversation.id ? { ...c, unread_count: 0 } : c,
  );
  return (
    <>
      <h1 className="sr-only">
        {conversation.partner?.name ?? "Conversation"}
      </h1>
      <div className={`${PANES} lg:h-[calc(100dvh-9rem)]`}>
        <div className="hidden min-h-0 border-r border-line lg:block">
          <ConversationList
            basePath={basePath}
            conversations={list}
            contacts={contacts.filter((c) => !existing.has(c.partner.id))}
            active={conversation.id}
          />
        </div>
        <section
          aria-label="Conversation"
          className="flex h-[calc(100dvh-7.5rem)] min-h-[24rem] flex-col lg:h-auto lg:min-h-0"
        >
          <header className="flex items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
            <Link
              href={basePath}
              className="-ml-1 rounded-lg p-1.5 text-ink-3 hover:bg-primary-light hover:text-ink lg:hidden"
              aria-label="Back to messages"
            >
              <svg
                aria-hidden
                viewBox="0 0 20 20"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12.5 15l-5-5 5-5" />
              </svg>
            </Link>
            <PartnerBadge name={conversation.partner?.name} />
            <div className="min-w-0">
              <p className="truncate font-semibold text-ink">
                {conversation.partner?.name ?? "Conversation"}
              </p>
              {conversation.partner?.role_label && (
                <p className="truncate text-xs text-ink-3">
                  {conversation.partner.role_label}
                </p>
              )}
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
