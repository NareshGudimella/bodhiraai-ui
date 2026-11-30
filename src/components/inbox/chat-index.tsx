"use client";

import {
  LoadFailed,
  PageSkeleton,
  usePaywallOn402,
} from "@/components/browser-page";
import { EmptyState } from "@/components/kit";
import { PageHeader } from "@/components/ui";
import { ConversationList } from "./conversation-list";
import { useChatLists } from "./use-chat";

/** The two-pane chat frame (list | thread); on desktop it fills the viewport, so only the panes scroll. */
export const PANES =
  "grid overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line [&>*]:min-w-0 lg:min-h-[30rem] lg:grid-cols-[20rem_minmax(0,1fr)] xl:grid-cols-[22rem_minmax(0,1fr)]";

/** 2026-11-30: loaded in the browser. Shared /<role>/chat page: conversations plus people you can start a chat with. */
export function ChatIndex({ basePath }: { basePath: string }) {
  const { conversations, contacts, loading, error, reload } = useChatLists();
  usePaywallOn402(error);
  if (loading) return <PageSkeleton label="Loading messages" />;
  if (error || !conversations || !contacts)
    return (
      <LoadFailed error={error} what="messages" icon="💬" reload={reload} />
    );
  const existing = new Set(conversations.map((c) => c.partner?.id));
  const fresh = contacts.filter((c) => !existing.has(c.partner.id));
  const unread = conversations.reduce((n, c) => n + c.unread_count, 0);

  return (
    <>
      <PageHeader
        title="Messages"
        subtitle={`Chat between parents and class teachers.${conversations.length ? ` ${conversations.length} ${conversations.length === 1 ? "conversation" : "conversations"}${unread ? `, ${unread} unread` : ""}.` : ""}`}
      />
      <div className={`${PANES} lg:h-[calc(100dvh-15rem)]`}>
        <div className="min-h-0 lg:border-r lg:border-line">
          <ConversationList
            basePath={basePath}
            conversations={conversations}
            contacts={fresh}
          />
        </div>
        <div className="hidden items-center justify-center bg-page/40 lg:flex">
          <EmptyState
            icon="💬"
            title={
              conversations.length
                ? "Select a conversation"
                : "No conversations yet"
            }
            hint={
              conversations.length
                ? "Pick a chat on the left to read and reply."
                : fresh.length
                  ? "Start a chat with someone on the left."
                  : "When a chat starts, it will show here."
            }
          />
        </div>
      </div>
    </>
  );
}
