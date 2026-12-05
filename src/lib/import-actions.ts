'use server';

import { refresh } from 'next/cache';
import { ApiError, api } from './api';

/** not in legacy (2026-11-29): bulk student import (admins and branch managers). */
export type ImportRow = Record<string, string>;
export type CheckedRow = { row: number; ok: boolean; errors: Record<string, string>; warnings: string[] };
export type CheckResult = {
  rows: CheckedRow[];
  summary: { total: number; valid: number; invalid: number; new_parents: number; linked_parents: number; new_classes: number; seats_left: number | null; academic_year: string };
};
export type RunResult = {
  results: { row: number; ok: boolean; error?: string; student?: { id: number; public_id: string | null; name: string; username: string | null; password: string | null; invite_url?: string | null; login_url?: string | null; class: string | null }; parent?: { name: string; login: string | null; password: string | null; created: boolean } | null }[];
  summary: CheckResult['summary'] & { imported: number; failed: number };
};
type Out<T> = { ok: true; data: T } | { ok: false; message: string };

const call = async <T>(path: string, rows: ImportRow[], createClasses: boolean, invite?: boolean): Promise<Out<T>> => {
  try {
    return { ok: true, data: await api<T>(`/admin/imports/students${path}`, { body: { rows, create_classes: createClasses, ...(invite !== undefined && { invite }) } }) };
  } catch (e) {
    const fields = e instanceof ApiError ? (e.errors as Record<string, string[]> | undefined) : undefined;
    return { ok: false, message: fields ? Object.values(fields)[0]?.[0] ?? 'Invalid file.' : e instanceof ApiError ? e.message : 'Could not reach the server. Try again.' };
  }
};

export async function checkImport(rows: ImportRow[], createClasses: boolean) {
  return call<CheckResult>('/check', rows, createClasses);
}

/** not in legacy (2026-12-05): `invite` (default on in the API): rows without a password get an invite link instead of a generated password. */
export async function runImport(rows: ImportRow[], createClasses: boolean, invite: boolean) {
  const out = await call<RunResult>('', rows, createClasses, invite);
  if (out.ok) refresh();
  return out;
}
