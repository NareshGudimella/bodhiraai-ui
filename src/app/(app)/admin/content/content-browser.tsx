"use client";

import { useState } from "react";
import { LessonVideo } from "@/components/lesson-video";
import { Panel } from "@/components/kit";
import type { AdminContent, AdminContentLesson } from "@/lib/admin-api";

const clock = (sec: number) => (sec > 0 ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}` : null);
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const playable = (l: AdminContentLesson) => l.type === "video" && !!l.playback;

/** Curriculum tree plus the player for the chosen lesson. not in legacy */
export function ContentBrowser({ syllabi }: { syllabi: AdminContent["syllabi"] }) {
  const [lesson, setLesson] = useState<AdminContentLesson | null>(null);
  return (
    <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      <div className="space-y-6">
        {syllabi.map((sy) => (
          <Panel key={sy.id ?? "own"} title={sy.name} subtitle={count(sy.subjects.length, "subject")} flush>
            {sy.subjects.length ? (
              <ul className="divide-y divide-line">
                {sy.subjects.map((s) => {
                  const n = s.chapters.reduce((k, c) => k + c.lessons.length, 0);
                  return (
                    <li key={s.id}>
                      <details className="group/d">
                        <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-3.5 transition hover:bg-primary-light/40 [&::-webkit-details-marker]:hidden">
                          <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-light text-base ring-1 ring-line">📘</span>
                          <span className="min-w-0 flex-1">
                            <span className="block font-medium text-ink">{s.name}</span>
                            <span className={`block text-xs ${s.chapters.length ? "text-ink-3" : "font-medium text-warning"}`}>
                              {s.grade ? `Grade ${s.grade}` : "All grades"} · {s.chapters.length ? `${count(s.chapters.length, "chapter")} · ${count(n, "lesson")}` : "No chapters yet"}
                            </span>
                          </span>
                          <svg aria-hidden viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-4 shrink-0 text-ink-3 transition group-open/d:rotate-90"><path d="M7.5 5l5 5-5 5" /></svg>
                        </summary>
                        <div className="space-y-4 border-t border-line bg-page/50 px-5 py-4">
                          {s.chapters.length ? s.chapters.map((c, i) => (
                            <div key={c.id}>
                              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-2"><span className="tabular-nums text-ink-3">{i + 1}.</span> {c.title}</p>
                              {c.lessons.length ? (
                                <ul className="mt-1.5 space-y-0.5">
                                  {c.lessons.map((l) => (
                                    <li key={l.id}>
                                      <LessonButton lesson={l} active={lesson?.id === l.id} onPlay={() => setLesson(l)} />
                                    </li>
                                  ))}
                                </ul>
                              ) : <p className="mt-1 text-xs font-medium text-warning">No lessons yet.</p>}
                            </div>
                          )) : <p className="text-xs text-ink-3">No chapters yet.</p>}
                        </div>
                      </details>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="px-5 py-6 text-center text-xs text-ink-3">No subjects yet.</p>}
          </Panel>
        ))}
      </div>
      <div className="lg:sticky lg:top-20 lg:self-start">
        <Panel title={lesson ? lesson.title : "Player"} subtitle={lesson ? clock(lesson.duration_sec) ?? "Video lesson" : "Watch only. The watermark shows your name."}>
          {lesson ? (
            <LessonVideo key={lesson.id} lessonId={lesson.id} playback={lesson.playback} src={null} poster={lesson.thumbnail} title={lesson.title} />
          ) : (
            <div className="grid aspect-video place-items-center rounded-xl bg-page text-center ring-1 ring-inset ring-line">
              <div>
                <span aria-hidden className="mx-auto grid size-12 place-items-center rounded-full bg-brand text-lg text-on-brand">▶</span>
                <p className="mt-3 text-sm text-ink-3">Choose a video lesson to watch it here.</p>
              </div>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}

function LessonButton({ lesson: l, active, onPlay }: { lesson: AdminContentLesson; active: boolean; onPlay: () => void }) {
  const time = clock(l.duration_sec);
  const label = (
    <>
      <span className="flex min-w-0 items-center gap-2">
        <span aria-hidden className={`grid size-6 shrink-0 place-items-center rounded-md text-[10px] ${playable(l) ? "bg-brand text-on-brand" : "bg-line/70 text-ink-2"}`}>{playable(l) ? "▶" : "📄"}</span>
        <span className="truncate">{l.title}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2 text-xs tabular-nums text-ink-3">
        {time}
        {!playable(l) && <span className="rounded-full bg-card px-2 py-0.5 capitalize ring-1 ring-inset ring-line">{l.type}</span>}
      </span>
    </>
  );
  if (!playable(l)) return <div className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm text-ink-2">{label}</div>;
  return (
    <button
      type="button"
      onClick={onPlay}
      aria-current={active ? "true" : undefined}
      className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-ink transition hover:bg-card hover:ring-1 hover:ring-line aria-[current=true]:bg-card aria-[current=true]:font-semibold aria-[current=true]:ring-1 aria-[current=true]:ring-primary"
    >
      {label}
    </button>
  );
}
