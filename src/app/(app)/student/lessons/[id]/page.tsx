import Link from "next/link";
import { Chips, Trail, heroSecondary } from "@/components/kit";
import { canonical } from "@/lib/canonical";
import { getT } from "@/lib/i18n";
import { mediaUrl } from "@/lib/media";
import { askAi } from "@/lib/student-actions";
import { studentApi } from "@/lib/student-api";
import { ChapterQuiz } from "../../chapter-quiz";
import { LessonPlayer } from "./lesson-player";
import { CHECK, Icon, LOCK, Meter, PLAY, plural } from "../../parts";

const clock = (sec: number) => (sec ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}` : "--:--");

const askClass =
  "inline-flex items-center gap-1.5 rounded-full bg-brand px-3.5 py-1.5 text-xs font-semibold text-on-brand shadow-md transition hover:bg-brand-mid";

export default async function LessonPage({ params }: PageProps<"/student/lessons/[id]">) {
  const { id } = await params;
  const { lesson, progress, siblings } = await studentApi.lesson(id);
  canonical(id, lesson.url_slug, "/app/lessons");
  const chapterRef = lesson.chapter?.url_slug ?? lesson.chapter_id;
  const [{ quiz_state }, t] = await Promise.all([studentApi.chapterLessons(String(chapterRef)), getT()]);

  const index = siblings.findIndex((s) => s.id === lesson.id);
  const prev = index > 0 ? siblings[index - 1] : null;
  const next = index >= 0 && index < siblings.length - 1 ? siblings[index + 1] : null;
  const chapter = lesson.chapter;
  const done = new Set(quiz_state.completed_ids);

  // Legacy lesson.blade.php:108-170: the first question each "Ask AI" button sends.
  const where = [chapter?.subject?.name, chapter?.title].filter(Boolean).join(" → ");
  const hasVideo = lesson.playback === "hls" || lesson.playback === "processing" || !!lesson.content_url;
  const prompt =
    lesson.type === "video" && hasVideo
      ? `I'm watching '${lesson.title}'${where ? ` from ${where}` : ""}. Can you explain the key concepts?`
      : lesson.type === "pdf" && lesson.content_url
        ? `I'm reading '${lesson.title}'. Can you help me understand it?`
        : `I'm reading '${lesson.title}'. Can you explain it more clearly?`;
  const hasContent = hasVideo || !!lesson.content_body;

  const finished = siblings.filter((x) => done.has(x.id)).length;
  const navClass =
    "group flex min-w-0 flex-1 basis-56 items-center gap-3 rounded-2xl bg-card px-4 py-3 shadow-card ring-1 ring-line transition hover:ring-primary";

  return (
    <div className="space-y-5">
      <Trail
        items={[
          { href: "/app/subjects", label: "Subjects" },
          ...(chapter?.subject ? [{ href: `/app/subjects/${chapter.subject.url_slug ?? chapter.subject.id}`, label: chapter.subject.name }] : []),
          { href: `/app/chapters/${chapterRef}`, label: chapter?.title ?? "Chapter" },
          { label: lesson.title },
        ]}
      />
      <header className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0">
          {index >= 0 && <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-3">Lesson {index + 1} of {siblings.length}</p>}
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">{lesson.title}</h1>
          <div className="mt-2">
            <Chips
              items={[
                ...(chapter?.subject ? [{ label: `${chapter.subject.icon ?? "📘"} ${chapter.subject.name}`, tone: "neutral" as const }] : []),
                { label: <span className="capitalize">{lesson.type}</span>, tone: "outline" as const },
                ...(lesson.duration_sec > 0 ? [{ label: `⏱ ${lesson.duration_label}`, tone: "outline" as const }] : []),
                ...(done.has(lesson.id) ? [{ label: t("Completed"), tone: "success" as const }] : []),
              ]}
            />
          </div>
        </div>
        <form action={askAi.bind(null, `I have a doubt about '${lesson.title}'. Can you help?`)}>
          <button type="submit" className={heroSecondary}>🤖 Ask AI</button>
        </form>
      </header>

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[1.6fr_1fr] lg:items-start">
        <div className="space-y-5">
          <LessonPlayer
            lessonId={lesson.id}
            type={lesson.type}
            playback={lesson.playback}
            title={lesson.title}
            src={mediaUrl(lesson.content_url)}
            poster={mediaUrl(lesson.thumbnail)}
            body={lesson.content_body ?? null}
            durationSec={lesson.duration_sec}
            initial={progress}
            labels={{ markComplete: t("Mark Complete"), completed: t("Completed"), notes: t("Notes") }}
            overlay={
              hasContent ? (
                <form action={askAi.bind(null, prompt)}>
                  <button type="submit" className={askClass}>🤖 Ask AI</button>
                </form>
              ) : undefined
            }
          />

          {(prev || next) && (
            <nav aria-label="Lesson navigation" className="flex flex-wrap gap-3">
              {prev && (
                <Link href={`/app/lessons/${prev.url_slug ?? prev.id}`} className={navClass}>
                  <Icon d="M12.5 5l-5 5 5 5" className="size-4 text-ink-3 transition group-hover:-translate-x-0.5 group-hover:text-ink" />
                  <span className="min-w-0">
                    <span className="block text-[11px] font-medium uppercase tracking-wide text-ink-3">Previous</span>
                    <span className="block truncate text-sm font-medium text-ink">{prev.title}</span>
                  </span>
                </Link>
              )}
              {next && (
                <Link href={`/app/lessons/${next.url_slug ?? next.id}`} className={`${navClass} justify-end text-right`}>
                  <span className="min-w-0">
                    <span className="block text-[11px] font-medium uppercase tracking-wide text-ink-3">Next lesson</span>
                    <span className="block truncate text-sm font-medium text-ink">{next.title}</span>
                  </span>
                  <Icon d="M7.5 5l5 5-5 5" className="size-4 text-ink-3 transition group-hover:translate-x-0.5 group-hover:text-ink" />
                </Link>
              )}
            </nav>
          )}

          <ChapterQuiz state={quiz_state} />
        </div>

        <aside aria-label="Chapter playlist" className="overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line lg:sticky lg:top-4">
          <div className="border-b border-line px-5 py-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-base font-semibold text-ink">Chapter playlist</h2>
              <span className="text-xs tabular-nums text-ink-3">{finished}/{plural(siblings.length, "lesson")} done</span>
            </div>
            <div className="mt-2">
              <Meter value={siblings.length ? (finished / siblings.length) * 100 : 0} color="var(--success)" label="Chapter progress" />
            </div>
          </div>
          <ol className="space-y-0.5 p-2">
            {siblings.map((s, i) => {
              const isNow = s.id === lesson.id;
              const isDone = done.has(s.id);
              // Legacy locks lessons after the current one until you get there.
              const locked = !isNow && !isDone && s.sort_order > lesson.sort_order;
              const state = isNow ? "Now playing" : isDone ? t("Completed") : locked ? "Locked" : "";
              const body = (
                <>
                  <span
                    aria-hidden
                    className={`grid size-8 shrink-0 place-items-center rounded-lg text-xs font-semibold ${
                      isNow ? "bg-brand text-on-brand" : isDone ? "bg-success/15 text-success" : "bg-page text-ink-3 ring-1 ring-line"
                    }`}
                  >
                    <Icon d={isNow ? PLAY : isDone ? CHECK : locked ? LOCK : PLAY} className="size-3.5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-ink">
                      <span className="mr-1 tabular-nums text-ink-3">{i + 1}.</span>
                      {s.title}
                    </span>
                    <span className={`block text-xs ${isNow ? "font-medium text-primary-dark" : isDone ? "text-success" : "text-ink-3"}`}>
                      {[state, clock(s.duration_sec)].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                </>
              );
              return (
                <li key={s.id}>
                  {locked ? (
                    <span aria-disabled="true" className="flex items-center gap-3 rounded-xl p-2 opacity-55">{body}</span>
                  ) : (
                    <Link
                      href={`/app/lessons/${s.url_slug ?? s.id}`}
                      aria-current={isNow ? "page" : undefined}
                      className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-primary-light/60 aria-[current=page]:bg-primary-light aria-[current=page]:ring-1 aria-[current=page]:ring-line"
                    >
                      {body}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </aside>
      </div>
    </div>
  );
}
