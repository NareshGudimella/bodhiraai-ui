"use client";

// 2026-11-30: loaded in the browser (not in legacy)

import { PageHero, Trail } from "@/components/kit";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import type { Category, Tag } from "@/lib/cms-api";
import { PostForm } from "../post-form";

export function NewPostClient() {
  const { data, gate } = usePageData<{ categories: Category[]; tags: Tag[] }>(
    "/cms/posts/options",
    {},
    "the form",
  );
  if (gate) return gate;
  if (!data) return <PageSkeleton />;
  const { categories, tags } = data;
  return (
    <div className="space-y-6">
      <Trail
        items={[
          { href: "/app/website/posts", label: "Posts" },
          { label: "New post" },
        ]}
      />
      <PageHero
        eyebrow="Blog"
        title="New post"
        subtitle="Write the article, then publish it now, schedule it or keep it as a draft."
      />
      <PostForm post={null} categories={categories} tags={tags} cover={null} />
    </div>
  );
}
