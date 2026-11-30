"use client";

import { cleanPath } from "@/lib/routes";
import Link from "next/link";
import {
  EmptyState,
  PageHero,
  Panel,
  StatusPill,
  heroPrimary,
  heroSecondary,
  rowClass,
  rowLinkClass,
} from "@/components/kit";
import { useShell } from "@/components/client-shell";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import type { Lead, Post, StudioOverview } from "@/lib/cms-api";
import { mjY } from "@/lib/money";
import { Chevron, capital, statusTone } from "./studio-ui";

// 2026-11-30: loaded in the browser (not in legacy)
type Dashboard = {
  stats: { label: string; value: number; href: string }[];
  content: { label: string; value: number; href: string }[];
  recent_messages: Lead[];
  recent_posts: Post[];
  overview: StudioOverview;
};

/** Legacy Cms\DashboardController. */
export function CmsDashboardClient() {
  const { user } = useShell();
  const { data, gate } = usePageData<Dashboard>(
    "/cms",
    { with: "overview" },
    "the dashboard",
  );
  if (gate) return gate;
  if (!data || !user) return <PageSkeleton />;
  const { stats, content, recent_messages, recent_posts, overview: ov } = data;
  // Legacy linked "Student enquiries" nowhere ('#'); /super/enquiries is for super admins only.
  // The API still sends the pages' own paths: shown as clean URLs (lib/routes.ts).
  const canOpen = (href: string) =>
    !href.startsWith("/super") || user.role === "super_admin";
  const to = (href: string) => cleanPath(href) ?? href;
  // The API hides lead stats and messages from everyone but the super admin.
  const leads = user.role === "super_admin";
  const mb = (b: number) =>
    b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${Math.round(b / 1e6)} MB`;
  const seoGaps = ov.seo.pages_missing_meta + ov.seo.posts_missing_meta;
  const snippet = (t: string, n = 70) =>
    t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Web Studio"
        title="Your marketing site"
        subtitle="Pages, blog, collections and leads for the public website at a glance."
        actions={
          <>
            <Link href="/app/website/posts/new" className={heroSecondary}>
              ✍️ New post
            </Link>
            <Link href="/app/website/pages" className={heroPrimary}>
              📄 Manage pages
            </Link>
          </>
        }
        stats={[
          ...stats.map((s) => ({
            label: s.label,
            value: canOpen(s.href) ? (
              <Link
                href={to(s.href)}
                className="hover:text-brand hover:underline"
              >
                {s.value.toLocaleString("en-IN")}
              </Link>
            ) : (
              s.value.toLocaleString("en-IN")
            ),
            hint:
              s.label === "Blog posts"
                ? `${ov.posts_last_30d} in the last 30 days`
                : s.label === "Published pages" && ov.drafts.pages
                  ? `${ov.drafts.pages} not published`
                  : s.value === 0
                    ? "none yet"
                    : undefined,
          })),
          ...(leads
            ? []
            : [
                {
                  label: "Drafts",
                  value: (
                    <Link
                      href="/app/website/posts?status=draft"
                      className="hover:text-brand hover:underline"
                    >
                      {ov.drafts.posts}
                    </Link>
                  ),
                  hint: ov.drafts.scheduled_posts
                    ? `${ov.drafts.scheduled_posts} scheduled`
                    : "blog posts",
                },
                {
                  label: "Post views",
                  value: ov.post_views.toLocaleString("en-IN"),
                  hint: "all time",
                },
              ]),
        ]}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Link
          href="/app/website/seo"
          className="group rounded-2xl bg-card p-4 shadow-card ring-1 ring-line transition hover:ring-brand/40"
        >
          <p className="text-xs font-medium text-ink-3">SEO gaps</p>
          <p
            className={`mt-1 text-2xl font-semibold tabular-nums ${seoGaps ? "text-warning" : "text-ink"}`}
          >
            {seoGaps}
          </p>
          <p className="text-xs text-ink-3">
            {seoGaps
              ? `${ov.seo.pages_missing_meta} pages · ${ov.seo.posts_missing_meta} posts missing a meta title or description`
              : "Every published page and post has meta tags"}
          </p>
        </Link>
        <Link
          href="/app/website/posts"
          className="group rounded-2xl bg-card p-4 shadow-card ring-1 ring-line transition hover:ring-brand/40"
        >
          <p className="text-xs font-medium text-ink-3">
            Posts without a cover
          </p>
          <p
            className={`mt-1 text-2xl font-semibold tabular-nums ${ov.seo.posts_without_cover ? "text-warning" : "text-ink"}`}
          >
            {ov.seo.posts_without_cover}
          </p>
          <p className="text-xs text-ink-3">
            Covers show on the blog and when shared
          </p>
        </Link>
        <Link
          href="/app/website/media"
          className="group rounded-2xl bg-card p-4 shadow-card ring-1 ring-line transition hover:ring-brand/40"
        >
          <p className="text-xs font-medium text-ink-3">Media library</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">
            {ov.media.files.toLocaleString("en-IN")}
          </p>
          <p className="text-xs text-ink-3">{mb(ov.media.bytes)} stored</p>
        </Link>
        <Link
          href="/app/website/menus"
          className="group rounded-2xl bg-card p-4 shadow-card ring-1 ring-line transition hover:ring-brand/40"
        >
          <p className="text-xs font-medium text-ink-3">Navigation</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-ink">
            {ov.menu_items}
          </p>
          <p className="text-xs text-ink-3">
            menu items · {ov.social_links} social links
          </p>
        </Link>
      </div>

      <div className="grid items-start gap-6 [&>*]:min-w-0 lg:grid-cols-3">
        <Panel title="Content" subtitle="Website collections" flush>
          <ul className="divide-y divide-line text-sm">
            {ov.collections.map((c) => (
              <li key={c.label} className={`${rowClass} items-center py-3`}>
                <Link href={to(c.href)} className={`${rowLinkClass} flex-1`}>
                  {c.label}
                </Link>
                {c.hidden > 0 && (
                  <StatusPill tone="neutral">{c.hidden} hidden</StatusPill>
                )}
                <span
                  className={`tabular-nums font-semibold ${c.total ? "text-ink" : "text-warning"}`}
                >
                  {c.total || "None"}
                </span>
                <Chevron />
              </li>
            ))}
            {content
              .filter((c) => !ov.collections.some((o) => o.label === c.label))
              .map((c) => (
                <li key={c.label} className={`${rowClass} items-center py-3`}>
                  {canOpen(c.href) ? (
                    <Link
                      href={to(c.href)}
                      className={`${rowLinkClass} flex-1`}
                    >
                      {c.label}
                    </Link>
                  ) : (
                    <span className="flex-1 font-medium text-ink">
                      {c.label}
                    </span>
                  )}
                  <span
                    className={`tabular-nums font-semibold ${c.value ? "text-ink" : "text-warning"}`}
                  >
                    {c.value || "None"}
                  </span>
                  {canOpen(c.href) && <Chevron />}
                </li>
              ))}
          </ul>
        </Panel>

        {leads && (
          <Panel
            title="Recent messages"
            subtitle="From the contact form"
            flush
            action={
              <Link
                href="/app/website/contacts"
                className="text-xs font-semibold text-brand hover:underline"
              >
                View all
              </Link>
            }
          >
            {recent_messages.length ? (
              <ul className="divide-y divide-line text-sm">
                {recent_messages.map((m) => (
                  <li key={m.id} className="space-y-1 px-5 py-3">
                    <span className="flex items-center justify-between gap-2">
                      <span className="min-w-0 truncate font-medium text-ink">
                        {m.name}{" "}
                        <span className="font-normal text-ink-3">
                          · {m.email}
                        </span>
                      </span>
                      <StatusPill tone={statusTone(m.status)}>
                        {capital(m.status)}
                      </StatusPill>
                    </span>
                    <span className="block truncate text-xs text-ink-3">
                      {snippet(String(m.message || m.subject || ""))} ·{" "}
                      {mjY(m.created_at)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon="📥"
                title="No messages yet"
                hint="Contact form messages show up here."
              />
            )}
          </Panel>
        )}

        <Panel
          title="Recent posts"
          subtitle="Latest blog articles"
          flush
          action={
            <Link
              href="/app/website/posts"
              className="text-xs font-semibold text-brand hover:underline"
            >
              All posts
            </Link>
          }
        >
          {recent_posts.length ? (
            <ul className="divide-y divide-line text-sm">
              {recent_posts.map((p) => (
                <li key={p.id} className={rowClass}>
                  <span className="min-w-0 flex-1">
                    <Link
                      href={`/app/website/posts/${p.slug}`}
                      className={`${rowLinkClass} block truncate`}
                    >
                      {p.title}
                    </Link>
                    <span className="block text-xs text-ink-3">
                      {p.category?.name ?? "Uncategorised"}
                    </span>
                  </span>
                  <StatusPill tone={statusTone(p.status)}>
                    {capital(p.status)}
                  </StatusPill>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              icon="✍️"
              title="No posts yet"
              action={
                <Link href="/app/website/posts/new" className={heroPrimary}>
                  + New post
                </Link>
              }
            />
          )}
        </Panel>

        {!leads && (
          <Panel title="Most read" subtitle="Published posts by views" flush>
            {ov.top_posts.length ? (
              <ul className="divide-y divide-line text-sm">
                {ov.top_posts.map((p, i) => (
                  <li key={p.id} className={`${rowClass} items-center py-3`}>
                    <span className="w-4 text-center text-xs font-semibold tabular-nums text-ink-3">
                      {i + 1}
                    </span>
                    <Link
                      href={`/app/website/posts/${p.slug}`}
                      className={`${rowLinkClass} min-w-0 flex-1 truncate`}
                    >
                      {p.title}
                    </Link>
                    <span className="tabular-nums text-xs text-ink-2">
                      {p.views.toLocaleString("en-IN")} views
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon="📈" title="No published posts yet" />
            )}
          </Panel>
        )}
      </div>
    </div>
  );
}
