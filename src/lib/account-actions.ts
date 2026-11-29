'use server';

import { refresh } from 'next/cache';
import { api } from './api';
import { failure, forwardForm, type FormState } from './action-result';

/** Account settings (every role): POST /me/profile (multipart) and /me/password. */

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  try {
    await api('/me/profile', { body: forwardForm(form, ['name', 'phone', 'dob', 'gender'], 'avatar') });
    refresh();
    return { ok: true, message: 'Profile updated successfully.' };
  } catch (e) {
    return failure(e, 'Could not update your profile.', form);
  }
}

export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  try {
    // JSON endpoint (no file), so send a plain object, not multipart.
    const field = (k: string) => (typeof form.get(k) === 'string' ? (form.get(k) as string) : null);
    await api('/me/password', {
      body: {
        current_password: field('current_password'),
        password: field('password'),
        password_confirmation: field('password_confirmation'),
      },
    });
    return { ok: true, message: 'Password changed successfully.' };
  } catch (e) {
    // Never echo passwords back into the form.
    const state = failure(e, 'Could not change your password.');
    return state && { ...state, values: undefined };
  }
}

/** not in legacy (2026-11-29): Settings → Sessions. */
export type Session = { id: number; device: string; current: boolean; last_used_at: string | null; created_at: string | null; expires_at: string | null };
export async function loadSessions(): Promise<Session[]> {
  return api<Session[]>('/auth/sessions');
}

export async function revokeSession(id: number): Promise<FormState> {
  try {
    await api(`/auth/sessions/${encodeURIComponent(String(id))}`, { method: 'DELETE' });
    refresh();
    return { ok: true, message: 'Session signed out.' };
  } catch (e) {
    return failure(e, 'Could not sign that session out.');
  }
}

export async function signOutOthers(): Promise<FormState> {
  try {
    await api('/auth/logout-others', { method: 'POST' });
    refresh();
    return { ok: true, message: 'Signed out of every other session.' };
  } catch (e) {
    return failure(e, 'Could not sign out the other sessions.');
  }
}

/** not in legacy (2026-11-29): Settings → Institution (admins): contact details and address. */
export async function saveInstitution(_: FormState, form: FormData): Promise<FormState> {
  const field = (k: string) => (typeof form.get(k) === 'string' ? (form.get(k) as string) : null);
  try {
    await api('/admin/school', { method: 'PATCH', body: Object.fromEntries(['email', 'phone', 'address', 'city', 'state', 'country'].map((k) => [k, field(k)])) });
    refresh();
    return { ok: true, message: 'Institution details saved.' };
  } catch (e) {
    return failure(e, 'Could not save the institution details.', form);
  }
}

/**
 * not in legacy (2026-11-29): the display choices kept on the account (PATCH /me/preferences),
 * so they follow the user to other browsers. Best effort: the browser copy already changed,
 * and the API refuses it (403) while someone views as the user.
 */
export async function savePreferences(prefs: { theme?: 'light' | 'classic' | 'dark'; cards?: 'plain' | 'colorful' }) {
  try {
    await api('/me/preferences', { method: 'PATCH', body: prefs });
  } catch {
    // Kept in this browser only until the next change.
  }
}
