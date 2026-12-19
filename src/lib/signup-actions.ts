'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { apiEnvelope, ApiError } from './api';
import { forwardForm } from './action-result';
import { setFlash } from './flash';
import { REF_COOKIE } from './get-app';
import { setSession } from './session';
import type { Plan } from './super-api';

/*
 * not in legacy (2026-12-06): the stepped self sign-up (the account exists from step 1; `signup_step` says which step is
 * still to do). Every call goes through the server so the token stays in the httpOnly cookie.
 */

export type SignupStep = 'contact' | 'password' | 'profile' | 'details' | 'plan';

export type SignupState = {
  step: SignupStep;
  contact_channel: 'email' | 'phone';
  email: string | null;
  phone: string | null;
  name: string | null;
  syllabus_id: number | null;
  syllabi: { board: string; board_name?: string; syllabi: { id: number; board: string; grade: string; name: string; academic_year?: string | null; term?: string | null }[] }[];
  plans: Plan[];
  /** The PMS switch; absent from an older API = trial. */
  signup_mode?: 'trial' | 'direct';
};

export type Sent = { sent_to: string; expires_in: number; channel?: 'email' | 'whatsapp'; code?: string };

export type Result<T = unknown> =
  | { ok: true; data: T; message: string | null }
  | { ok: false; status: number; code?: string; message: string; errors?: Record<string, string[]> };

async function call<T>(path: string, init: { method?: string; body?: unknown; token?: null } = {}): Promise<Result<T>> {
  try {
    const { data, message } = await apiEnvelope<T>(path, init);
    return { ok: true, data, message: message ?? null };
  } catch (e) {
    if (e instanceof ApiError) return { ok: false, status: e.status, code: e.code, message: e.message, errors: e.errors };
    return { ok: false, status: 0, message: 'Could not reach the server. Try again.' };
  }
}

export type Contact = { email: string } | { phone: string };

/** Step 1. A same-contact repeat resumes an unfinished sign-up (the API sends a new code). */
export async function signupStart(contact: Contact): Promise<Result<Sent>> {
  const referral_code = (await cookies()).get(REF_COOKIE)?.value ?? null;
  return call<Sent>('/auth/signup/start', { body: { ...contact, referral_code }, token: null });
}

/** Step 2: signs in exactly like `login` (same cookies). */
export async function signupVerify(contact: Contact, code: string): Promise<Result<null>> {
  const r = await call<{ token: string; refresh_token?: string }>('/auth/signup/verify', {
    body: { ...contact, code, device: 'web' },
    token: null,
  });
  if (!r.ok) return r;
  await setSession(r.data.token, 'student', r.data.refresh_token);
  return { ok: true, data: null, message: r.message };
}

export async function signupLoad(): Promise<Result<SignupState>> {
  return call<SignupState>('/me/signup');
}

const STEP_PATHS = ['contact', 'contact/verify', 'contact/skip', 'password', 'details'] as const;

/** Steps 3, 4 and 6 (JSON bodies). The allowlist keeps the client from reaching other /me paths. */
export async function signupStep(path: (typeof STEP_PATHS)[number], body: Record<string, string | null>): Promise<Result<unknown>> {
  if (!STEP_PATHS.includes(path)) return { ok: false, status: 400, message: 'Unknown step.' };
  return call(`/me/signup/${path}`, { body });
}

/** Step 5: the optional photo goes through the existing POST /me/profile (it needs `name`), then the step itself. */
export async function signupProfile(form: FormData): Promise<Result<unknown>> {
  const name = String(form.get('name') ?? '');
  const photo = forwardForm(form, ['name'], 'avatar');
  if (photo.has('avatar')) {
    const r = await call('/me/profile', { body: photo });
    if (!r.ok) return r;
  }
  return call('/me/signup/profile', { body: { name, syllabus_id: String(form.get('syllabus_id') ?? '') } });
}

/** Step 7: the free trial, or a paid plan (then the same checkout page the old sign-up used). */
export async function signupPlan(planKey: string | null, cycle: 'monthly' | 'yearly'): Promise<Result<null>> {
  const r = await call<{ checkout: { subscription_id: number; subscription_public_id?: string; cycle: string } | null }>('/me/signup/plan', {
    body: planKey ? { plan_key: planKey, cycle } : {},
  });
  if (!r.ok) return r;
  await setFlash(r.message ?? '');
  const c = r.data.checkout;
  redirect(c ? `/app/checkout/${c.subscription_public_id ?? c.subscription_id}?cycle=${c.cycle}` : '/app/dashboard');
}
