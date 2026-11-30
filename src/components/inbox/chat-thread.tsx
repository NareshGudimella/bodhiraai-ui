"use client";

import { Fragment, useEffect, useRef, useState, useTransition } from "react";
import { heroPrimary } from "@/components/kit";
import { BrowserApiError, browserApi } from "@/lib/browser-api";
import type { ChatMessage } from "@/lib/inbox-api";
import { CharCount } from "@/components/counted-textarea";
import { L } from "@/lib/input-limits";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const dayKey = (d: Date) => Math.floor(d.getTime() / 86_400_000);

/** Legacy chat day divider: Today, Yesterday, else "June 19, 2026" (UTC, like the API's `time`). */
function dayLabel(iso: string | null, now = new Date()): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const diff = dayKey(now) - dayKey(d);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return `${MONTHS[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, "0")}, ${d.getUTCFullYear()}`;
}

export function ChatThread({
  conversationId,
  initial,
  labels = { placeholder: "Type a message…", send: "Send" },
}: {
  conversationId: number;
  initial: ChatMessage[];
  /** Composer text, translated by the page (`useShell().t`). */
  labels?: { placeholder: string; send: string };
}) {
  const [messages, setMessages] = useState(initial);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const scroller = useRef<HTMLDivElement>(null);

  // Keep the newest message in view; scrolls only the thread, never the page.
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  function send() {
    const body = draft.trim();
    if (!body || pending) return;
    setError(null);
    startTransition(async () => {
      try {
        const { data } = await browserApi<ChatMessage>(
          `/chat/${conversationId}/messages`,
          { body: { body } },
        );
        setDraft("");
        setMessages((m) => [...m, data]);
      } catch (e) {
        setError(
          e instanceof BrowserApiError
            ? (e.errors?.body?.[0] ?? e.message)
            : "Message not sent. Try again.",
        );
      }
    });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={scroller}
        className="min-h-0 flex-1 space-y-1.5 overflow-y-auto bg-page/40 px-4 py-5 sm:px-6"
        aria-live="polite"
      >
        {messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center py-10 text-center">
            <span
              aria-hidden
              className="grid size-12 place-items-center rounded-2xl bg-primary-light text-xl ring-1 ring-line"
            >
              👋
            </span>
            <p className="mt-3 text-sm font-semibold text-ink">Say hello</p>
            <p className="mt-1 text-xs text-ink-3">
              No messages yet. Write the first one below.
            </p>
          </div>
        )}
        {messages.map((m, i) => {
          const day = dayLabel(m.created_at);
          const prev = messages[i - 1];
          const next = messages[i + 1];
          const showDay =
            day !== null && (!prev || dayLabel(prev.created_at) !== day);
          // Consecutive messages from the same side group together; only the last keeps the tail.
          const tail =
            !next || next.mine !== m.mine || dayLabel(next.created_at) !== day;
          return (
            <Fragment key={m.id}>
              {showDay && (
                <p className="flex justify-center py-2">
                  <span className="rounded-full bg-card px-3 py-0.5 text-[11px] font-medium text-ink-3 shadow-xs ring-1 ring-line">
                    {day}
                  </span>
                </p>
              )}
              <div
                className={`flex ${m.mine ? "justify-end" : "justify-start"} ${tail ? "pb-1.5" : ""}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-xs sm:max-w-[70%] ${
                    m.mine
                      ? `bg-brand text-on-brand ${tail ? "rounded-br-md" : ""}`
                      : `bg-card text-ink ring-1 ring-line ${tail ? "rounded-bl-md" : ""}`
                  }`}
                >
                  <p className="whitespace-pre-line break-words">{m.body}</p>
                  <p
                    className={`mt-0.5 text-right text-[10.5px] tabular-nums ${m.mine ? "text-primary" : "text-ink-3"}`}
                  >
                    {m.time}
                    {m.mine && (
                      <span aria-label={m.read ? "Read" : "Sent"}>
                        {m.read ? " ✓✓" : " ✓"}
                      </span>
                    )}
                  </p>
                </div>
              </div>
            </Fragment>
          );
        })}
      </div>
      <form
        className="flex items-end gap-2 border-t border-line bg-card p-3"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <label htmlFor="chat-input" className="sr-only">
          Message
        </label>
        <textarea
          id="chat-input"
          rows={1}
          maxLength={L.chat}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          placeholder={labels.placeholder}
          className="max-h-40 min-h-11 flex-1 resize-none rounded-xl border border-line bg-page px-3.5 py-2.5 text-sm outline-none transition focus:border-primary focus:bg-card focus:ring-2 focus:ring-primary/30"
        />
        <button
          type="submit"
          className={`${heroPrimary} h-11 px-4 disabled:opacity-50`}
          disabled={pending || !draft.trim()}
        >
          {pending ? "…" : labels.send}
        </button>
      </form>
      <div className="bg-card px-4 empty:hidden">
        <CharCount n={draft.length} max={L.chat} />
      </div>
      {error && (
        <p role="alert" className="bg-card px-4 pb-3 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
