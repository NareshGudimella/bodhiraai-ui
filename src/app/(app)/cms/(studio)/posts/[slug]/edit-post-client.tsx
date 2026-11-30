"use client";

// 2026-11-30: loaded in the browser (not in legacy)

import { useParams } from "next/navigation";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import {
  DetailList,
  PageHero,
  Panel,
  StatusPill,
  Trail,
  heroSecondary,
  type Chip,
} from "@/components/kit";
import type { Category, Post, Tag } from "@/lib/cms-api";
import { mediaUrlBrowser as mediaUrl } from "@/lib/media-browser";
import { mjY } from "@/lib/money";
import { PostForm } from "../post-form";
import { ReloadContext } from "../../studio-browser";
import { capital, plural, statusTone } from "../../studio-ui";
import {
  EditButton,
  EditSwitch,
} from "../../../../super/institutions/read-only-panel";

export function EditPostClient() {
  const { slug = "" } = useParams<{ slug: string }>();
  const postR = usePageData<Post>(
    `/cms/posts/${encodeURIComponent(slug)}`,
    {},
    "the post",
  );
  const optionsR = usePageData<{ categories: Category[]; tags: Tag[] }>(
    "/cms/posts/options",
    {},
    "the post",
  );
  const gate = postR.gate ?? optionsR.gate;
  if (gate) return gate;
  if (!postR.data || !optionsR.data) return <PageSkeleton />;
  const post = postR.data;
  const { categories, tags } = optionsR.data;
  const chips: Chip[] = [
    {
      label: capital(post.status),
      tone: post.status === "published" ? "success" : "warning",
    },
    ...(post.category
      ? [{ label: post.category.name, tone: "outline" } as Chip]
      : []),
    ...(post.is_featured
      ? [{ label: "★ Featured", tone: "brand" } as Chip]
      : []),
  ];
  const cover = mediaUrl(post.cover_image_url);
  const none = (k: string) => (
    <span key={k} className="text-ink-3">
      Not set
    </span>
  );
  return (
    <ReloadContext
      value={() => {
        void postR.reload();
      }}
    >
      <div className="space-y-6">
        <Trail
          items={[
            { href: "/app/website/posts", label: "Posts" },
            { label: post.title },
          ]}
        />
        <PageHero
          eyebrow="Blog post"
          title={post.title}
          chips={chips}
          details={[
            [
              "URL",
              <code key="u" className="text-[12px]">
                /blog/{post.slug}
              </code>,
            ],
            ["Author", post.author?.name ?? "—"],
            [
              "Published",
              post.published_at ? mjY(post.published_at) : "Not yet",
            ],
            ["Views", plural(post.views ?? 0, "view")],
          ]}
          actions={
            post.status === "published" ? (
              <a
                href={`/blog/${post.slug}`}
                target="_blank"
                rel="noreferrer"
                className={heroSecondary}
              >
                View ↗
              </a>
            ) : undefined
          }
        />
        <EditSwitch
          view={
            <div className="grid items-start gap-6 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1fr)_22rem]">
              <div className="space-y-6">
                <Panel
                  title="Article"
                  subtitle="Title, address, category, excerpt and body."
                  action={<EditButton />}
                >
                  <DetailList
                    items={[
                      ["Title", post.title],
                      [
                        "Slug",
                        <code key="s" className="text-[12px]">
                          {post.slug}
                        </code>,
                      ],
                      [
                        "Category",
                        categories.find((c) => c.id === post.blog_category_id)
                          ?.name ??
                          post.category?.name ??
                          none("c"),
                      ],
                      [
                        "Excerpt",
                        post.excerpt ? (
                          <p key="x" className="line-clamp-3">
                            {post.excerpt}
                          </p>
                        ) : (
                          none("x")
                        ),
                      ],
                      // display only: tags stripped so stored HTML reads as text
                      [
                        "Body",
                        post.body ? (
                          <p
                            key="b"
                            className="line-clamp-6 whitespace-pre-line text-ink-2"
                          >
                            {post.body
                              .replace(/<[^>]+>/g, " ")
                              .replace(/[ \t]+/g, " ")
                              .trim()}
                          </p>
                        ) : (
                          none("b")
                        ),
                      ],
                    ]}
                  />
                </Panel>
                <Panel
                  title="Cover image"
                  subtitle="Shown on the blog list and at the top of the post."
                >
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element -- stored media on another origin
                    <img
                      src={cover}
                      alt=""
                      className="aspect-[16/9] w-full max-w-md rounded-xl object-cover ring-1 ring-line"
                    />
                  ) : (
                    <p className="text-sm text-ink-3">No cover image.</p>
                  )}
                </Panel>
              </div>
              <div className="space-y-6">
                <Panel title="Publishing">
                  <DetailList
                    items={[
                      [
                        "Status",
                        <StatusPill key="st" tone={statusTone(post.status)}>
                          {capital(post.status)}
                        </StatusPill>,
                      ],
                      [
                        "Publish at",
                        post.published_at ? mjY(post.published_at) : none("p"),
                      ],
                      [
                        "Featured",
                        <span
                          key="f"
                          className="inline-flex items-center gap-1.5"
                        >
                          <span
                            aria-hidden
                            className={`size-2 rounded-full ${post.is_featured ? "bg-success" : "bg-ink-3"}`}
                          />
                          {post.is_featured ? "Yes" : "No"}
                        </span>,
                      ],
                    ]}
                  />
                </Panel>
                <Panel title="Details">
                  <DetailList
                    items={[
                      [
                        "Reading time",
                        post.reading_minutes
                          ? plural(post.reading_minutes, "minute")
                          : none("r"),
                      ],
                      [
                        "Tags",
                        post.tags?.length ? (
                          <span key="t" className="flex flex-wrap gap-1">
                            {post.tags.map((t) => (
                              <span
                                key={t.id}
                                className="rounded-full bg-page px-2 py-0.5 text-xs text-ink-2 ring-1 ring-line"
                              >
                                {t.name}
                              </span>
                            ))}
                          </span>
                        ) : (
                          none("t")
                        ),
                      ],
                    ]}
                  />
                </Panel>
                <Panel
                  title="Search & sharing"
                  subtitle="Meta tags for search results and link previews."
                >
                  <DetailList
                    items={[
                      ["Meta title", post.meta_title || none("mt")],
                      [
                        "Description",
                        post.meta_description ? (
                          <p key="md" className="line-clamp-3">
                            {post.meta_description}
                          </p>
                        ) : (
                          none("md")
                        ),
                      ],
                      [
                        "OG image",
                        post.og_image ? (
                          <code
                            key="og"
                            className="break-all text-[12px] text-ink-2"
                          >
                            {post.og_image}
                          </code>
                        ) : (
                          none("og")
                        ),
                      ],
                    ]}
                  />
                </Panel>
              </div>
            </div>
          }
        >
          <PostForm
            post={post}
            categories={categories}
            tags={tags}
            cover={cover}
          />
        </EditSwitch>
      </div>
    </ReloadContext>
  );
}
