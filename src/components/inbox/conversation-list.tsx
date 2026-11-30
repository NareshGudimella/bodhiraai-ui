"use client";

import Link from "next/link";
import type { Partner } from "@/lib/inbox-api";
import { useStartChat } from "./use-chat";

type Conversation = {
  id: number;
  public_id?: string;
  partner: Partner | null;
  unread_count: number;
  preview: { body: string; mine: boolean; time: string | null } | null;
};
type Contact = {
  start: "with-teacher" | "with-parent";
  student: { id: number; name: string };
  partner: Partner;
};

export const initial = (name?: string | null) =>
  [...(name ?? "?")][0]?.toUpperCase() ?? "?";

/** Round initial for a chat partner (avatars are not loaded in the inbox). */
export function PartnerBadge({
  name,
  size = "size-10",
}: {
  name?: string | null;
  size?: string;
}) {
  return (
    <span
      aria-hidden
      className={`grid ${size} shrink-0 place-items-center rounded-full bg-primary-light font-semibold text-brand ring-1 ring-line`}
    >
      {initial(name)}
    </span>
  );
}

/** Conversations (left pane / list page) plus "Start a chat" contacts. `active` marks the open thread. */
export function ConversationList({
  basePath,
  conversations,
  contacts,
  active,
}: {
  basePath: string;
  conversations: Conversation[];
  contacts: Contact[];
  active?: number;
}) {
  const chat = useStartChat();
  const unread = conversations.reduce((n, c) => n + c.unread_count, 0);
  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5">
        <h2 className="text-sm font-semibold text-ink">Conversations</h2>
        {unread > 0 && (
          <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-semibold tabular-nums text-on-brand">
            {unread} unread
          </span>
        )}
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {conversations.length ? (
          <ul className="divide-y divide-line">
            {conversations.map((c) => {
              const on = c.id === active;
              return (
                <li key={c.id}>
                  <Link
                    href={`${basePath}/${c.public_id ?? c.id}`}
                    aria-current={on ? "page" : undefined}
                    className={`flex items-center gap-3 px-4 py-3 transition ${on ? "bg-primary-light" : "hover:bg-primary-light/50"}`}
                  >
                    <PartnerBadge name={c.partner?.name} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span
                          className={`truncate text-sm ${c.unread_count ? "font-semibold" : "font-medium"} text-ink`}
                        >
                          {c.partner?.name ?? "Unknown"}
                        </span>
                        <span className="shrink-0 text-[11px] text-ink-3">
                          {c.preview?.time}
                        </span>
                      </span>
                      <span className="flex items-center gap-2">
                        <span
                          className={`min-w-0 flex-1 truncate text-[13px] ${c.unread_count ? "text-ink" : "text-ink-3"}`}
                        >
                          {c.preview
                            ? `${c.preview.mine ? "You: " : ""}${c.preview.body}`
                            : c.partner?.role_label}
                        </span>
                        {c.unread_count > 0 && (
                          <span className="grid min-w-5 shrink-0 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-semibold tabular-nums text-on-brand">
                            <span className="sr-only">Unread: </span>
                            {c.unread_count}
                          </span>
                        )}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="px-4 py-8 text-center text-sm text-ink-3">
            No conversations yet.
          </p>
        )}
        <section
          aria-labelledby="start-chat-title"
          className="border-t border-line"
        >
          <h2
            id="start-chat-title"
            className="px-4 pt-4 pb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-3"
          >
            Start a chat
          </h2>
          {contacts.length ? (
            <ul className="pb-2">
              {contacts.map((c) => (
                <li key={`${c.start}-${c.student.id}`}>
                  <button
                    type="button"
                    disabled={chat.busy}
                    onClick={() => void chat.start(c.start, c.student.id)}
                    className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-primary-light/50"
                  >
                    <PartnerBadge name={c.partner.name} size="size-8" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">
                        {c.partner.name}
                      </span>
                      <span className="block truncate text-xs text-ink-3">
                        {c.partner.role_label} · about {c.student.name}
                      </span>
                    </span>
                    <span aria-hidden className="text-ink-3">
                      +
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 pb-4 text-xs text-ink-3">No new contacts.</p>
          )}
          {chat.error && (
            <p role="alert" className="px-4 pb-3 text-xs text-danger">
              {chat.error}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
