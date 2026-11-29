import Link from "next/link";
import { cleanPath } from "@/lib/routes";
import { EmptyState, Panel, heroSecondary } from "@/components/kit";
import { PageHeader } from "@/components/ui";
import { markAllNotificationsRead, markNotificationRead } from "@/lib/inbox-actions";
import { inboxApi } from "@/lib/inbox-api";
import { safeNextPath } from "@/lib/safe-path";

/** Keep notification links inside this app (legacy rows carry the old host). */
const localPath = (url: string | null) => {
  if (!url) return null;
  try {
    const u = new URL(url, "http://local");
    // Stored links use the pages' own paths; shown as clean URLs (lib/routes.ts).
    return safeNextPath(`${cleanPath(u.pathname) ?? u.pathname}${u.search}`); // security: not in legacy (no //host)
  } catch {
    return null;
  }
};

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) : "";

type Item = Awaited<ReturnType<typeof inboxApi.notifications>>["items"][number];

/** One notification: a button that marks it read and follows its link. */
function Row({ n }: { n: Item }) {
  const unread = !n.read_at;
  return (
    <li>
      <form action={markNotificationRead.bind(null, n.id, localPath(n.url))}>
        <button className={`flex w-full items-start gap-3.5 px-5 py-3.5 text-left transition hover:bg-primary-light/40 ${unread ? "" : "opacity-75 hover:opacity-100"}`}>
          <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-xl text-lg ring-1 ring-inset ${unread ? "bg-primary-light ring-primary/30" : "bg-page ring-line"}`}>{n.icon}</span>
          <span className="min-w-0 flex-1">
            <span className={`block text-sm text-ink ${unread ? "font-semibold" : "font-medium"}`}>{n.title}</span>
            {n.body && <span className="mt-0.5 block truncate text-[13px] text-ink-2">{n.body}</span>}
            <span className="mt-1 block text-xs text-ink-3">{when(n.created_at)}</span>
          </span>
          {unread && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary-dark" aria-label="Unread" />}
        </button>
      </form>
    </li>
  );
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** Shared /<role>/notifications page body: unread first, then earlier ones, newest first in each. */
export async function NotificationsView({ basePath, page }: { basePath: string; page: number }) {
  const { items, meta } = await inboxApi.notifications(page);
  const unread = items.filter((n) => !n.read_at);
  const read = items.filter((n) => n.read_at);
  return (
    <>
      <PageHeader
        title="Notifications"
        subtitle={meta.unread_count ? `${meta.unread_count} unread` : "You're all caught up."}
        action={
          meta.unread_count > 0 ? (
            <form action={markAllNotificationsRead}>
              <button className={heroSecondary}>✓ Mark all read</button>
            </form>
          ) : undefined
        }
      />
      {items.length ? (
        <div className="max-w-3xl space-y-6">
          {unread.length > 0 && (
            <Panel title="Unread" subtitle={plural(unread.length, "notification") + " on this page"} flush>
              <ul className="divide-y divide-line">{unread.map((n) => <Row key={n.id} n={n} />)}</ul>
            </Panel>
          )}
          {read.length > 0 && (
            <Panel title={unread.length ? "Earlier" : "All notifications"} subtitle={plural(read.length, "notification") + (meta.last_page > 1 ? ` on this page, ${meta.total} in total` : "")} flush>
              <ul className="divide-y divide-line">{read.map((n) => <Row key={n.id} n={n} />)}</ul>
            </Panel>
          )}
        </div>
      ) : (
        <Panel className="max-w-3xl">
          <EmptyState icon="🔔" title="No notifications yet" hint="Updates about classes, assignments and messages will show here." />
        </Panel>
      )}
      {meta.last_page > 1 && (
        <nav aria-label="Pages" className="mt-6 flex max-w-3xl items-center justify-between gap-3">
          {page > 1 ? <Link className={heroSecondary} href={`${basePath}?page=${page - 1}`}>← Newer</Link> : <span />}
          <span className="text-xs text-ink-3">Page {page} of {meta.last_page}</span>
          {page < meta.last_page ? <Link className={heroSecondary} href={`${basePath}?page=${page + 1}`}>Older →</Link> : <span />}
        </nav>
      )}
    </>
  );
}
