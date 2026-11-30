"use client";

import { useState } from "react";
import { inputClass } from "@/components/form";

import { useStartChat } from "@/components/inbox/use-chat";
import { L } from "@/lib/input-limits";

export type ContactRow = {
  start: "with-teacher" | "with-parent";
  student: { id: number; name: string };
  partner: { id: number; name: string; role_label: string | null };
};

/** "Start a chat" contacts with a search box (by parent or student name). */
export function ContactList({ contacts }: { contacts: ContactRow[] }) {
  const [query, setQuery] = useState("");
  const chat = useStartChat();
  const q = query.trim().toLowerCase();
  const shown = q
    ? contacts.filter(
        (c) =>
          c.partner.name.toLowerCase().includes(q) ||
          c.student.name.toLowerCase().includes(q),
      )
    : contacts;
  return (
    <>
      {contacts.length > 0 && (
        <label className="relative mb-3 block">
          <span className="sr-only">Search contacts</span>
          <svg
            aria-hidden
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3"
          >
            <path d="M9 15A6 6 0 1 0 9 3a6 6 0 0 0 0 12Zm4.5-1.5L17 17" />
          </svg>
          <input
            type="search"
            maxLength={L.search}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search parent or student…"
            className={`${inputClass} pl-9`}
          />
        </label>
      )}
      {shown.length ? (
        <ul className="-mx-2 space-y-0.5">
          {shown.map((c) => (
            <li key={`${c.start}-${c.student.id}-${c.partner.id}`}>
              <button
                type="button"
                disabled={chat.busy}
                onClick={() => void chat.start(c.start, c.student.id)}
                className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-primary-light"
              >
                <span
                  aria-hidden
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-light text-xs font-semibold text-brand ring-1 ring-line"
                >
                  {c.partner.name.charAt(0).toUpperCase()}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">
                    {c.partner.name}
                  </span>
                  <span className="block truncate text-xs text-ink-3">
                    {c.partner.role_label ?? "Contact"} · about {c.student.name}
                  </span>
                </span>
                <span
                  aria-hidden
                  className="text-xs font-medium text-primary-dark"
                >
                  Message
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center text-sm text-ink-3">
          {contacts.length
            ? "No contacts match your search."
            : "No new contacts."}
        </p>
      )}
      {chat.error && (
        <p role="alert" className="pt-2 text-xs text-danger">
          {chat.error}
        </p>
      )}
    </>
  );
}
