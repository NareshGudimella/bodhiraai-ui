import type { Metadata } from "next";
import { PageHero, Trail } from "@/components/kit";
import { cmsApi } from "@/lib/cms-api";
import { PostForm } from "../post-form";
import { requireRole } from "@/lib/dal";
import { WEBSITE } from "@/lib/roles";

export const metadata: Metadata = { title: "New post" };

export default async function NewPostPage() {
  await requireRole(...WEBSITE);
  const { categories, tags } = await cmsApi.postOptions();
  return (
    <div className="space-y-6">
      <Trail items={[{ href: "/app/website/posts", label: "Posts" }, { label: "New post" }]} />
      <PageHero eyebrow="Blog" title="New post" subtitle="Write the article, then publish it now, schedule it or keep it as a draft." />
      <PostForm post={null} categories={categories} tags={tags} cover={null} />
    </div>
  );
}
