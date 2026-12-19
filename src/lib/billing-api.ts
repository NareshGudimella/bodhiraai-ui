import 'server-only';
import type { PageMeta } from './admin-api';
import { api, apiEnvelope } from './api';
import { load } from './load';
import type { Plan, SchoolModel } from './super-api';
import { seg } from '@/lib/api-path';

export type { Plan };

export type Subscription = {
  id: number;
  public_id?: string;
  subscribable_id: number;
  plan: string;
  status: string;
  trial_ends_at: string | null;
  current_period_start: string | null;
  current_period_end: string | null;
  meta: Record<string, unknown> | null;
};

export type Invoice = {
  id: number;
  public_id?: string;
  number: string;
  plan_name: string;
  cycle: string;
  amount_paise: number;
  tax_paise: number;
  total_paise: number;
  tax_rate_bps: number;
  currency: string;
  status: string;
  issued_at: string;
  paid_at: string | null;
  pdf_path: string | null;
  email_sent_at: string | null;
  billing_name: string | null;
  billing_email: string | null;
};

export type Payment = {
  id: number;
  school_id: number;
  gateway: string;
  plan: string;
  amount_paise: number;
  currency: string;
  status: string;
  period_start: string | null;
  period_end: string | null;
  created_at: string;
  school?: { id: number; slug?: string; name: string } | null;
  // not in legacy (2026-12-05): GET /admin/billing only: the payment's invoice and its delivery.
  invoice?: { id: number; number: string; email_sent_at: string | null; whatsapp_sent_at: string | null; failed: boolean } | null;
};

/** not in legacy (2026-11-29): `meta.summary` of GET /super/billing (every status; `school_id` applies). */
export type PaymentSummary = {
  by_status: Record<string, { count: number; amount_paise: number }>;
  by_gateway: Record<string, { count: number; amount_paise: number }>;
  schools: number;
};

/** SuperAdminService::INDIVIDUAL_PLANS, as the paywall gets them. */
export type IndividualPlan = { name: string; tagline: string; features: string[]; monthly: number; yearly: number };

export type CheckoutSummary = {
  subscription: Subscription;
  plan: Plan;
  cycle: 'monthly' | 'yearly';
  amount_paise: number;
  tax_paise: number;
  total_paise: number;
  tax_rate_pct: number;
  gateway: string;
  demo_mode: boolean;
  key_id: string | null;
  order_id: string | null;
};

export type SignupOptions = {
  syllabi: { board: string; board_name?: string; syllabi: { id: number; board: string; grade: string; name: string; academic_year?: string | null; term?: string | null }[] }[];
  plan: Plan | null;
  cycle: 'monthly' | 'yearly';
  /** not in legacy (2026-12-03): the PMS switch; absent from an older API = trial. */
  signup_mode?: 'trial' | 'direct';
};

export const billingApi = {
  /** Public: no session token. */
  pricing: () => api<{ individual: Plan[]; school: Plan[] }>('/pricing', { token: null }),
  signupOptions: (plan: string, cycle: string) =>
    api<SignupOptions>(
      `/auth/register/student?${new URLSearchParams({ plan, cycle })}`,
      { token: null },
    ),
  paywall: () =>
    api<{
      subscription: (Subscription & { in_trial: boolean; days_remaining: number }) | null;
      plans: Record<string, IndividualPlan>;
    }>('/billing/paywall'),
  /** Throws ApiError 422 (`no_plan`) when the subscription has no plan to pay for. */
  checkout: (id: string, cycle: string) =>
    api<CheckoutSummary>(`/billing/checkout/${seg(id)}?${new URLSearchParams({ cycle })}`),
  invoice: (id: string) => load<Invoice>(`/billing/invoices/${seg(id)}`),
  school: () =>
    load<{
      school: SchoolModel | null;
      payments: Payment[];
      pricing: Record<string, number>;
      pricing_yearly?: Record<string, number>; // not in legacy (2026-12-19): ₹ a year, plans that have one
      gst_rate_pct?: number; // not in legacy (2026-12-05): Web Studio → Billing
      gateway: string;
      configured: boolean;
      students_used: number;
    }>('/admin/billing'),
  payments: async (params: URLSearchParams) => {
    const { data, meta } = await apiEnvelope<Payment[]>(`/super/billing?${params}`);
    return { payments: data, meta: meta as PageMeta & { summary?: PaymentSummary } };
  },
};
