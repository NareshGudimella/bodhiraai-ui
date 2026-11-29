import Form from "next/form";
import Link from "next/link";
import { EmptyState, PageHero, Panel, Segmented } from "@/components/kit";
import { SearchField } from "@/components/list-tools";
import { mediaUrl } from "@/lib/media";
import { teacherApi, type TeacherStudent } from "@/lib/teacher-api";
import { Avatar, PctPill, pctText, plural, sinceText, statusText } from "../parts";

/** not in legacy (2026-11-29): every student across the teacher's classes. */

const SORTS: Record<string, [string, (a: TeacherStudent, b: TeacherStudent) => number]> = {
  name: ["Name", (a, b) => a.name.localeCompare(b.name)],
  attention: ["Needs attention", (a, b) => score(a) - score(b)],
  quiz: ["Test average", (a, b) => (b.avg_quiz_percent ?? -1) - (a.avg_quiz_percent ?? -1)],
  attendance: ["Attendance", (a, b) => (b.attendance_30d_percent ?? -1) - (a.attendance_30d_percent ?? -1)],
};
// Lower is more worrying: the weaker of attendance and test average (unknowns count as fine).
const score = (s: TeacherStudent) => Math.min(s.attendance_30d_percent ?? 100, s.avg_quiz_percent ?? 100);
const atRisk = (s: TeacherStudent) => score(s) < 60;

export default async function TeacherStudents({ searchParams }: PageProps<"/teacher/students">) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const [all, classes] = await Promise.all([teacherApi.students(), teacherApi.overview()]);
  const cls = one("class");
  const q = one("q").trim().toLowerCase();
  const sort = SORTS[one("sort")] ? one("sort") : "name";
  const flag = one("flag");

  const inClass = cls ? all.filter((s) => String(s.class.slug ?? s.class.id) === cls) : all;
  const rows = inClass
    .filter((s) => !q || s.name.toLowerCase().includes(q) || (s.roll_no ?? "").toLowerCase() === q)
    .filter((s) => flag !== "risk" || atRisk(s))
    .sort(SORTS[sort][1]);
  const unique = new Set(all.map((s) => s.id)).size;
  const risk = inClass.filter(atRisk).length;
  const noParent = inClass.filter((s) => s.parents_count === 0).length;
  const avg = (vals: (number | null)[]) => {
    const v = vals.filter((x): x is number => x != null);
    return v.length ? Math.round(v.reduce((n, x) => n + x, 0) / v.length) : null;
  };
  const href = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ ...(cls && { class: cls }), ...(q && { q: one("q") }), ...(sort !== "name" && { sort }), ...(flag && { flag }), ...patch });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    const s = p.toString();
    return `/app/students${s ? `?${s}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Teaching"
        title="Students"
        subtitle="Everyone you teach, with how they are doing in your class."
        stats={[
          { label: "Students", value: unique, hint: plural(classes.length, "class", "classes") },
          { label: "Avg attendance", value: pctText(avg(inClass.map((s) => s.attendance_30d_percent))), hint: "last 30 days" },
          { label: "Avg test score", value: pctText(avg(inClass.map((s) => s.avg_quiz_percent))), hint: "submitted tests" },
          { label: "Need attention", value: risk, hint: "below 60% attendance or score" },
        ]}
      />

      <Panel
        flush
        title={cls ? classes.find((c) => String(c.slug ?? c.id) === cls)?.label ?? "Students" : "All classes"}
        subtitle={`${plural(rows.length, "student")}${noParent ? ` · ${noParent} without a linked parent` : ""}`}
        action={
          <Segmented
            label="Class"
            items={[
              { key: "all", href: href({ class: "" }), on: !cls, label: "All", count: all.length },
              ...classes.map((c) => ({ key: String(c.id), href: href({ class: String(c.slug ?? c.id) }), on: cls === String(c.slug ?? c.id), label: c.label.replace("Grade ", ""), count: c.students_count })),
            ]}
          />
        }
      >
        <Form action="/app/students" className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3">
          {cls && <input type="hidden" name="class" value={cls} />}
          {flag && <input type="hidden" name="flag" value={flag} />}
          <SearchField value={one("q")} placeholder="Search by name or roll no." label="Search students" clearHref={href({ q: "" })} />
          <label className="flex items-center gap-2 text-sm text-ink-2">
            Sort
            <select name="sort" defaultValue={sort} className="h-9 rounded-lg border border-line bg-card px-2 text-sm text-ink">
              {Object.entries(SORTS).map(([k, [label]]) => <option key={k} value={k}>{label}</option>)}
            </select>
          </label>
          <button className="h-9 rounded-lg bg-card px-3 text-sm font-medium text-ink ring-1 ring-line hover:bg-primary-light">Apply</button>
          <Link href={href({ flag: flag === "risk" ? "" : "risk" })} aria-pressed={flag === "risk"} className={`h-9 content-center rounded-lg px-3 text-sm font-medium ring-1 ${flag === "risk" ? "bg-warning-light text-warning ring-warning/40" : "text-ink-2 ring-line hover:bg-page"}`}>
            Needs attention {risk ? `(${risk})` : ""}
          </Link>
        </Form>

        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-page text-left text-xs font-medium uppercase tracking-wide text-ink-3">
                <tr>
                  <th className="px-5 py-2.5">Student</th>
                  <th className="px-3 py-2.5">Class</th>
                  <th className="px-3 py-2.5 text-right">Attendance</th>
                  <th className="px-3 py-2.5 text-right">Test avg</th>
                  <th className="px-3 py-2.5 text-right">Handed in</th>
                  <th className="px-3 py-2.5 text-right">Lessons</th>
                  <th className="px-5 py-2.5">Last active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((s) => (
                  <tr key={`${s.class.id}-${s.id}`} className="group relative hover:bg-primary-light/40">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar src={mediaUrl(s.avatar)} name={s.name} className="size-9 text-sm" />
                        <div className="min-w-0">
                          <Link href={`/app/students/${s.public_id ?? s.id}`} className="font-medium text-ink after:absolute after:inset-0 group-hover:underline">{s.name}</Link>
                          <p className="text-xs text-ink-3">
                            {s.roll_no ? `Roll ${s.roll_no}` : "No roll no."}
                            {s.status !== "active" && <> · <span className="text-warning">{statusText(s.status)}</span></>}
                            {s.parents_count === 0 && <> · no parent linked</>}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-ink-2">{s.class.label}</td>
                    <td className="px-3 py-3 text-right"><PctPill value={s.attendance_30d_percent} /></td>
                    <td className="px-3 py-3 text-right"><PctPill value={s.avg_quiz_percent} /></td>
                    <td className="px-3 py-3 text-right tabular-nums text-ink-2">{s.assignments_handed_in}</td>
                    <td className="px-3 py-3 text-right tabular-nums text-ink-2">{s.lessons_completed}</td>
                    <td className="px-5 py-3 text-xs text-ink-3">{sinceText(s.last_login_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState icon="👥" title={all.length ? "No students match" : "No students yet"} hint={all.length ? "Try another class, search or filter." : "Students appear once they are enrolled in your classes."} />
        )}
      </Panel>
    </div>
  );
}
