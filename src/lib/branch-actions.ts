'use server';

import { refresh } from 'next/cache';
import { api, apiEnvelope } from './api';
import { failure, type FormState } from './action-result';
import { idSeg } from './api-path';

/**
 * not in legacy: branches. `schoolId` null is the institution admin's own
 * (/admin/branches); a number is a school managed by super, accounts or sales
 * (/super/schools/:school/branches). The API enforces who may do which.
 */
const base = (schoolId: number | null) => (schoolId ? `/super/schools/${idSeg(schoolId)}/branches` : '/admin/branches');
const pick = (form: FormData) =>
  Object.fromEntries(['name', 'code', 'address', 'city', 'state'].map((f) => [f, typeof form.get(f) === 'string' ? form.get(f) : null]));

export async function saveBranch(schoolId: number | null, branchId: number | null, _: FormState, form: FormData): Promise<FormState> {
  try {
    const r = await apiEnvelope(branchId ? `${base(schoolId)}/${idSeg(branchId)}` : base(schoolId), {
      method: branchId ? 'PATCH' : 'POST',
      // not in legacy (2026-12-22): the grades, when the form shows them (none ticked = all).
      body: { ...pick(form), ...(form.has('grades_shown') && { grades: form.getAll('grades').filter((g) => typeof g === 'string') }) },
    });
    refresh();
    return { ok: true, message: r.message ?? 'Saved.' };
  } catch (e) {
    return failure(e, 'Could not save the branch.', form);
  }
}

export async function toggleBranch(schoolId: number | null, branchId: number) {
  await api(`${base(schoolId)}/${idSeg(branchId)}/toggle`, { method: 'POST' });
  refresh();
}

/** 422 while the branch has users or classes: the message is shown, nothing is deleted. */
export async function deleteBranch(schoolId: number | null, branchId: number): Promise<FormState> {
  try {
    await api(`${base(schoolId)}/${idSeg(branchId)}`, { method: 'DELETE' });
    refresh();
    return { ok: true, message: 'Branch deleted.' };
  } catch (e) {
    return failure(e, 'Could not delete the branch.');
  }
}
