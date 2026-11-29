import Link from "next/link";
import { UiIcon } from "@/components/ui-icon";
import { cleanPath } from "@/lib/routes";
import { EmptyState, Panel, heroSecondary } from "@/components/kit";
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

type Item = Awaited<ReturnType<typeof inboxApi.notifications>>["items"][number];
const KINDS: [string, string, string][] = [
  ["assignments", "Assignments", "bg-[color-mix(in_srgb,#2563eb_12%,var(--card))] text-[#2563eb]"],
  ["grades", "Grades", "bg-success/10 text-success"],
  ["live", "Live classes", "bg-[color-mix(in_srgb,#7c3aed_12%,var(--card))] text-[#7c3aed]"],
  ["other", "Other", "bg-page text-ink-2"],
];
const kindOf = (n: Item) => {
  const t = n.type ?? "";
  // `type` is the data's own key (submission.graded, assignment.published, live_class.scheduled).
  return /graded/i.test(t) ? "grades" : /assignment|submission/i.test(t) ? "assignments" : /live/i.test(t) ? "live" : "other";
};
const DAY = 86_400_000;
const istDay = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
/** "Today", "Yesterday", "This week", "Earlier" by the day in India time (module-level so render stays pure). */
function dayGroup(iso: string | null) {
  if (!iso) return "Earlier";
  const d = istDay(new Date(iso));
  const now = Date.now();
  if (d === istDay(new Date(now))) return "Today";
  if (d === istDay(new Date(now - DAY))) return "Yesterday";
  return d > istDay(new Date(now - 7 * DAY)) ? "This week" : "Earlier";
}
function ago(iso: string | null) {
  if (!iso) return "";
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  if (m < 24 * 60) return `${Math.round(m / 60)} h ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}
const full = (iso: string | null) => (iso ? new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) : "");

/** One notification: open (marks it read and follows its link), or just mark it read. */
function Row({ n }: { n: Item }) {
  const unread = !n.read_at;
  const href = localPath(n.url);
  const tone = KINDS.find(([k]) => k === kindOf(n))?.[2] ?? "bg-page text-ink-2";
  return (
    <li className={`group relative flex items-start gap-3.5 px-5 py-4 transition hover:bg-page ${unread ? "bg-primary-light/25" : ""}`}>
      {unread && <span aria-hidden className="absolute inset-y-3 left-0 w-0.5 rounded-r bg-primary-dark" />}
      <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-xl ring-1 ring-inset ring-line ${tone}`}><UiIcon icon={n.icon} className="size-[18px]" /></span>
      <form action={markNotificationRead.bind(null, n.id, href)} className="min-w-0 flex-1">
        <button className="block w-full text-left after:absolute after:inset-0">
          <span className={`flex items-center gap-2 text-sm text-ink ${unread ? "font-semibold" : "font-medium"}`}>
            {n.title ?? "Notification"}
            {unread && <span className="size-2 shrink-0 rounded-full bg-primary-dark" aria-label="Unread" />}
          </span>
          {n.body && <span className="mt-0.5 line-clamp-2 block text-[13px] text-ink-2">{n.body}</span>}
          <span className="mt-1 block text-xs text-ink-3" title={full(n.created_at)}>{ago(n.created_at)}</span>
        </button>
      </form>
      <div className="relative z-10 flex shrink-0 items-center gap-1.5 self-center">
        {unread && (
          <form action={markNotificationRead.bind(null, n.id, null)}>
            <button className="rounded-lg px-2.5 py-1 text-xs font-medium text-ink-2 opacity-0 ring-1 ring-line transition hover:bg-card hover:text-ink focus:opacity-100 group-hover:opacity-100">Mark read</button>
          </form>
        )}
        {href && <span aria-hidden className="text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-ink">›</span>}
      </div>
    </li>
  );
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

/**
 * Shared /<role>/notifications page body. not in legacy (2026-11-29): All / Unread and kind
 * filters with counts, grouped by day, relative times, mark one read without opening it.
 */
export async function NotificationsView({ basePath, page, filter, category }: { basePath: string; page: number; filter?: string; category?: string }) {
  const unreadOnly = filter === "unread";
  const kind = KINDS.some(([k]) => k === category) ? category : undefined;
  const { items, meta } = await inboxApi.notifications(page, { unread: unreadOnly, category: kind, counts: true });
  const cats = meta.categories ?? {};
  const all = Object.values(cats).reduce((n, c) => n + c.total, 0) || meta.total;
  const href = (next: Record<string, string>) => {
    const p = new URLSearchParams({ ...(unreadOnly && { filter: "unread" }), ...(kind && { category: kind }), ...next });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `${basePath}${p.size ? `?${p}` : ""}`;
  };
  const groups = ["Today", "Yesterday", "This week", "Earlier"].map((g) => [g, items.filter((n) => dayGroup(n.created_at) === g)] as const).filter(([, l]) => l.length);
  const chip = (on: boolean) => `inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition ${on ? "bg-ink text-card ring-ink" : "bg-card text-ink-2 ring-line hover:bg-page hover:text-ink"}`;

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-4">
          <span aria-hidden className="relative grid size-12 place-items-center rounded-2xl bg-card text-ink-2 shadow-card ring-1 ring-line">
            <UiIcon icon="🔔" className="size-6" />
            {meta.unread_count > 0 && <span className="absolute -right-1.5 -top-1.5 grid min-w-5 place-items-center rounded-full bg-primary-dark px-1 text-[11px] font-semibold text-white">{meta.unread_count > 99 ? "99+" : meta.unread_count}</span>}
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">Notifications</h1>
            <p className="text-sm text-ink-2">{meta.unread_count ? `${plural(meta.unread_count, "unread notification")} · ${all} in total` : "You're all caught up."}</p>
          </div>
        </div>
        {meta.unread_count > 0 && (
          <form action={markAllNotificationsRead}>
            <button className={heroSecondary}>✓ Mark all as read</button>
          </form>
        )}
      </header>

      <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-card p-3 shadow-card ring-1 ring-line">
        <nav aria-label="Read state" className="flex rounded-lg bg-page p-0.5 ring-1 ring-inset ring-line">
          {([["", "All", all], ["unread", "Unread", meta.unread_count]] as const).map(([v, label, n]) => (
            <Link key={label} href={href({ filter: v, page: "" })} aria-current={(v === "unread") === unreadOnly ? "page" : undefined}
              className={`rounded-md px-3 py-1 text-sm font-medium transition ${(v === "unread") === unreadOnly ? "bg-card text-ink shadow-sm ring-1 ring-line" : "text-ink-2 hover:text-ink"}`}>
              {label} <span className="text-xs text-ink-3">{n}</span>
            </Link>
          ))}
        </nav>
        <span aria-hidden className="mx-1 h-5 w-px bg-line" />
        <nav aria-label="Kind" className="flex flex-wrap gap-1.5">
          <Link href={href({ category: "", page: "" })} className={chip(!kind)}>All kinds</Link>
          {KINDS.filter(([k]) => (cats[k]?.total ?? 0) > 0).map(([k, label]) => (
            <Link key={k} href={href({ category: k, page: "" })} className={chip(kind === k)}>
              {label}
              <span className={kind === k ? "text-card/70" : "text-ink-3"}>{unreadOnly ? cats[k].unread : cats[k].total}</span>
            </Link>
          ))}
        </nav>
      </div>

      {groups.length ? (
        groups.map(([g, list]) => (
          <section key={g} aria-label={g}>
            <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-[0.12em] text-ink-3">{g}</h2>
            <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line">
              {list.map((n) => <Row key={n.id} n={n} />)}
            </ul>
          </section>
        ))
      ) : (
        <Panel>
          <EmptyState
            icon="🔔"
            title={unreadOnly ? "No unread notifications" : kind ? `No ${KINDS.find(([k]) => k === kind)?.[1].toLowerCase()} notifications` : "No notifications yet"}
            hint={unreadOnly || kind ? "You're all caught up here." : "Updates about assignments, grades and messages will show here."}
            action={(unreadOnly || kind) && <Link href={basePath} className={heroSecondary}>Show all</Link>}
          />
        </Panel>
      )}

      {meta.last_page > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between gap-3">
          {page > 1 ? <Link className={heroSecondary} href={href({ page: String(page - 1) })}>← Newer</Link> : <span />}
          <span className="text-xs text-ink-3">Page {page} of {meta.last_page} · {meta.total} shown by this filter</span>
          {page < meta.last_page ? <Link className={heroSecondary} href={href({ page: String(page + 1) })}>Older →</Link> : <span />}
        </nav>
      )}
    </div>
  );
}
