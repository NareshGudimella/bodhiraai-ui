"use client";

import Link from "next/link";
import {
  EmptyState,
  PageHero,
  Panel,
  rowClass,
  rowLinkClass,
} from "@/components/kit";
import { Avatar, plural } from "../parts";
import {
  LoadFailed,
  PageSkeleton,
  usePaywallOn402,
} from "@/components/browser-page";
import { useChatLists } from "@/components/inbox/use-chat";
import { ContactList } from "./contact-list";

/** Same as the shared ChatIndex, plus search over the "start a chat" contacts. 2026-11-30: loaded in the browser (not in legacy). */
export function TeacherChatClient() {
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
    <div className="space-y-6">
      <PageHero
        eyebrow="Inbox"
        title="Messages"
        subtitle="Chat between parents and class teachers."
        stats={[
          {
            label: "Conversations",
            value: conversations.length,
            hint: conversations.length ? "with parents" : "none yet",
          },
          {
            label: "Unread",
            value: unread,
            hint: unread
              ? `in ${plural(conversations.filter((c) => c.unread_count > 0).length, "conversation")}`
              : "all read",
          },
          {
            label: "New contacts",
            value: fresh.length,
            hint: "parents you can message",
          },
        ]}
      />
      <div className="grid items-start gap-6 [&>*]:min-w-0 lg:grid-cols-[2fr_1fr]">
        <Panel
          title="Conversations"
          subtitle={unread ? `${plural(unread, "unread message")}` : undefined}
          flush
        >
          {conversations.length ? (
            <ul className="divide-y divide-line">
              {conversations.map((c) => (
                <li key={c.id} className={`${rowClass} items-center`}>
                  <Avatar name={c.partner?.name ?? "?"} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <Link
                        href={`/app/messages/${c.public_id ?? c.id}`}
                        className={`${rowLinkClass} truncate`}
                      >
                        {c.partner?.name ?? "Unknown"}
                      </Link>
                      <span className="shrink-0 text-xs text-ink-3">
                        {c.preview?.time}
                      </span>
                    </span>
                    <span
                      className={`block truncate text-sm ${c.unread_count ? "font-medium text-ink" : "text-ink-2"}`}
                    >
                      {c.preview
                        ? `${c.preview.mine ? "You: " : ""}${c.preview.body}`
                        : c.partner?.role_label}
                    </span>
                  </span>
                  {c.unread_count > 0 && (
                    <span className="rounded-full bg-brand px-2 py-0.5 text-xs font-semibold tabular-nums text-on-brand">
                      {c.unread_count}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon="💬"
              title="No conversations yet"
              hint="Start one from the contacts list."
            />
          )}
        </Panel>
        <Panel title="Start a chat" subtitle="Parents of your students">
          <ContactList contacts={fresh} />
        </Panel>
      </div>
    </div>
  );
}
