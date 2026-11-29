import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHero, Segmented, heroSecondary } from "@/components/kit";
import { adminApi } from "@/lib/admin-api";
import { SyllabusToggle } from "./syllabus-toggle";
import { requireRole } from "@/lib/dal";
import { ADMIN_ONLY } from "@/lib/roles";
import { plural } from "../admin-kit";

export const metadata: Metadata = { title: "Curriculum" };

const SHOW = [["", "All"], ["subscribed", "Subscribed"], ["available", "Not subscribed"]] as const;

export default async function AdminSyllabiPage({ searchParams }: PageProps<"/admin/curriculum">) {
  await requireRole(...ADMIN_ONLY);
  const sp = await searchParams;
  const show = sp.show === "subscribed" || sp.show === "available" ? sp.show : "";
  const { school, syllabi, opted_ids } = await adminApi.syllabi();
  const opted = new Set(opted_ids);
  const is = (id: number, v: string) => !v || (v === "subscribed") === opted.has(id);
  const shown = syllabi.filter((s) => is(s.id, show));
  const subjects = syllabi.filter((s) => opted.has(s.id)).reduce((n, s) => n + s.subjects_count, 0);
  const boards = new Set(syllabi.map((s) => s.board)).size;
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Academics"
        title="Curriculum"
        subtitle={`Boards and grades ${school.name} subscribes to. Their subjects appear for your students.`}
        actions={<Link href="/subjects" className={heroSecondary}>Your subjects →</Link>}
        stats={[
          { label: "Syllabuses", value: syllabi.length, hint: boards ? `from ${plural(boards, "board")}` : undefined },
          { label: "Subscribed", value: opted.size, hint: opted.size ? "in use by your school" : "subscribe to one to start" },
          { label: "Not subscribed", value: syllabi.length - opted.size, hint: "available to add" },
          { label: "Subjects in use", value: subjects, hint: "from subscribed syllabuses" },
        ]}
      />
      {syllabi.length > 0 && (
        <div className="flex">
          <Segmented label="Subscription" items={SHOW.map(([v, label]) => ({
            key: v || "all", href: v ? `/curriculum?show=${v}` : "/curriculum", on: show === v, label, count: syllabi.filter((s) => is(s.id, v)).length,
          }))} />
        </div>
      )}
      {shown.length ? (
        <ul className="grid gap-4 [&>*]:min-w-0 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((s) => (
            <li key={s.id}><SyllabusToggle syllabus={s} subscribed={opted.has(s.id)} /></li>
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl bg-card shadow-card ring-1 ring-line">
          {syllabi.length
            ? <EmptyState icon="🔎" title={show === "subscribed" ? "No subscriptions yet" : "You subscribe to every syllabus"} action={<Link href="/curriculum" className={heroSecondary}>Show all</Link>} />
            : <EmptyState icon="🗂️" title="No syllabuses are available yet" hint="The Bodhira team publishes them; check back soon." />}
        </div>
      )}
    </div>
  );
}
