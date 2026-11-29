import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHero, heroSecondary } from "@/components/kit";
import { adminApi } from "@/lib/admin-api";
import { ContentBrowser } from "./content-browser";

export const metadata: Metadata = { title: "Content" };

/**
 * The Super Admin curricula the school uses (GET /admin/content):
 * syllabi → subjects → chapters → lessons, with the lesson videos playable
 * (watch only; the moving watermark names the admin). not in legacy
 */
export default async function AdminContentPage() {
  const { syllabi } = await adminApi.content();
  const subjects = syllabi.flatMap((s) => s.subjects);
  const chapters = subjects.flatMap((s) => s.chapters);
  const lessons = chapters.flatMap((c) => c.lessons);
  const videos = lessons.filter((l) => l.type === "video" && l.playback).length;
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Library"
        title="Content"
        subtitle="Lessons from the curricula your school uses. Pick a video lesson to watch it."
        actions={<Link href="/subjects" className={heroSecondary}>Subjects</Link>}
        stats={[
          { label: "Syllabuses", value: syllabi.filter((s) => s.id !== null).length },
          { label: "Subjects", value: subjects.length },
          { label: "Chapters", value: chapters.length },
          { label: "Lessons", value: lessons.length, hint: `${videos} playable ${videos === 1 ? "video" : "videos"}` },
        ]}
      />
      {syllabi.length ? <ContentBrowser syllabi={syllabi} /> : (
        <div className="rounded-2xl bg-card shadow-card ring-1 ring-line">
          <EmptyState icon="🎬" title="No published content yet" hint="Choose syllabuses under Curriculum." />
        </div>
      )}
    </div>
  );
}
