"use client";

import { Select } from "@/components/select";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import Link from "next/link";
import { Field, FormMessage, FormSection, inputClass } from "@/components/form";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { createAssignment } from "@/lib/teacher-actions";
import { DATETIME_MAX, DATETIME_MIN, FILE, L, checkFiles, numberProps, urlProps } from "@/lib/input-limits";
import { CountedTextarea } from "@/components/counted-textarea";

export function AssignmentForm({
  classes,
  classId,
  subjects,
}: {
  classes: { id: number; slug?: string; label: string }[];
  classId?: string;
  subjects: { id: number; name: string }[];
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState(createAssignment, undefined);
  const e = state?.errors ?? {};
  const v = state?.values ?? {};

  return (
    <form action={action} className="max-w-3xl space-y-6">
      <FormSection title="The task" description="Who it is for and what students should do.">
        <div className="space-y-4">
          <div className="grid gap-4 [&>*]:min-w-0 sm:grid-cols-2">
            <Field label="Class" error={e.class_id}>
              <Select
                name="class_id"
                required
                defaultValue={classId}
                onChange={(ev) => router.replace(`?class=${classes.find((c) => String(c.id) === ev.target.value)?.slug ?? ev.target.value}`)}
                className={inputClass}
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </Select>
            </Field>
            <Field label="Subject (optional)" error={e.subject_id}>
              <Select name="subject_id" defaultValue={v.subject_id ?? ""} key={`s-${v.subject_id}`} className={inputClass}>
                <option value="">—</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Title" error={e.title}>
            <input name="title" required maxLength={L.title} defaultValue={v.title} key={`t-${v.title}`} className={inputClass} />
          </Field>
          <Field label="Instructions" error={e.description}>
            <CountedTextarea name="description" rows={4} maxLength={L.assignmentDescription} defaultValue={v.description} key={`d-${v.description}`} className={inputClass} />
          </Field>
        </div>
      </FormSection>
      <FormSection title="Attachment" description="Optional: a worksheet or reference document.">
        <div className="space-y-4">
          <Field label="Attachment file (optional)" error={e.attachment} hint="A worksheet or document, up to 50 MB.">
            <input
              name="attachment"
              type="file"
              accept={FILE.document.accept}
              onChange={checkFiles(FILE.document.kb)}
              className="block w-full text-sm text-ink-2 file:mr-3 file:rounded-lg file:border-0 file:bg-primary-light file:px-3 file:py-1.5 file:text-sm file:text-brand"
            />
          </Field>
          <Field label="Or an attachment link (optional)" error={e.attachment_url} hint="A URL to a worksheet or document. An uploaded file takes priority.">
            <input name="attachment_url" {...urlProps()} placeholder="https://" defaultValue={v.attachment_url} key={`u-${v.attachment_url}`} className={inputClass} />
          </Field>
        </div>
      </FormSection>
      <FormSection
        title="Due date and marks"
        footer={
          <>
            <p className="mr-auto text-xs text-ink-3">Students in the class are notified when you publish.</p>
            <Link href="/app/assignments" className={secondaryButtonClass}>Cancel</Link>
            <button type="submit" disabled={pending} className={buttonClass}>
              {pending ? "Publishing…" : "Publish to class"}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 [&>*]:min-w-0 sm:grid-cols-2">
            <Field label="Due" error={e.due_date}>
              <input name="due_date" type="datetime-local" min={DATETIME_MIN} max={DATETIME_MAX} defaultValue={v.due_date} key={`due-${v.due_date}`} className={inputClass} />
            </Field>
            <Field label="Max marks" error={e.max_marks}>
              <input name="max_marks" {...numberProps([1, L.marksMax])} defaultValue={v.max_marks ?? 100} key={`m-${v.max_marks}`} required className={inputClass} />
            </Field>
          </div>
          <FormMessage state={state} />
        </div>
      </FormSection>
    </form>
  );
}
