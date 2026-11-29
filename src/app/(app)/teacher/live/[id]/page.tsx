import { EmptyState, PageHero, Panel, StatusPill, Trail, heroPrimary } from "@/components/kit";
import { cancelLiveClass } from "@/lib/teacher-actions";
import { canonical } from "@/lib/canonical";
import { teacherApi } from "@/lib/teacher-api";
import { when } from "@/app/(app)/student/live/live-card";
import { Avatar, LIVE_PILL, plural } from "../../parts";

export default async function TeacherLiveClassPage({ params }: PageProps<"/teacher/live/[id]">) {
  const { id } = await params;
  const c = await teacherApi.liveClass(id);
  canonical(id, c.slug, "/app/live-classes");
  const s = LIVE_PILL[c.live_status];
  const cancellable = c.live_status === "scheduled" || c.live_status === "live";
  const provider = c.provider ? c.provider.charAt(0).toUpperCase() + c.provider.slice(1) : "—";
  const joined = c.attendees?.length ?? 0;

  return (
    <div className="space-y-6">
      <Trail items={[{ href: "/app/live-classes", label: "Live classes" }, { label: c.title }]} />
      <PageHero
        icon="🎥"
        eyebrow="Live class"
        title={c.title}
        subtitle={c.description ? <span className="whitespace-pre-line">{c.description}</span> : undefined}
        chips={[{ label: c.audience.label, tone: "brand" }, ...(c.subject ? [{ label: c.subject }] : []), { label: `${c.duration_min} min`, tone: "outline" as const }]}
        details={[
          ["Starts", when(c.scheduled_at)],
          ["Status", <StatusPill key="s" tone={s.tone}>{s.label}</StatusPill>],
          ["Host", c.host_name ?? "—"],
          ["Provider", provider],
        ]}
        actions={
          <>
            {cancellable && (
              <form action={cancelLiveClass.bind(null, c.id)}>
                <button className="rounded-lg bg-card px-3 py-2 text-sm font-medium text-danger ring-1 ring-danger/30 transition hover:bg-danger-light">Cancel class</button>
              </form>
            )}
            {c.meeting_url && (
              <a href={c.meeting_url} target="_blank" rel="noopener" className={heroPrimary}>
                Open meeting ({c.provider})
              </a>
            )}
          </>
        }
        stats={[
          { label: "Joined", value: joined, hint: joined ? plural(joined, "participant") : "no one yet" },
          { label: "Duration", value: `${c.duration_min} min`, hint: "as scheduled" },
          { label: "Audience", value: c.audience.type === "class" ? "Class" : c.audience.type === "syllabus" ? "Syllabus" : "School", hint: c.audience.label },
        ]}
      />

      <Panel title="Joined" subtitle={joined ? `${plural(joined, "person", "people")} joined this session` : undefined} flush className="max-w-3xl">
        {joined ? (
          <ul className="divide-y divide-line">
            {c.attendees!.map((a) => (
              <li key={a.user_id} className="flex items-center gap-3 px-5 py-3">
                <Avatar name={a.name ?? "?"} className="size-8 text-xs" />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{a.name ?? "Unknown"}</span>
                <span className="shrink-0 text-xs text-ink-3">{a.joined_at ? when(a.joined_at) : ""}</span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon="👥" title="No one has joined yet" hint={cancellable ? "Students appear here as they join." : undefined} />
        )}
      </Panel>
    </div>
  );
}
