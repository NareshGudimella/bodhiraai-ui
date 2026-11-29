import type { Metadata } from "next";
import { cleanPath } from "@/lib/routes";
import Link from "next/link";
import { EmptyState, PageHero, Panel, StatusPill, heroPrimary, heroSecondary, rowClass, rowLinkClass } from "@/components/kit";
import { cmsApi } from "@/lib/cms-api";
import { getCurrentUser } from "@/lib/dal";
import { mjY } from "@/lib/money";
import { requireRole } from "@/lib/dal";
import { STUDIO } from "@/lib/roles";
import { Chevron, capital, statusTone } from "./studio-ui";

export const metadata: Metadata = { title: "Web Studio" };

/** Legacy Cms\DashboardController. */
export default async function CmsDashboardPage() {
  await requireRole(...STUDIO);
  const [{ stats, content, recent_messages, recent_posts }, user] = await Promise.all([cmsApi.dashboard(), getCurrentUser()]);
  // Legacy linked "Student enquiries" nowhere ('#'); /super/enquiries is for super admins only.
  // The API still sends the pages' own paths: shown as clean URLs (lib/routes.ts).
  const canOpen = (href: string) => !href.startsWith("/super") || user.role === "super_admin";
  const to = (href: string) => cleanPath(href) ?? href;
  // The API hides lead stats and messages from everyone but the super admin.
  const leads = user.role === "super_admin";
  const snippet = (t: string, n = 70) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Web Studio"
        title="Your marketing site"
        subtitle="Pages, blog, collections and leads for the public website at a glance."
        actions={
          <>
            <Link href="/website/posts/new" className={heroSecondary}>✍️ New post</Link>
            <Link href="/website/pages" className={heroPrimary}>📄 Manage pages</Link>
          </>
        }
        stats={stats.map((s) => ({
          label: s.label,
          value: canOpen(s.href) ? <Link href={to(s.href)} className="hover:text-brand hover:underline">{s.value.toLocaleString("en-IN")}</Link> : s.value.toLocaleString("en-IN"),
          hint: s.value === 0 ? "none yet" : undefined,
        }))}
      />

      <div className={`grid items-start gap-6 [&>*]:min-w-0 ${leads ? "lg:grid-cols-3" : "lg:grid-cols-[1fr_2fr]"}`}>
        <Panel title="Content" subtitle="Website collections" flush>
          <ul className="divide-y divide-line text-sm">
            {content.map((c) => (
              <li key={c.label} className={`${rowClass} items-center py-3`}>
                {canOpen(c.href) ? <Link href={to(c.href)} className={`${rowLinkClass} flex-1`}>{c.label}</Link> : <span className="flex-1 font-medium text-ink">{c.label}</span>}
                <span className={`tabular-nums font-semibold ${c.value ? "text-ink" : "text-warning"}`}>{c.value || "None"}</span>
                {canOpen(c.href) && <Chevron />}
              </li>
            ))}
          </ul>
        </Panel>

        {leads && (
          <Panel title="Recent messages" subtitle="From the contact form" flush action={<Link href="/website/contacts" className="text-xs font-semibold text-brand hover:underline">View all</Link>}>
            {recent_messages.length ? (
              <ul className="divide-y divide-line text-sm">
                {recent_messages.map((m) => (
                  <li key={m.id} className="space-y-1 px-5 py-3">
                    <span className="flex items-center justify-between gap-2">
                      <span className="min-w-0 truncate font-medium text-ink">{m.name} <span className="font-normal text-ink-3">· {m.email}</span></span>
                      <StatusPill tone={statusTone(m.status)}>{capital(m.status)}</StatusPill>
                    </span>
                    <span className="block truncate text-xs text-ink-3">{snippet(String(m.message || m.subject || ""))} · {mjY(m.created_at)}</span>
                  </li>
                ))}
              </ul>
            ) : <EmptyState icon="📥" title="No messages yet" hint="Contact form messages show up here." />}
          </Panel>
        )}

        <Panel title="Recent posts" subtitle="Latest blog articles" flush action={<Link href="/website/posts" className="text-xs font-semibold text-brand hover:underline">All posts</Link>}>
          {recent_posts.length ? (
            <ul className="divide-y divide-line text-sm">
              {recent_posts.map((p) => (
                <li key={p.id} className={rowClass}>
                  <span className="min-w-0 flex-1">
                    <Link href={`/website/posts/${p.slug}`} className={`${rowLinkClass} block truncate`}>{p.title}</Link>
                    <span className="block text-xs text-ink-3">{p.category?.name ?? "Uncategorised"}</span>
                  </span>
                  <StatusPill tone={statusTone(p.status)}>{capital(p.status)}</StatusPill>
                </li>
              ))}
            </ul>
          ) : <EmptyState icon="✍️" title="No posts yet" action={<Link href="/website/posts/new" className={heroPrimary}>+ New post</Link>} />}
        </Panel>
      </div>
    </div>
  );
}
