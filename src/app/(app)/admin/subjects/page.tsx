import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHero, Panel, Segmented, StatusPill, heroSecondary, tintTile } from "@/components/kit";
import { adminApi, type AdminSubject } from "@/lib/admin-api";
import { getCurrentUser } from "@/lib/dal";
import { plural } from "../admin-kit";

export const metadata: Metadata = { title: "Subjects" };

const STATUSES = [["", "All"], ["active", "Active"], ["hidden", "Hidden"]] as const;

/**
 * Read-only list (GET /admin/subjects). School admins no longer create,
 * edit, hide or delete subjects: they come from the Super Admin's curricula.
 * not in legacy (legacy subjects.blade.php had the editor)
 */
export default async function AdminSubjectsPage({ searchParams }: PageProps<"/admin/subjects">) {
  const sp = await searchParams;
  const status = sp.status === "active" || sp.status === "hidden" ? sp.status : "";
  const [subjects, me] = await Promise.all([adminApi.subjects(), getCurrentUser()]);
  const is = (s: AdminSubject, v: string) => !v || (v === "active") === s.is_active;
  const shown = subjects.filter((s) => is(s, status));
  const active = subjects.filter((s) => s.is_active).length;
  const chapters = subjects.reduce((n, s) => n + s.chapters_count, 0);
  const noChapters = subjects.filter((s) => !s.chapters_count).length;
  const grades = new Set(subjects.map((s) => s.grade).filter(Boolean)).size;
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Academics"
        title="Subjects"
        subtitle={
          <>
            Subjects available to your school. They come from the Super Admin&apos;s curricula
            {me.role === "admin" ? <>; choose the curricula your school uses under <Link href="/curriculum" className="font-semibold text-brand hover:underline">Curriculum</Link>.</> : "."}
          </>
        }
        actions={<Link href="/library" className={heroSecondary}>Browse content →</Link>}
        stats={[
          { label: "Subjects", value: subjects.length, hint: grades ? `across ${plural(grades, "grade")}` : undefined },
          { label: "Active", value: active, hint: subjects.length - active ? `${subjects.length - active} hidden` : "all visible" },
          { label: "Chapters", value: chapters, hint: subjects.length ? `≈ ${(chapters / subjects.length).toFixed(1)} per subject` : undefined },
          { label: "Without chapters", value: noChapters, hint: noChapters ? "no content yet" : "every subject has content" },
        ]}
      />

      <Panel
        title="Subject list"
        subtitle={plural(shown.length, "subject")}
        flush
        action={subjects.length > 0 && <Segmented label="Status" items={STATUSES.map(([v, label]) => ({
          key: v || "all", href: v ? `/subjects?status=${v}` : "/subjects", on: status === v, label, count: subjects.filter((s) => is(s, v)).length,
        }))} />}
      >
        {shown.length ? (
          <ul className="divide-y divide-line">
            {shown.map((s) => (
              <li key={s.id} className="flex items-center gap-4 px-5 py-3.5">
                <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl text-xl ring-1 ring-line" style={tintTile(s.color)}>{s.icon ?? "📘"}</span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-medium text-ink">
                    {s.name}
                    <span className="rounded-full bg-card px-2 py-0.5 text-[11px] font-medium text-ink-2 ring-1 ring-inset ring-line">{s.grade ? `Grade ${s.grade}` : "All grades"}</span>
                  </p>
                  {s.description && <p className="mt-0.5 line-clamp-1 text-[13px] text-ink-2">{s.description}</p>}
                  <p className={`mt-1 text-xs ${s.chapters_count ? "text-ink-3" : "font-medium text-warning"}`}>{s.chapters_count ? plural(s.chapters_count, "chapter") : "No chapters yet"}</p>
                </div>
                <StatusPill tone={s.is_active ? "success" : "neutral"}>{s.is_active ? "Active" : "Hidden"}</StatusPill>
              </li>
            ))}
          </ul>
        ) : subjects.length ? (
          <EmptyState icon="🔎" title={`No ${status} subjects`} action={<Link href="/subjects" className={heroSecondary}>Show all</Link>} />
        ) : (
          <EmptyState icon="📚" title="No subjects yet" hint={me.role === "admin" ? "Subscribe to a curriculum to add its subjects." : "Your institution admin chooses the curricula."} action={me.role === "admin" && <Link href="/curriculum" className={heroSecondary}>Choose curricula</Link>} />
        )}
      </Panel>
    </div>
  );
}
