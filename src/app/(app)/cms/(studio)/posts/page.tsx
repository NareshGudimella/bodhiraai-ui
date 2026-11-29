import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { Pagination, toParams } from "@/components/list-tools";
import { EmptyState, PageHero, Panel, Segmented, StatusPill, heroPrimary, rowClass, rowLinkClass } from "@/components/kit";
import { deletePost } from "@/lib/cms-actions";
import { cmsApi } from "@/lib/cms-api";
import { mediaUrl } from "@/lib/media";
import { mjY } from "@/lib/money";
import { requireRole } from "@/lib/dal";
import { WEBSITE } from "@/lib/roles";
import { statusCounts } from "../leads";
import { capital, dangerButton, plural, statusTone } from "../studio-ui";

export const metadata: Metadata = { title: "Posts" };
const STATUSES = ["draft", "scheduled", "published"] as const;

/** Legacy `cms.posts.index` (status and category filters; "Success Stories" is the category view). */
export default async function CmsPostsPage({ searchParams }: PageProps<"/cms/posts">) {
  await requireRole(...WEBSITE);
  const params = toParams(await searchParams, ["status", "category", "page"]);
  const status = params.get("status") ?? "";
  const category = params.get("category") ?? "";
  const [{ data: posts, meta }, { categories }, counts] = await Promise.all([
    cmsApi.posts(params),
    cmsApi.postOptions(),
    statusCounts(STATUSES, cmsApi.posts, category ? { category } : {}),
  ]);
  const all = STATUSES.reduce((n, s) => n + (counts[s] ?? 0), 0);
  const href = (next: Record<string, string>) => {
    const p = new URLSearchParams({ ...(status && { status }), ...(category && { category }), ...next });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return p.size ? `/app/website/posts?${p}` : "/app/website/posts";
  };
  const categoryName = categories.find((c) => c.slug === category)?.name;
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Blog"
        title={categoryName ?? "Posts"}
        subtitle={categoryName ? "Posts in this category" : "Blog articles and success stories"}
        actions={<Link href="/app/website/posts/new" className={heroPrimary}>+ New post</Link>}
        stats={[
          { label: "Posts", value: all, hint: categoryName ? `in ${categoryName}` : `${plural(categories.length, "category", "categories")}` },
          { label: "Published", value: counts.published ?? "—" },
          { label: "Scheduled", value: counts.scheduled ?? "—" },
          { label: "Drafts", value: counts.draft ?? "—" },
        ]}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Post status"
          items={[{ key: "all", href: href({ status: "" }), on: !status, label: "All", count: all }, ...STATUSES.map((s) => ({ key: s, href: href({ status: s }), on: status === s, label: capital(s), count: counts[s] }))]}
        />
        {categories.length > 0 && (
          <Segmented
            label="Category"
            items={[{ key: "all", href: href({ category: "" }), on: !category, label: "All categories" }, ...categories.map((c) => ({ key: c.slug, href: href({ category: c.slug }), on: category === c.slug, label: c.name }))]}
          />
        )}
      </div>
      <Panel flush>
        {posts.length ? (
          <ul className="divide-y divide-line">
            {posts.map((p) => (
              <li key={p.id} className={`${rowClass} flex-wrap items-center sm:flex-nowrap`}>
                {p.cover_image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element -- stored media on another origin
                  <img src={mediaUrl(p.cover_image_url) ?? p.cover_image_url} alt="" className="h-10 w-14 shrink-0 rounded-lg bg-page object-cover ring-1 ring-line sm:h-12 sm:w-20" />
                ) : (
                  <span aria-hidden className="flex h-10 w-14 shrink-0 items-center justify-center rounded-lg bg-page text-ink-3 ring-1 ring-line sm:h-12 sm:w-20">✍️</span>
                )}
                <span className="min-w-0 flex-1 basis-52">
                  <Link href={`/app/website/posts/${p.slug}`} className={`${rowLinkClass} line-clamp-2`}>{p.title}</Link>
                  <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-ink-3">
                    <span>{p.category?.name ?? "Uncategorised"}</span>
                    <span>{p.author?.name ?? "—"}</span>
                    <span>{p.published_at ? mjY(p.published_at) : "Not published"}</span>
                    <span>{plural(p.views ?? 0, "view")}</span>
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:pl-[4.5rem]">
                  {p.is_featured && <StatusPill tone="neutral">★ Featured</StatusPill>}
                  <StatusPill tone={statusTone(p.status)}>{capital(p.status)}</StatusPill>
                  <ConfirmButton action={deletePost.bind(null, p.slug)} message="Delete this post?" className={dangerButton}>
                    Delete
                  </ConfirmButton>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon="✍️"
            title={status || category ? "No posts match these filters" : "No posts yet"}
            hint={status || category ? "Try another status or category." : undefined}
            action={!status && !category ? <Link href="/app/website/posts/new" className={heroPrimary}>+ New post</Link> : undefined}
          />
        )}
      </Panel>
      <Pagination base="/app/website/posts" params={params} page={meta.current_page} lastPage={meta.last_page} perPage={meta.per_page} total={meta.total} />
    </div>
  );
}
