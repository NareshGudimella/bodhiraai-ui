'use server';

import { refresh, updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { api, apiEnvelope } from './api';
import { failure, forwardForm, type FormState } from './action-result';
import { idSeg } from '@/lib/api-path';
import { setFlash } from './flash';
import { INTEGRATIONS, PROVIDERS, type ProviderKey } from './integrations-spec';
import { seg } from './api-path';
import { syllabusPath } from './boards';
import type { Syllabus } from './super-api';

const SCHOOL_FIELDS = [
  'name', 'email', 'phone', 'city', 'state', 'country', 'plan', 'plan_expires_at',
  'max_teachers', 'max_students', 'ai_daily_token_limit', 'max_branches',
];

const pick = (form: FormData, fields: string[]) =>
  Object.fromEntries(fields.map((f) => [f, typeof form.get(f) === 'string' ? form.get(f) : null]));

/**
 * The legacy web school form (multipart): text fields, the ticked syllabi and
 * the logo when one was chosen. As in legacy, with no box ticked nothing is
 * sent, so an edit keeps the school's current syllabi.
 */
function schoolForm(form: FormData, extra: string[] = []) {
  const out = forwardForm(form, [...SCHOOL_FIELDS, ...extra], 'logo');
  for (const id of form.getAll('syllabi[]')) if (typeof id === 'string') out.append('syllabi[]', id);
  return out;
}

export async function createSchool(_: FormState, form: FormData): Promise<FormState> {
  let ref: string | number;
  let id: number;
  try {
    const r = await api<{ id: number; slug?: string }>('/super/schools/web', { body: schoolForm(form, ['code']) });
    ref = r.slug ?? r.id;
    id = r.id;
  } catch (e) {
    // The admin password is never sent back to the browser.
    const state = failure(e, 'Could not create the school.', form);
    return state && { ...state, values: { ...state.values, admin_password: '' } };
  }
  // Not in legacy (2026-11-29): the create flow's "Admin login" step creates the Institution Admin right after.
  // The institution already exists then, so a failed login is reported on its page, not as a failed create.
  const email = form.get('admin_email');
  if (typeof email === 'string' && email.trim()) {
    const admin: Record<string, string> = {};
    for (const k of ['name', 'email', 'phone', 'password']) {
      const v = form.get(`admin_${k}`);
      if (typeof v === 'string' && v.trim()) admin[k] = k === 'password' ? v : v.trim();
    }
    try {
      await api(`/super/schools/${idSeg(id)}/admins`, { body: admin });
      await setFlash('Institution created with its admin login.');
    } catch (e) {
      const why = e instanceof Error ? e.message : 'unknown error';
      await setFlash(`Institution created, but its admin login was not: ${why} Add the admin under Institution Admins.`);
    }
  }
  redirect(`/app/institutions/${ref}`);
}

export async function updateSchool(id: number, _: FormState, form: FormData): Promise<FormState> {
  try {
    await api(`/super/schools/${idSeg(id)}/web`, { method: 'POST', body: schoolForm(form) });
    refresh();
    return { ok: true, message: 'School updated.' };
  } catch (e) {
    return failure(e, 'Could not update the school.', form);
  }
}

export async function toggleSchool(id: number) {
  await api(`/super/schools/${idSeg(id)}/toggle`, { method: 'POST' });
  refresh();
}

// not in legacy: Institution Admin accounts (legacy only made them in seeders).
const ADMIN_FIELDS = ['name', 'email', 'phone', 'password'];

/** Only the fields the form has: the reset form leaves the phone alone. */
const present = (form: FormData) => pick(form, ADMIN_FIELDS.filter((f) => form.has(f)));

/** Never send a typed password back to the form. */
const withoutAdminPassword = (state: FormState) => state && { ...state, values: { ...state.values, password: '' } };

export async function createSchoolAdmin(schoolId: number, _: FormState, form: FormData): Promise<FormState> {
  try {
    await api(`/super/schools/${idSeg(schoolId)}/admins`, { body: present(form) });
  } catch (e) {
    return withoutAdminPassword(failure(e, 'Could not create the Institution Admin.', form));
  }
  refresh();
  return { ok: true, message: 'Institution Admin created.' };
}

/** Edit and password reset: a blank password keeps the current one. */
export async function updateSchoolAdmin(schoolId: number, userId: number, _: FormState, form: FormData): Promise<FormState> {
  try {
    await api(`/super/schools/${idSeg(schoolId)}/admins/${idSeg(userId)}`, { method: 'PATCH', body: present(form) });
  } catch (e) {
    return withoutAdminPassword(failure(e, 'Could not update the Institution Admin.', form));
  }
  refresh();
  return { ok: true, message: form.get('password') ? 'Password reset. The admin was signed out everywhere.' : 'Institution Admin updated.' };
}

export async function toggleSchoolAdmin(schoolId: number, userId: number) {
  await api(`/super/schools/${idSeg(schoolId)}/admins/${idSeg(userId)}/toggle`, { method: 'POST' });
  refresh();
}

const SYLLABUS_FIELDS = ['board', 'grade', 'academic_year', 'term', 'name', 'description', 'sort_order', 'is_active'];
const BOARD_FIELDS = ['code', 'name', 'type', 'state', 'sort_order', 'is_active'];

export async function saveSyllabus(id: number | null, _: FormState, form: FormData): Promise<FormState> {
  let saved: { id: number; slug?: string };
  try {
    saved = id
      ? await api<{ id: number; slug?: string }>(`/super/syllabi/${idSeg(id)}`, { method: 'PATCH', body: pick(form, SYLLABUS_FIELDS) })
      : await api<{ id: number; slug?: string }>('/super/syllabi', { body: pick(form, SYLLABUS_FIELDS) });
  } catch (e) {
    return failure(e, 'Could not save the syllabus.', form);
  }
  // The save answers only id + slug; the web URL needs the stored board, class, year and term.
  const s = await api<{ syllabus: Syllabus }>(`/super/syllabi/${idSeg(saved.id)}`).catch(() => null);
  redirect(s ? syllabusPath(s.syllabus) : `/app/curriculum/${saved.slug ?? saved.id}`);
}

/** not in legacy: add or edit a board (the code is fixed once created). */
export async function saveBoard(id: number | null, _: FormState, form: FormData): Promise<FormState> {
  try {
    if (id) await api(`/super/boards/${idSeg(id)}`, { method: 'PATCH', body: pick(form, BOARD_FIELDS.slice(1)) });
    else await api('/super/boards', { body: pick(form, BOARD_FIELDS) });
  } catch (e) {
    return failure(e, 'Could not save the board.', form);
  }
  redirect('/app/curriculum');
}

export async function deleteSyllabus(id: number) {
  await api(`/super/syllabi/${idSeg(id)}`, { method: 'DELETE' });
  redirect('/app/curriculum');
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

export async function addSyllabusSubject(syllabusId: number, _: FormState, form: FormData) {
  return mutate(`/super/syllabi/${idSeg(syllabusId)}/subjects`, 'POST', pick(form, ['name', 'icon', 'color', 'description']), form);
}

export async function deleteSyllabusSubject(syllabusId: number, subjectId: number) {
  await mutate(`/super/syllabi/${idSeg(syllabusId)}/subjects/${idSeg(subjectId)}`, 'DELETE');
}

export async function addSyllabusChapter(syllabusId: number, subjectId: number, _: FormState, form: FormData) {
  return mutate(`/super/syllabi/${idSeg(syllabusId)}/subjects/${idSeg(subjectId)}/chapters`, 'POST', pick(form, ['title', 'description']), form);
}

const PLAN_FIELDS = [
  'key', 'audience', 'name', 'tagline', 'description', 'features', 'monthly_price', 'yearly_price',
  'trial_days', 'is_featured', 'is_active', 'sort_order',
];

export async function savePlan(id: number | null, _: FormState, form: FormData): Promise<FormState> {
  try {
    if (id) await api(`/super/plans/${idSeg(id)}`, { method: 'PATCH', body: pick(form, PLAN_FIELDS) });
    else await api('/super/plans', { body: pick(form, PLAN_FIELDS) });
  } catch (e) {
    return failure(e, 'Could not save the plan.', form);
  }
  updateTag('pricing');
  redirect('/app/plans');
}

export async function togglePlan(id: number) {
  await mutate(`/super/plans/${idSeg(id)}/toggle`, 'POST');
  updateTag('pricing');
}

export async function deletePlan(id: number) {
  await mutate(`/super/plans/${idSeg(id)}`, 'DELETE');
  updateTag('pricing');
}

export async function setEnquiryStatus(id: number, _: FormState, form: FormData) {
  return mutate(`/super/enquiries/${idSeg(id)}`, 'PATCH', pick(form, ['status']));
}

// not in legacy: the platform's outgoing-mail settings (/super/mail-settings).
const MAIL_FIELDS = ['mailer', 'host', 'port', 'encryption', 'username', 'password', 'from_address', 'from_name'];

/** Never hand a typed password back to the browser in the refill values. */
function withoutPassword(state: FormState): FormState {
  if (state?.values) delete state.values.password;
  return state;
}

export async function saveMailSettings(_: FormState, form: FormData): Promise<FormState> {
  try {
    await api('/super/mail-settings', { method: 'PUT', body: pick(form, MAIL_FIELDS) });
  } catch (e) {
    return withoutPassword(failure(e, 'Could not save the mail settings.', form));
  }
  await setFlash('Mail settings saved.');
  redirect('/app/system/email');
}

export async function sendTestMail(_: FormState, form: FormData): Promise<FormState> {
  try {
    const r = await api<{ sent: boolean; error?: string }>('/super/mail-settings/test', {
      body: pick(form, ['to']),
    });
    const to = String(form.get('to') ?? '');
    return r.sent
      ? { ok: true, message: `Test email sent to ${to}.`, values: { to } }
      : { ok: false, message: `The test email failed: ${r.error ?? 'unknown error'}`, values: { to } };
  } catch (e) {
    return failure(e, 'Could not send the test email.', form);
  }
}

// not in legacy: provider credentials (/super/integrations/:provider).
function providerOf(p: string): ProviderKey {
  if (!(PROVIDERS as readonly string[]).includes(p)) throw new Error('Unknown provider');
  return p as ProviderKey;
}

export async function saveIntegration(provider: string, _: FormState, form: FormData): Promise<FormState> {
  const key = providerOf(provider);
  const body: Record<string, unknown> = {};
  for (const f of INTEGRATIONS[key].fields) {
    const v = form.get(f.name);
    if (typeof v !== 'string') continue; // not rendered (other payments gateway)
    if (f.kind === 'secret') {
      if (v !== '') body[f.name] = v; // empty keeps the stored secret
    } else if (f.kind === 'bool') body[f.name] = v === '1';
    else if (f.kind === 'int') body[f.name] = v.trim() === '' ? null : Number(v);
    else body[f.name] = v.trim();
  }
  try {
    await api(`/super/integrations/${seg(key)}`, { method: 'PUT', body });
  } catch (e) {
    const s = failure(e, 'Could not save the settings.', form);
    for (const f of INTEGRATIONS[key].fields) if (f.kind === 'secret') delete s?.values?.[f.name];
    return s;
  }
  refresh();
  return { ok: true, message: 'Settings saved.' };
}

export async function clearIntegrationSecret(provider: string, field: string): Promise<FormState> {
  const key = providerOf(provider);
  if (!INTEGRATIONS[key].fields.some((f) => f.kind === 'secret' && f.name === field)) throw new Error('Unknown field');
  try {
    await api(`/super/integrations/${seg(key)}/secrets/${seg(field)}`, { method: 'DELETE' });
  } catch (e) {
    return failure(e, 'Could not clear the value.');
  }
  refresh();
  return { ok: true, message: 'Cleared.' };
}

export async function testIntegration(provider: string, _: FormState, form: FormData): Promise<FormState> {
  const key = providerOf(provider);
  try {
    const r = await api<{ ok: boolean; message: string }>(`/super/integrations/${seg(key)}/test`, {
      method: 'POST',
      body: key === 'sms' ? pick(form, ['phone']) : {},
    });
    return { ok: r.ok, message: r.message, values: { phone: String(form.get('phone') ?? '') } };
  } catch (e) {
    return failure(e, 'The test could not run.', form);
  }
}

// not in legacy: platform staff accounts (/super/staff), super admin only.
const STAFF_FIELDS = ['name', 'email', 'phone', 'role', 'password'];

export async function saveStaff(id: number | null, _: FormState, form: FormData): Promise<FormState> {
  const body = pick(form, STAFF_FIELDS.filter((f) => form.has(f)));
  try {
    await api(id ? `/super/staff/${idSeg(id)}` : '/super/staff', { method: id ? 'PATCH' : 'POST', body });
  } catch (e) {
    const s = failure(e, 'Could not save the staff account.', form);
    return s && { ...s, values: { ...s.values, password: '' } };
  }
  await setFlash(id ? 'Staff account updated.' : 'Staff account created.');
  redirect('/app/staff');
}

export async function toggleStaff(id: number) {
  await api(`/super/staff/${idSeg(id)}/toggle`, { method: 'POST' });
  refresh();
}

// not in legacy: individual students (Bodhira Direct), added by staff with the self sign-up trial.
export async function createDirectStudent(_: FormState, form: FormData): Promise<FormState> {
  try {
    await api('/super/direct-students', {
      body: pick(form, ['name', 'email', 'phone', 'username', 'gender', 'grade', 'dob', 'password', 'plan_key', 'syllabus_id']),
    });
  } catch (e) {
    const s = failure(e, 'Could not add the student.', form);
    return s && { ...s, values: { ...s.values, password: '' } };
  }
  await setFlash('Student added with a trial subscription.');
  redirect('/app/individual-students');
}
