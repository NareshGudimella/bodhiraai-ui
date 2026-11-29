"use client";

import { Select } from "@/components/select";
import { useActionState, useState } from "react";
import Link from "next/link";
import { Field, FormMessage, FormSection, inputClass } from "@/components/form";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { scheduleLiveClass } from "@/lib/teacher-actions";
import { DATETIME_MAX, HTTPS_PATTERN, L, N, numberProps, urlProps } from "@/lib/input-limits";
import { CountedTextarea } from "@/components/counted-textarea";

export function LiveForm({
  classes,
  subjects,
  syllabi,
}: {
  classes: { id: number; label: string; students_count: number }[];
  subjects: { id: number; name: string; class_id: number }[];
  syllabi: { id: number; name: string }[];
}) {
  const [state, action, pending] = useActionState(scheduleLiveClass, undefined);
  const [scope, setScope] = useState<"class" | "syllabus" | "school">("class");
  const [provider, setProvider] = useState<"jitsi" | "external">("jitsi");
  const [classId, setClassId] = useState<string>(String(classes[0]?.id ?? ""));
  const e = state?.errors ?? {};
  const v = state?.values ?? {};
  // Optional subject (not in legacy's form; legacy validates `subject_id` as nullable|exists):
  // the picked class's subjects, or all of the teacher's distinct subjects for other audiences.
  const subjectOptions = [
    ...new Map(
      subjects
        .filter((s) => scope !== "class" || !classId || String(s.class_id) === classId)
        .map((s) => [s.id, s.name] as const),
    ),
  ];

  const choice = "flex cursor-pointer items-start gap-2.5 rounded-xl bg-card p-3 text-sm ring-1 ring-inset ring-line transition hover:bg-primary-light/50 has-checked:bg-primary-light has-checked:ring-2 has-checked:ring-brand has-focus-visible:outline-2 has-focus-visible:outline-primary";
  const AUDIENCE = { class: ["A class", "Students of one class"], syllabus: ["A syllabus (B2C)", "Individual learners on a syllabus"], school: ["Whole school", "Every student in your school"] } as const;
  const PROVIDER = { jitsi: ["Create a Jitsi room", "A meeting link is made for you"], external: ["Use my own link", "Zoom, Meet or any https link"] } as const;

  return (
    <form action={action} className="max-w-3xl space-y-6">
      <FormSection title="Session" description="What students see in their live class list.">
        <div className="space-y-4">
          <Field label="Title" error={e.title}>
            <input name="title" required maxLength={L.titleLong} defaultValue={v.title} key={`t-${v.title}`} className={inputClass} />
          </Field>
          <Field label="Description (optional)" error={e.description}>
            <CountedTextarea name="description" rows={3} maxLength={L.description} defaultValue={v.description} key={`d-${v.description}`} className={inputClass} />
          </Field>
        </div>
      </FormSection>
      <FormSection title="Audience" description="Who can join, and the subject it covers.">
        <div className="space-y-4">
          <fieldset>
            <legend className="sr-only">Audience</legend>
            <div className="grid gap-2 [&>*]:min-w-0 sm:grid-cols-3">
              {(["class", "syllabus", "school"] as const).map((s) => (
                <label key={s} className={choice}>
                  <input type="radio" name="scope_type" value={s} checked={scope === s} onChange={() => setScope(s)} className="mt-0.5 accent-brand" />
                  <span className="min-w-0">
                    <span className="block font-medium text-ink">{AUDIENCE[s][0]}</span>
                    <span className="block text-xs text-ink-3">{AUDIENCE[s][1]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-4 [&>*]:min-w-0 sm:grid-cols-2">
            {scope === "class" && (
              <Field label="Class" error={e.class_id}>
                <Select name="class_id" required defaultValue={v.class_id} key={`c-${v.class_id}`} onChange={(ev) => setClassId(ev.target.value)} className={inputClass}>
                  {classes.map((c) => <option key={c.id} value={c.id}>{c.label} · {c.students_count} students</option>)}
                </Select>
              </Field>
            )}
            {scope === "syllabus" && (
              <Field label="Syllabus" error={e.syllabus_id}>
                <Select name="syllabus_id" required defaultValue={v.syllabus_id} key={`s-${v.syllabus_id}`} className={inputClass}>
                  {syllabi.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              </Field>
            )}
            {/* not in legacy: legacy's form never offered the optional subject_id */}
            <Field label="Subject (optional)" error={e.subject_id}>
              <Select name="subject_id" defaultValue={v.subject_id ?? ""} key={`sub-${v.subject_id}-${scope}-${classId}`} className={inputClass}>
                <option value="">No subject</option>
                {subjectOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </Select>
            </Field>
          </div>
        </div>
      </FormSection>
      <FormSection
        title="When and where"
        footer={
          <>
            <p className="mr-auto text-xs text-ink-3">Students in the audience get a notification.</p>
            <Link href="/app/live-classes" className={secondaryButtonClass}>Cancel</Link>
            <button type="submit" disabled={pending} className={buttonClass}>{pending ? "Scheduling…" : "Schedule"}</button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 [&>*]:min-w-0 sm:grid-cols-2">
            <Field label="Starts at" error={e.scheduled_at} hint="Shown to students exactly as entered.">
              <input name="scheduled_at" type="datetime-local" max={DATETIME_MAX} required defaultValue={v.scheduled_at} key={`at-${v.scheduled_at}`} className={inputClass} />
            </Field>
            <Field label="Duration (minutes)" error={e.duration_min}>
              <input name="duration_min" {...numberProps(N.liveMinutes)} defaultValue={v.duration_min ?? 45} key={`dm-${v.duration_min}`} required className={inputClass} />
            </Field>
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-ink-2">Meeting</legend>
            <div className="grid gap-2 [&>*]:min-w-0 sm:grid-cols-2">
              {(["jitsi", "external"] as const).map((p) => (
                <label key={p} className={choice}>
                  <input type="radio" name="provider" value={p} checked={provider === p} onChange={() => setProvider(p)} className="mt-0.5 accent-brand" />
                  <span className="min-w-0">
                    <span className="block font-medium text-ink">{PROVIDER[p][0]}</span>
                    <span className="block text-xs text-ink-3">{PROVIDER[p][1]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          {provider === "external" && (
            <Field label="Meeting link" error={e.meeting_url}>
              <input name="meeting_url" {...urlProps(500)} pattern={HTTPS_PATTERN} title="A link starting with https://" placeholder="https://" required defaultValue={v.meeting_url} key={`u-${v.meeting_url}`} className={inputClass} />
            </Field>
          )}
          <FormMessage state={state} />
        </div>
      </FormSection>
    </form>
  );
}
