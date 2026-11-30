"use client";

// 2026-11-30: loaded in the browser (not in legacy)

import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { useSearchParams } from "next/navigation";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { Pagination } from "@/components/list-tools";
import {
  EmptyState,
  PageHero,
  Panel,
  Segmented,
  StatusPill,
  heroPrimary,
  rowClass,
  rowLinkClass,
} from "@/components/kit";
import { deletePost } from "@/lib/cms-actions";
import type { Category, Post } from "@/lib/cms-api";
import type { PageMeta } from "@/lib/admin-api";
import { mediaUrlBrowser as mediaUrl } from "@/lib/media-browser";
import { mjY } from "@/lib/money";
import { pickParams, useAfterAction, useStatusCounts } from "../studio-browser";
import { capital, dangerButton, plural, statusTone } from "../studio-ui";

const STATUSES = ["draft", "scheduled", "published"] as const;

/** Legacy `cms.posts.index` (status and category filters; "Success Stories" is the category view). */
export function CmsPostsClient() {
  const params = pickParams(useSearchParams(), ["status", "category", "page"]);
  const status = params.get("status") ?? "";
  const category = params.get("category") ?? "";
  const list = usePageData<Post[]>(
    "/cms/posts",
    Object.fromEntries(params),
    "the posts",
  );
  const options = usePageData<{ categories: Category[]; tags: unknown[] }>(
    "/cms/posts/options",
    {},
    "the posts",
  );
  const tabs = useStatusCounts(
    "/cms/posts",
    STATUSES,
    category ? { category } : {},
  );
  const after = useAfterAction(() => {
    void list.reload();
    tabs.reload();
  });
  const gate = list.gate ?? options.gate;
  if (gate) return gate;
  if (!list.data || !options.data || !tabs.counts) return <PageSkeleton />;
  const posts = list.data;
  const meta = list.meta as unknown as PageMeta;
  const { categories } = options.data;
  const counts = tabs.counts;
  const all = STATUSES.reduce((n, s) => n + (counts[s] ?? 0), 0);
  const href = (next: Record<string, string>) => {
    const p = new URLSearchParams({
      ...(status && { status }),
      ...(category && { category }),
      ...next,
    });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return p.size ? `/app/website/posts?${p}` : "/app/website/posts";
  };
  const categoryName = categories.find((c) => c.slug === category)?.name;
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Blog"
        title={categoryName ?? "Posts"}
        subtitle={
          categoryName
            ? "Posts in this category"
            : "Blog articles and success stories"
        }
        actions={
          <Link href="/app/website/posts/new" className={heroPrimary}>
            + New post
          </Link>
        }
        stats={[
          {
            label: "Posts",
            value: all,
            hint: categoryName
              ? `in ${categoryName}`
              : `${plural(categories.length, "category", "categories")}`,
          },
          { label: "Published", value: counts.published ?? "—" },
          { label: "Scheduled", value: counts.scheduled ?? "—" },
          { label: "Drafts", value: counts.draft ?? "—" },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Post status"
          items={[
            {
              key: "all",
              href: href({ status: "" }),
              on: !status,
              label: "All",
              count: all,
            },
            ...STATUSES.map((s) => ({
              key: s,
              href: href({ status: s }),
              on: status === s,
              label: capital(s),
              count: counts[s],
            })),
          ]}
        />
        {categories.length > 0 && (
          <Segmented
            label="Category"
            items={[
              {
                key: "all",
                href: href({ category: "" }),
                on: !category,
                label: "All categories",
              },
              ...categories.map((c) => ({
                key: c.slug,
                href: href({ category: c.slug }),
                on: category === c.slug,
                label: c.name,
              })),
            ]}
          />
        )}
      </div>
      <Panel flush>
        {posts.length ? (
          <ul className="divide-y divide-line">
            {posts.map((p) => (
              <li
                key={p.id}
                className={`${rowClass} flex-wrap items-center sm:flex-nowrap`}
              >
                {p.cover_image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element -- stored media on another origin
                  <img
                    src={mediaUrl(p.cover_image_url) ?? p.cover_image_url}
                    alt=""
                    className="h-10 w-14 shrink-0 rounded-lg bg-page object-cover ring-1 ring-line sm:h-12 sm:w-20"
                  />
                ) : (
                  <span
                    aria-hidden
                    className="flex h-10 w-14 shrink-0 items-center justify-center rounded-lg bg-page text-ink-3 ring-1 ring-line sm:h-12 sm:w-20"
                  >
                    ✍️
                  </span>
                )}
                <span className="min-w-0 flex-1 basis-52">
                  <Link
                    href={`/app/website/posts/${p.slug}`}
                    className={`${rowLinkClass} line-clamp-2`}
                  >
                    {p.title}
                  </Link>
                  <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-ink-3">
                    <span>{p.category?.name ?? "Uncategorised"}</span>
                    <span>{p.author?.name ?? "—"}</span>
                    <span>
                      {p.published_at ? mjY(p.published_at) : "Not published"}
                    </span>
                    <span>{plural(p.views ?? 0, "view")}</span>
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:pl-[4.5rem]">
                  {p.is_featured && (
                    <StatusPill tone="neutral">★ Featured</StatusPill>
                  )}
                  <StatusPill tone={statusTone(p.status)}>
                    {capital(p.status)}
                  </StatusPill>
                  <ConfirmButton
                    action={after(deletePost.bind(null, p.slug))}
                    message="Delete this post?"
                    className={dangerButton}
                  >
                    Delete
                  </ConfirmButton>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon="✍️"
            title={
              status || category
                ? "No posts match these filters"
                : "No posts yet"
            }
            hint={
              status || category ? "Try another status or category." : undefined
            }
            action={
              !status && !category ? (
                <Link href="/app/website/posts/new" className={heroPrimary}>
                  + New post
                </Link>
              ) : undefined
            }
          />
        )}
      </Panel>
      <Pagination
        base="/app/website/posts"
        params={params}
        page={meta.current_page}
        lastPage={meta.last_page}
        perPage={meta.per_page}
        total={meta.total}
      />
    </div>
  );
}
