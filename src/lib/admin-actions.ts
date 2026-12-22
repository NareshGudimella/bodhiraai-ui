"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { SECTIONS, sectionOf } from "./people";
import { api, apiEnvelope } from "./api";
import { failure, type FormState } from "./action-result";
import { idSeg } from "@/lib/api-path";
import type { InviteInfo } from "@/app/(app)/admin/people/invite";

/** Server Actions for the school admin (and super) consoles. JSON endpoints: plain objects. */

/** Only the fields the form actually contains: a missing input must never become a null write. */
const pick = (form: FormData, fields: string[]) =>
  Object.fromEntries(
    fields
      .filter((f) => typeof form.get(f) === "string")
      .map((f) => [f, form.get(f)]),
  );

const USER_FIELDS = [
  "name",
  "email",
  "phone",
  "username",
  "role",
  "gender",
  "grade",
  "dob",
  "password",
  "branch_id",
];

/** not in legacy (2026-12-05): creating a student with an invite returns the link instead of leaving the form. */
export type SaveUserState =
  | (NonNullable<FormState> & { invite?: InviteInfo })
  | undefined;

export async function saveUser(
  userId: number | null,
  _: SaveUserState,
  form: FormData,
): Promise<SaveUserState> {
  try {
    if (userId) {
      await api(`/admin/users/${idSeg(userId)}`, {
        method: "PATCH",
        body: pick(form, USER_FIELDS),
      });
    } else {
      const invite = form.get("invite");
      const created = await api<{ invite?: InviteInfo | null }>("/admin/users", {
        body: {
          ...pick(form, USER_FIELDS),
          ...(invite !== null && { invite: invite === "true" }),
        },
      });
      if (created.invite) return { ok: true, invite: created.invite, message: `${String(form.get("name") ?? "The student")} was added.` };
    }
  } catch (e) {
    const state = failure(e, "Could not save the user.", form);
    return state && { ...state, values: { ...state.values, password: "" } };
  }
  // not in legacy (2026-11-29): back to the person's section (Students, Teachers, …).
  redirect(SECTIONS[sectionOf(String(form.get("role") ?? ""))].path);
}

export async function toggleUser(id: number) {
  await api(`/admin/users/${idSeg(id)}/toggle`, { method: "POST" });
  refresh();
}

export async function createClass(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  let ref: string | number;
  try {
    const r = await api<{ id: number; slug?: string }>("/admin/classes", {
      body: pick(form, [
        "grade",
        "section",
        "academic_year",
        "class_teacher_id",
        "branch_id",
      ]),
    });
    ref = r.slug ?? r.id;
  } catch (e) {
    return failure(e, "Could not create the class.", form);
  }
  redirect(`/app/classes/${ref}?new=1`);
}

async function mutate(
  path: string,
  method: string,
  body?: object,
  form?: FormData,
): Promise<FormState> {
  try {
    const r = await apiEnvelope(path, { method, body });
    refresh();
    return { ok: true, message: r.message ?? "Saved." };
  } catch (e) {
    return failure(e, undefined, form);
  }
}

/** not in legacy (2026-11-29): change the class teacher or academic year. */
export async function updateClass(
  classId: number,
  _: FormState,
  form: FormData,
) {
  return mutate(
    `/admin/classes/${idSeg(classId)}`,
    "PATCH",
    pick(form, ["class_teacher_id", "academic_year"]),
    form,
  );
}

export async function enrolStudent(
  classId: number,
  _: FormState,
  form: FormData,
) {
  return mutate(
    `/admin/classes/${idSeg(classId)}/students`,
    "POST",
    pick(form, ["student_id", "roll_no"]),
    form,
  );
}

export async function unenrolStudent(classId: number, studentId: number) {
  await mutate(
    `/admin/classes/${idSeg(classId)}/students/${idSeg(studentId)}`,
    "DELETE",
  );
}

export async function linkSubject(
  classId: number,
  _: FormState,
  form: FormData,
) {
  return mutate(
    `/admin/classes/${idSeg(classId)}/subjects`,
    "POST",
    pick(form, ["subject_id", "teacher_id"]),
    form,
  );
}

export async function unlinkSubject(classId: number, subjectId: number) {
  await mutate(
    `/admin/classes/${idSeg(classId)}/subjects/${idSeg(subjectId)}`,
    "DELETE",
  );
}

// Subject create/edit/hide/delete are gone: the API answers 403 ("Subjects
// come from the Super Admin's curricula."). not in legacy

export async function unlinkUser(userId: number, otherId: number) {
  await mutate(
    `/admin/users/${idSeg(userId)}/links/${idSeg(otherId)}`,
    "DELETE",
  );
}

/**
 * not in legacy (2026-12-22): delete classes (sections), one by one. The students stay in
 * the institution. A class with attendance, homework or notes is refused (422) and kept;
 * the others are still deleted, and the message names what was kept.
 */
export async function deleteClasses(
  classIds: number[],
  /** The institution admin's "Delete anyway": attendance, homework and notes go too. */
  force = false,
): Promise<FormState> {
  const kept: string[] = [];
  let done = 0;
  for (const id of classIds) {
    try {
      await api(`/admin/classes/${idSeg(id)}${force ? "?force=1" : ""}`, { method: "DELETE" });
      done++;
    } catch (e) {
      const f = failure(e, "Could not delete the class.");
      kept.push(f?.message ?? "Could not delete the class.");
    }
  }
  refresh();
  if (!kept.length)
    return { ok: true, message: done === 1 ? "Class deleted." : `${done} sections deleted.` };
  return {
    ok: false,
    message:
      (done ? `${done} deleted. ` : "") +
      (kept.length === 1 ? kept[0] : `${kept.length} kept: they have attendance, homework or notes.`),
  };
}

/**
 * not in legacy (2026-12-22): delete a student or teacher for good. Refused (422) for a
 * teacher who set homework or hosts live classes: the message says so.
 */
export async function deleteUser(userId: number): Promise<FormState> {
  try {
    const r = await apiEnvelope(`/admin/users/${idSeg(userId)}`, { method: "DELETE" });
    refresh();
    return { ok: true, message: r.message ?? "Deleted." };
  } catch (e) {
    return failure(e, "Could not delete the account.");
  }
}
