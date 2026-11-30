"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BrowserApiError, browserApi } from "@/lib/browser-api";
import type { inboxApi } from "@/lib/inbox-api";
import { useBrowserData } from "@/lib/use-browser-data";

/** 2026-11-30: loaded in the browser (not in legacy). Chat data hooks shared by the teacher and parent pages. */
export type Conversations = Awaited<ReturnType<typeof inboxApi.conversations>>;
export type Contacts = Awaited<ReturnType<typeof inboxApi.contacts>>;

/** The conversation list and the "start a chat" contacts (two requests, as the server page made). */
export function useChatLists() {
  const c = useBrowserData<Conversations>("/chat");
  const k = useBrowserData<Contacts>("/chat/contacts");
  return {
    conversations: c.data,
    contacts: k.data,
    loading: c.loading || k.loading,
    error: c.error ?? k.error,
    reload: () => void Promise.all([c.reload(), k.reload()]),
  };
}

/** Open (or create) a conversation from the contacts list, then go to it (was the `startChat` Server Action). */
export function useStartChat() {
  const router = useRouter();
  const [state, setState] = useState<{ busy: boolean; error: string | null }>({
    busy: false,
    error: null,
  });
  const start = async (
    kind: "with-teacher" | "with-parent",
    studentId: number,
  ) => {
    if (state.busy) return;
    setState({ busy: true, error: null });
    try {
      const { data } = await browserApi<{ id: number; public_id?: string }>(
        `/chat/${kind}/${studentId}`,
        { method: "POST" },
      );
      router.push(`/app/messages/${data.public_id ?? data.id}`);
    } catch (e) {
      setState({
        busy: false,
        error:
          e instanceof BrowserApiError
            ? e.message
            : "Could not start the chat. Try again.",
      });
      return;
    }
    setState({ busy: false, error: null });
  };
  return { ...state, start };
}
