import 'server-only';
import { apiEnvelope } from './api';
import { load } from './load';
import { seg } from '@/lib/api-path';

/** Chat (/api/v1/chat, teacher ↔ parent) and notifications (/api/v1/me/notifications). */

export type Partner = { id: number; public_id?: string; name: string; role: string; role_label: string | null; avatar: string | null };

export type ChatMessage = { id: number; body: string; mine: boolean; read: boolean; created_at: string | null; time: string | null };

export type Notification = {
  id: string;
  type: string | null;
  icon: string;
  title: string | null;
  body: string | null;
  url: string | null;
  read_at: string | null;
  created_at: string | null;
};

export type NotificationPage = {
  items: Notification[];
  meta: { current_page: number; last_page: number; total: number; unread_count: number; categories?: Record<string, { total: number; unread: number }> };
};

export const inboxApi = {
  conversations: () =>
    load<
      {
        id: number;
        public_id?: string;
        partner: Partner | null;
        last_message_at: string | null;
        unread_count: number;
        preview: { body: string; mine: boolean; time: string | null } | null;
      }[]
    >('/chat'),
  contacts: () =>
    load<{ start: 'with-teacher' | 'with-parent'; student: { id: number; name: string }; partner: Partner }[]>(
      '/chat/contacts',
    ),
  conversation: (id: string) =>
    load<{ conversation: { id: number; public_id?: string; partner: Partner | null }; messages: ChatMessage[] }>(`/chat/${seg(id)}`),
  /** not in legacy (2026-11-29): `unread`, `category` and the per-kind counts (`with=categories`). */
  notifications: async (page = 1, opts: { unread?: boolean; category?: string; counts?: boolean } = {}): Promise<NotificationPage> => {
    const q = new URLSearchParams({ page: String(page), ...(opts.unread && { filter: 'unread' }), ...(opts.category && { category: opts.category }), ...(opts.counts && { with: 'categories' }) });
    const { data, meta } = await apiEnvelope<Notification[]>(`/me/notifications?${q}`);
    return { items: data, meta: meta as NotificationPage['meta'] };
  },
};
