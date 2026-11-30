"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { api, apiEnvelope } from "./api";
import { failure, forwardForm, type FormState } from "./action-result";
import { seg } from "@/lib/api-path";

/** Server Actions for teacher forms. Each returns FormState for useActionState. */

const field = (form: FormData, name: string) => {
  const v = form.get(name);
  return typeof v === "string" ? v : null;
};

export async function createAssignment(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  let ref: string | number;
  try {
    // Multipart: the optional `attachment` file goes through the API's storage service.
    const body = forwardForm(
      form,
      [
        "class_id",
        "subject_id",
        "title",
        "description",
        "attachment_url",
        "due_date",
        "max_marks",
      ],
      "attachment",
    );
    const r = await api<{ id: number; slug?: string }>("/teacher/assignments", {
      body,
    });
    ref = r.slug ?? r.id;
  } catch (e) {
    return failure(e, "Could not create the assignment.", form);
  }
  redirect(`/app/assignments/${ref}`);
}

export async function scheduleLiveClass(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  let ref: string | number;
  try {
    const r = await api<{ id: number; slug?: string }>(
      "/teacher/live-classes",
      {
        body: {
          title: field(form, "title"),
          description: field(form, "description"),
          scope_type: field(form, "scope_type"),
          class_id: field(form, "class_id"),
          syllabus_id: field(form, "syllabus_id"),
          subject_id: field(form, "subject_id"),
          scheduled_at: field(form, "scheduled_at"),
          duration_min: field(form, "duration_min"),
          provider: field(form, "provider"),
          meeting_url: field(form, "meeting_url"),
        },
      },
    );
    ref = r.slug ?? r.id;
  } catch (e) {
    return failure(e, "Could not schedule the class.", form);
  }
  redirect(`/app/live-classes/${ref}`);
}

const STUDENT_FIELDS = [
  "name",
  "roll_no",
  "email",
  "phone",
  "dob",
  "gender",
  "password",
];

export async function addStudent(
  classId: number,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  try {
    const r = await apiEnvelope<{ username: string }>(
      `/teacher/classes/${seg(classId)}/students`,
      {
        body: forwardForm(form, STUDENT_FIELDS, "avatar"),
      },
    );
    refresh();
    return {
      ok: true,
      message: `${r.message ?? "Student added."} Login: ${r.data.username}`,
    };
  } catch (e) {
    return failure(e, "Could not add the student.", form);
  }
}

export async function updateStudent(
  classId: number,
  studentId: number,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  try {
    const r = await apiEnvelope(
      `/teacher/classes/${seg(classId)}/students/${seg(studentId)}`,
      {
        method: "PUT",
        body: forwardForm(form, STUDENT_FIELDS, "avatar"),
      },
    );
    refresh();
    return { ok: true, message: r.message ?? "Saved." };
  } catch (e) {
    return failure(e, "Could not update the student.", form);
  }
}
