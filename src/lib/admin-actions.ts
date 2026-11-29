'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { SECTIONS, sectionOf } from './people';
import { api, apiEnvelope } from './api';
import { failure, type FormState } from './action-result';
import { idSeg } from '@/lib/api-path';

/** Server Actions for the school admin (and super) consoles. JSON endpoints: plain objects. */

/** Only the fields the form actually contains: a missing input must never become a null write. */
const pick = (form: FormData, fields: string[]) =>
  Object.fromEntries(fields.filter((f) => typeof form.get(f) === 'string').map((f) => [f, form.get(f)]));

const USER_FIELDS = ['name', 'email', 'phone', 'username', 'role', 'gender', 'grade', 'dob', 'password', 'branch_id'];

export async function saveUser(userId: number | null, _: FormState, form: FormData): Promise<FormState> {
  try {
    if (userId) {
      await api(`/admin/users/${idSeg(userId)}`, { method: 'PATCH', body: pick(form, USER_FIELDS) });
    } else {
      await api('/admin/users', { body: pick(form, USER_FIELDS) });
    }
  } catch (e) {
    const state = failure(e, 'Could not save the user.', form);
    return state && { ...state, values: { ...state.values, password: '' } };
  }
  // not in legacy (2026-11-29): back to the person's section (Students, Teachers, …).
  redirect(SECTIONS[sectionOf(String(form.get('role') ?? ''))].path);
}

export async function toggleUser(id: number) {
  await api(`/admin/users/${idSeg(id)}/toggle`, { method: 'POST' });
  refresh();
}

export async function createClass(_: FormState, form: FormData): Promise<FormState> {
  let ref: string | number;
  try {
    const r = await api<{ id: number; slug?: string }>('/admin/classes', {
      body: pick(form, ['grade', 'section', 'academic_year', 'class_teacher_id', 'branch_id']),
    });
    ref = r.slug ?? r.id;
  } catch (e) {
    return failure(e, 'Could not create the class.', form);
  }
  redirect(`/app/classes/${ref}`);
}

async function mutate(path: string, method: string, body?: object, form?: FormData): Promise<FormState> {
  try {
    const r = await apiEnvelope(path, { method, body });
    refresh();
    return { ok: true, message: r.message ?? 'Saved.' };
  } catch (e) {
    return failure(e, undefined, form);
  }
}

/** not in legacy (2026-11-29): change the class teacher or academic year. */
export async function updateClass(classId: number, _: FormState, form: FormData) {
  return mutate(`/admin/classes/${idSeg(classId)}`, 'PATCH', pick(form, ['class_teacher_id', 'academic_year']), form);
}

export async function enrolStudent(classId: number, _: FormState, form: FormData) {
  return mutate(`/admin/classes/${idSeg(classId)}/students`, 'POST', pick(form, ['student_id', 'roll_no']), form);
}

export async function unenrolStudent(classId: number, studentId: number) {
  await mutate(`/admin/classes/${idSeg(classId)}/students/${idSeg(studentId)}`, 'DELETE');
}

export async function linkSubject(classId: number, _: FormState, form: FormData) {
  return mutate(`/admin/classes/${idSeg(classId)}/subjects`, 'POST', pick(form, ['subject_id', 'teacher_id']), form);
}

export async function unlinkSubject(classId: number, subjectId: number) {
  await mutate(`/admin/classes/${idSeg(classId)}/subjects/${idSeg(subjectId)}`, 'DELETE');
}

// Subject create/edit/hide/delete are gone: the API answers 403 ("Subjects
// come from the Super Admin's curricula."). not in legacy

export async function linkUser(userId: number, otherKey: 'student_id' | 'parent_id', _: FormState, form: FormData) {
  return mutate(`/admin/users/${idSeg(userId)}/links`, 'POST', pick(form, [otherKey, 'relation']), form);
}

/**
 * not in legacy (2026-11-29): "Link a parent" → Add new. Creates the parent account,
 * then links it to the student. If linking fails after the account was made, the message
 * says so: the parent exists and can be picked under "Select existing".
 */
export async function createAndLinkParent(studentId: number, _: FormState, form: FormData): Promise<FormState> {
  let parentId: number;
  try {
    const created = await api<{ id: number }>('/admin/users', {
      body: { ...pick(form, ['name', 'email', 'phone', 'password']), role: 'parent' },
    });
    parentId = created.id;
  } catch (e) {
    const state = failure(e, 'Could not add the parent.', form);
    return state && { ...state, values: { ...state.values, password: '' } };
  }
  const linked = await mutate(`/admin/users/${idSeg(studentId)}/links`, 'POST', { parent_id: parentId, ...pick(form, ['relation']) });
  if (linked && !linked.ok)
    return { ok: false, message: `The parent account was created but not linked: ${linked.message ?? 'try Select existing.'}` };
  return { ok: true, message: 'Parent added and linked.' };
}

export async function unlinkUser(userId: number, otherId: number) {
  await mutate(`/admin/users/${idSeg(userId)}/links/${idSeg(otherId)}`, 'DELETE');
}

export async function toggleSyllabus(id: number): Promise<FormState> {
  return mutate(`/admin/syllabi/${idSeg(id)}/toggle`, 'POST');
}
