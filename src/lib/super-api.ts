import type { PlanLimits } from '@/lib/plan-limits';
import type { StudentInsights } from './admin-api';
import 'server-only';
import { apiEnvelope } from './api';
import { load } from './load';
import type { PageMeta } from './admin-api';
import { seg } from '@/lib/api-path';

/** Typed reads for /api/v1/super/* (legacy contract). */

export type SchoolRow = {
  id: number;
  slug?: string;
  name: string;
  code: string;
  email: string | null;
  /** Absent for Sales (and the other money fields below). not in legacy */
  plan?: string;
  /** not in legacy (2026-12-19): created as "Not paid"; only Billing opens until it pays. */
  payment_due?: boolean;
  status: string;
  users_count: number;
  classes_count: number;
  city: string | null;
  state: string | null;
  plan_expires_at?: string | null;
  /** not in legacy: branch allowance (absent for Sales) */
  max_branches?: number;
  /** not in legacy (2026-11-29): the detailed list. max_* are absent for Sales. */
  phone?: string | null;
  country?: string | null;
  max_students?: number;
  max_teachers?: number;
  students_count?: number;
  teachers_count?: number;
  parents_count?: number;
  admins_count?: number;
  branches_count?: number;
  syllabi_count?: number;
  last_active_at?: string | null;
  created_by_name?: string | null;
  created_at?: string | null;
  /** The "Bodhira Direct" school (self sign-up students). not in legacy */
  is_direct?: boolean;
};

/** not in legacy: a School Admin account (GET /super/schools/:id/admins). */
export type SchoolAdmin = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  last_login_at: string | null;
  created_at: string | null;
  updated_at?: string | null;
};

export type SchoolModel = {
  id: number;
  slug?: string;
  name: string;
  code: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string;
  plan?: string;
  /** not in legacy (2026-12-19): created as "Not paid"; only Billing opens until it pays. */
  payment_due?: boolean;
  status: string;
  created_at: string | null;
  plan_expires_at?: string | null;
  max_teachers?: number;
  max_students?: number;
  ai_daily_token_limit?: number;
  /** not in legacy: multi-branch when above 1; accounts and super only. */
  max_branches?: number;
  created_by?: number | null;
  logo: string | null;
  settings: { theme?: Record<string, string> } | null;
  /** The "Bodhira Direct" school: no delete, deactivate, billing or seat caps. not in legacy */
  is_direct?: boolean;
};

export type Syllabus = {
  id: number;
  board: string;
  grade: string;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
  /** not in legacy: optional academic year (2025-26) and term (Semester 1) */
  academic_year?: string | null;
  term?: string | null;
  updated_at?: string | null;
};

/** not in legacy: a board a syllabus belongs to (`Syllabus.board` is its code) */
export type Board = {
  id: number;
  code: string;
  name: string;
  type: 'national' | 'state' | 'international' | 'other';
  state: string | null;
  sort_order: number;
  is_active: boolean;
};

export type Plan = {
  id: number;
  slug?: string;
  key: string;
  audience: 'individual' | 'school';
  name: string;
  tagline: string | null;
  description: string | null;
  features: string[] | null;
  monthly_price: number;
  yearly_price: number;
  trial_days: number;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
  // not in legacy (2026-12-19): what a school plan allows
  max_teachers?: number | null;
  max_students?: number | null;
  max_branches?: number | null;
};

export type Enquiry = {
  id: number;
  name: string;
  email: string;
  phone: string;
  grade: string | null;
  board: string | null;
  city: string | null;
  school_name: string | null;
  message: string | null;
  status: string;
  created_at: string | null;
};

/** not in legacy: the platform's outgoing-mail settings. The password is write-only. */
export type MailSettings = {
  source: 'database' | 'none';
  mailer: 'smtp' | 'ses' | 'log';
  host: string | null;
  port: number | null;
  encryption: 'tls' | 'ssl' | 'none';
  username: string | null;
  password_set: boolean;
  // not in legacy (2026-12-06): Amazon SES; the secret access key is write-only
  region: string | null;
  access_key_id: string | null;
  secret_set: boolean;
  config_set: string | null;
  from_address: string;
  from_name: string | null;
  updated_at: string | null;
};

/**
 * not in legacy (2026-12-03): the PMS sign-up switch (/super/signup-mode).
 * `effective_mode` is `trial` while `direct` is saved but checkout can't take a payment.
 */
export type SignupModeView = {
  mode: 'trial' | 'direct';
  effective_mode: 'trial' | 'direct';
  payments: 'live' | 'demo' | 'unavailable';
  updated_at: string | null;
};

/** not in legacy: provider credentials (/super/integrations). Secrets are write-only: only whether each is set. */
export type IntegrationItem = {
  provider: string;
  configured: boolean;
  updated_at: string | null;
  values: Record<string, string | number | boolean | null>;
  secrets: Record<string, boolean>;
  /** whatsapp only: the API's template registry, by field name (not in legacy, 2026-12-06). */
  templates?: Record<string, WhatsappTemplate>;
};

export type WhatsappTemplate = {
  label: string;
  category: 'utility' | 'authentication';
  variables: string[];
  optional_from?: number;
  note?: string;
  when: string;
};

export type StaffRole = 'content_manager' | 'cms_manager' | 'sales' | 'accounts' | 'seo';

/** not in legacy: a platform staff account (/super/staff). */
export type StaffMember = {
  id: number;
  public_id: string;
  name: string;
  email: string;
  phone: string | null;
  role: StaffRole;
  role_label: string;
  status: string;
  last_login_at: string | null;
  created_at: string | null;
};

/** not in legacy: a branch of an institution (/admin/branches, /super/schools/:school/branches). */
export type Branch = {
  id: number;
  public_id: string;
  school_id: number;
  name: string;
  code: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  status: 'active' | 'inactive';
  /** not in legacy (2026-12-22): the grades the branch teaches; null = all. */
  grades?: string[] | null;
  users_count?: number;
  classes_count?: number;
  /** not in legacy (2026-11-29): the institution admin's list only. */
  students_count?: number;
  teachers_count?: number;
  parents_count?: number;
  managers?: BranchManagerRef[];
};
export type BranchManagerRef = { id: number; name: string; email: string | null; status: string; last_login_at: string | null };
/** People (students, teachers, parents) and classes not in any branch. */
export type BranchUnassigned = { users: number; classes: number };

export type DirectStudent = {
  id: number;
  public_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  username: string | null;
  grade: string | null;
  status: string;
  created_at: string | null;
  subscription: { public_id: string; plan: string; status: string; trial_ends_at: string | null; current_period_end: string | null } | null;
  /** not in legacy (2026-11-29): detail for the list */
  last_login_at?: string | null;
  syllabus?: { name: string; board: string; grade: string } | null;
  parents_count?: number;
  lessons_completed?: number;
  quiz_attempts?: number;
  quiz_avg?: number | null;
  ai_messages?: number;
};

export type DirectStudentDetail = DirectStudent & {
  gender: string | null;
  subscriptions: (NonNullable<DirectStudent['subscription']> & { created_at: string | null })[];
  invoices?: { id: number; public_id: string; number: string; plan_name: string | null; cycle: string | null; total_paise: number; currency: string; status: string; issued_at: string | null; paid_at: string | null }[];
  insights: StudentInsights | null;
};

type StudentRef = { id: number; public_id: string; name: string; email: string | null };
export type PlatformSubscription = { id: number; public_id: string; plan: string; status: string; trial_ends_at: string | null; current_period_end: string | null; created_at: string | null; student: StudentRef };
export type PlatformInvoice = {
  id: number;
  public_id: string;
  number: string;
  plan_name: string | null;
  cycle: string | null;
  total_paise: number;
  currency: string;
  status: string;
  issued_at: string | null;
  paid_at: string | null;
  // not in legacy (2026-12-05): an institution's invoice has a school and no student; `delivery` is the email / WhatsApp state.
  student: StudentRef | null;
  school: { id: number; name: string } | null;
  manual: boolean;
  delivery: { email_sent_at: string | null; whatsapp_sent_at: string | null; failed: boolean; error?: string | null };
};

/** not in legacy (2026-11-29): `meta.summary` of GET /super/subscriptions (the search applies, the status filter doesn't). */
export type SubscriptionSummary = { by_status: Record<string, number>; trials_ending_7d: number; trials_over: number; renewing_7d: number; period_ended: number };
/** not in legacy (2026-11-29): `meta.summary` of GET /super/invoices, count and ₹ per status (the search applies). */
export type InvoiceSummary = { by_status: Record<string, { count: number; total_paise: number }> };

export const ENQUIRY_STATUSES = ['new', 'contacted', 'enrolled', 'closed'] as const;

export const PLAN_KEYS = ['free', 'starter', 'pro', 'enterprise'] as const;

type Delta = { current: number; previous: number };
export type SuperHome = {
  platform: Record<string, number>;
  growth: { date: string; users: number; attempts: number }[];
  top_schools: { id: number; slug?: string; name: string; code: string; plan: string; users_count: number; classes_count: number; status: string }[];
  trends: {
    series_30d: { date: string; users: number; students: number; teachers: number; parents: number; attempts: number; lessons: number; ai_messages: number }[];
    totals: Record<'users' | 'students' | 'teachers' | 'parents' | 'attempts' | 'lessons' | 'ai_messages', Delta>;
  };
  breakdowns: {
    users_by_role: Record<string, number>;
    users_by_status: Record<string, number>;
    institutions_by_plan: Record<string, number>;
    institutions_by_status: Record<string, number>;
    students: { direct: number; institution: number };
  };
  revenue: {
    months: { month: string; collected: number; invoiced: number; invoices: number }[];
    individual_subscriptions: { trialing: number; paid: number; other: number };
  };
  engagement: {
    quiz_avg_percent_30d: number | null;
    quiz_attempts_30d: number;
    attendance_percent_30d: number | null;
    ai_tokens_today: number;
    ai_messages_today: number;
    ai_daily_limit_per_user: number;
  };
  attention: {
    expiring_plans: { id: number; slug: string; name: string; plan: string; plan_expires_at: string; days_left: number }[];
    seat_pressure: { id: number; slug: string; name: string; seat: 'teachers' | 'students'; used: number; max: number; percent: number }[];
    pending_approvals: { count: number; items: { id: number; name: string; role: string; school: string | null; school_id: number | null; school_slug: string | null; created_at: string | null }[] };
  };
  recent: {
    institutions: { id: number; slug: string; name: string; plan: string; created_at: string | null }[];
    signups: { id: number; name: string; role: string; created_at: string | null }[];
    leads_7d: { demo_requests: number; contacts: number; total: number };
  };
};

/** not in legacy (2026-11-29): per-row detail of GET /super/users (0 / null where a field doesn't apply to the role). */
export type PlatformUserDetail = {
  school_id?: number | null;
  school_slug?: string | null;
  grade?: string | null;
  gender?: string | null;
  branch?: string | null;
  last_login_at?: string | null;
  classes?: string | null;
  parents_count?: number;
  children_count?: number;
  classes_led?: number;
  lessons_completed?: number;
  quiz_attempts?: number;
  quiz_avg?: number | null;
  subscription?: { plan: string; status: string } | null;
  /** Parents only (null for other roles). Nested timestamps are UTC without a zone marker. */
  family?: {
    children: { name: string; relation: string | null; grade: string | null; school: string | null; classes: string | null; last_login_at: string | null; lessons: number; quiz_avg: number | null }[];
    conversations: number; messages_sent: number; last_message_at: string | null;
  } | null;
  /** Teachers only (null for other roles). */
  teaching?: {
    subjects: string | null; classes: number; students: number; assignments: number; to_grade: number;
    quizzes: number; quizzes_published: number; live_upcoming: number; live_held: number;
  } | null;
  /** Super admins only (not in legacy, 2026-11-29). */
  access?: { sessions: number; actions_30d: number; impersonations_30d: number; last_action: string | null; last_action_at: string | null } | null;
};

/** not in legacy: an audited action by a super admin (GET /super/admin-activity). */
export type AdminActivity = { id: number; action: string; actor: { id: number; name: string }; subject: string | null; ip: string | null; created_at: string };

export type VideoJobLesson = { id: number; title: string | null; chapter: string | null; subject: string | null };
export type VideoProcessing = {
  mode: 'queue' | 'inline';
  queue_error: string | null;
  workers: number | null;
  slots: { concurrency: number; video: number };
  limits: { max_minutes: number; max_resolution: string };
  summary: { lessons_processing: number; lessons_failed: number; active: number; waiting: number; delayed: number; failed: number; completed_24h: number; avg_run_minutes: number | null };
  jobs: {
    id: string;
    state: 'active' | 'waiting' | 'prioritized' | 'delayed' | 'failed' | 'completed';
    lesson: VideoJobLesson | null;
    attempts_made: number;
    attempts: number;
    added_at: string | null;
    started_at: string | null;
    finished_at: string | null;
    run_ms: number | null;
    error: string | null;
  }[];
  lessons: (VideoJobLesson & { status: 'processing' | 'failed'; updated_at: string | null })[];
};

export const superApi = {
  home: () => load<SuperHome>('/super/home'),
  adminActivity: () => load<AdminActivity[]>('/super/admin-activity'),
  schools: async (params: URLSearchParams) => {
    const { data, meta } = await apiEnvelope<SchoolRow[]>(`/super/schools?${params}`);
    return { schools: data, meta: meta as PageMeta };
  },
  school: (id: string) =>
    load<{
      school: SchoolModel;
      stats: {
        students: number;
        teachers: number;
        parents: number;
        classes: number;
        subjects: number;
        attendance_percent: number;
        avg_quiz_percent: number;
        mrr?: number;
      };
      admins: { id: number; name: string; email: string | null; phone: string | null; status: string }[];
      /** not in legacy (2026-11-29): super admins only. Institution admins may "Login as" their branch managers. */
      admin_login_as?: boolean;
    }>(`/super/schools/${seg(id)}`),
  /** not in legacy: the school's School Admin accounts. */
  schoolAdmins: (id: string | number) => load<SchoolAdmin[]>(`/super/schools/${seg(id)}/admins`),
  users: async (params: URLSearchParams) => {
    const { data, meta } = await apiEnvelope<
      ({ id: number; name: string; email: string | null; phone: string | null; role: string; school: string | null; status: string; created_at: string | null } & PlatformUserDetail)[]
    >(`/super/users?${params}`);
    return { users: data, meta: meta as PageMeta };
  },
  revenue: () =>
    load<{
      mrr: number;
      arr: number;
      by_plan: { plan: string; count: number; price: number; mrr_contribution: number }[];
      by_status: { active: number; inactive: number; suspended: number };
      expiring_soon: { id: number; slug?: string; name: string; plan: string; plan_expires_at: string }[];
      /** not in legacy (2026-11-29) */
      lapsed: { id: number; slug?: string; name: string; plan: string; plan_expires_at: string; mrr: number }[];
      lapsed_mrr: number;
      expiring_mrr: number;
      individual: { plan: string; name: string; monthly: number; active: number; trialing: number }[];
      individual_mrr: number;
      collected_12m: { month: string; institutions: number; individuals: number }[];
    }>('/super/revenue'),
  aiUsage: () =>
    load<{
      totals: { sessions: number; messages: number; tokens: number; avg_messages_per_session: number };
      top_users: { name: string; role: string | null; sessions: number }[];
      engagement_14d: { date: string; sessions: number; lessons: number; attempts: number }[];
    }>('/super/ai-usage'),
  /** not in legacy (2026-11-29): lesson-video transcodes (super admins and content managers). */
  videoProcessing: () => load<VideoProcessing>('/super/video-processing'),
  health: () =>
    load<{
      overall: string;
      checks: { name: string; status: string; detail: string | null; latency_ms: number | null }[];
      environment: string;
      node_version?: string;
      app_url?: string | null;
      checked_at: string;
      /** not in legacy (2026-11-29) */
      runtime?: {
        uptime_s: number; started_at: string; platform: string; timezone: string; cpus: number; load_avg: number[];
        memory: { rss: number; heap_used: number; heap_total: number; system_total: number; system_free: number };
      };
      database?: {
        version: string | null; size_bytes: number | null; started_at: string | null; connections: number | null; max_connections: number | null;
        migrations_applied: number | null; last_migration_at: string | null; tables: { name: string; rows: number; bytes: number }[];
      };
      queue?: { waiting: number; active: number; delayed: number; failed: number } | null;
      integrations?: { provider: string; configured: boolean; updated_at: string | null }[];
    }>('/super/health'),
  schoolFormOptions: (schoolId?: string) =>
    load<{ syllabi: Syllabus[]; selected: number[]; plan_prices?: Record<string, number>; plan_limits?: Record<string, PlanLimits> }>(
      `/super/schools/form-options${schoolId ? `?school=${encodeURIComponent(schoolId)}` : ''}`,
    ),
  boards: () => load<Board[]>('/super/boards'),
  syllabi: () => load<(Syllabus & { subjects_count: number; schools_count: number; /** not in legacy: platform library only */ library_subjects_count?: number })[]>('/super/syllabi'),
  syllabus: (id: string) =>
    load<{
      syllabus: Syllabus;
      subjects: { id: number; url_slug?: string; name: string; icon: string | null; color: string | null; description: string | null; chapters_count: number }[];
    }>(`/super/syllabi/${seg(id)}`),
  syllabusSubject: (id: string, subjectId: string) =>
    load<{
      syllabus: Syllabus;
      subject: { id: number; url_slug?: string; name: string; icon: string | null; grade: string | null };
      chapters: { id: number; url_slug?: string; title: string; description: string | null; is_published: boolean; lessons_count: number }[];
    }>(`/super/syllabi/${seg(id)}/subjects/${seg(subjectId)}`),
  staff: async (params: URLSearchParams) => {
    const { data, meta } = await apiEnvelope<StaffMember[]>(`/super/staff?${params}`);
    return { staff: data, meta: meta as PageMeta };
  },
  staffMember: (id: string) => load<StaffMember>(`/super/staff/${seg(id)}`),
  /** not in legacy (2026-11-29): one individual student (`invoices` only for super admin and accounts). */
  directStudent: (id: string) => load<DirectStudentDetail>(`/super/direct-students/${seg(id)}`),
  directStudents: async (params: URLSearchParams) => {
    const { data, meta } = await apiEnvelope<DirectStudent[]>(`/super/direct-students?${params}`);
    return { students: data, meta: meta as PageMeta };
  },
  subscriptions: async (params: URLSearchParams) => {
    const { data, meta } = await apiEnvelope<PlatformSubscription[]>(`/super/subscriptions?${params}`);
    return { rows: data, meta: meta as PageMeta & { summary?: SubscriptionSummary } };
  },
  invoices: async (params: URLSearchParams) => {
    const { data, meta } = await apiEnvelope<PlatformInvoice[]>(`/super/invoices?${params}`);
    return { rows: data, meta: meta as PageMeta & { summary?: InvoiceSummary } };
  },
  schoolBranches: (id: string | number) => load<{ max_branches: number; branches: Branch[] }>(`/super/schools/${seg(id)}/branches`),
  mailSettings: () => load<MailSettings>('/super/mail-settings'),
  integrations: () => load<Record<string, IntegrationItem>>('/super/integrations'),
  plans: () => load<Plan[]>('/super/plans'),
  plan: (id: string) => load<Plan>(`/super/plans/${seg(id)}`),
  enquiries: async (params: URLSearchParams) => {
    const { data, meta } = await apiEnvelope<{ enquiries: Enquiry[]; counts: Record<string, number>; status: string | null }>(
      `/super/enquiries?${params}`,
    );
    return { ...data, meta: meta as PageMeta };
  },
};

export { boardLabel } from './boards';
