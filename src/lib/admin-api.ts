import 'server-only';
import { apiEnvelope } from './api';
import { load } from './load';
import { seg } from '@/lib/api-path';
import type { Branch, BranchUnassigned } from './super-api';

/** Typed reads for /api/v1/admin/* (legacy contract plus the two web helpers). */

export type PageMeta = { current_page: number; per_page: number; total: number; last_page: number };

export type AdminUserRow = {
  id: number;
  public_id?: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: string;
  grade: string | null;
  status: string;
  avatar: string | null;
  /** not in legacy: the branch (null = the whole institution). */
  branch_id?: number | null;
  branch?: BranchRef | null;
  /** not in legacy (2026-12-06): an invited user's latest invite (when it was sent, when it expires). */
  invite?: { sent_email_at: string | null; sent_whatsapp_at: string | null; expires_at: string | null } | null;
  /** not in legacy (2026-11-29): the list's extra columns. */
  last_login_at?: string | null;
  created_at?: string | null;
  /** Students. */
  classes?: { id: number; slug: string | null; label: string; academic_year?: string | null }[];
  parents_count?: number;
  lessons_completed?: number;
  quiz_attempts?: number;
  avg_quiz_percent?: number | null;
  /** Teachers. */
  classes_count?: number;
  subjects_count?: number;
  /** Parents. */
  children?: { id: number; name: string }[];
};

export type BranchRef = { id: number; public_id: string; name: string; code: string | null };

export type ParentContactRequest = { id: number; name: string; phone: string | null; email: string | null; relation: string | null; created_at: string;
  /** not in legacy (2026-12-06): who linked or dismissed it. */
  handled_by?: { id: number; name: string } | null;
};

export type AdminUser = AdminUserRow & {
  username: string | null;
  gender: string | null;
  dob: string | null;
  /** not in legacy (2026-12-05): a student's pending parent contact (added in onboarding). */
  parent_contact_requests?: ParentContactRequest[];
};

export type AdminSubject = {
  id: number;
  name: string;
  slug: string;
  url_slug?: string;
  grade: string | null;
  icon: string | null;
  color: string | null;
  description: string | null;
  is_active: boolean;
  chapters_count: number;
  /** not in legacy (2026-11-29). */
  lessons_count?: number;
  videos_count?: number;
  quizzes_count?: number;
  classes_count?: number;
  teachers?: string[];
  avg_quiz_percent?: number | null;
  quiz_attempts?: number;
  source?: 'school' | 'curriculum';
  board?: string | null;
  syllabus?: { id: number; name: string } | null;
};

/** GET /admin/content: published Super Admin curricula the school uses (plus its own subjects). not in legacy */
export type AdminContentLesson = {
  id: number;
  title: string;
  type: string;
  duration_sec: number;
  playback: 'hls' | 'url' | 'processing' | null;
  /** Signed link (expires): plain `<img>`, never cached. */
  thumbnail: string | null;
};
export type AdminContent = {
  syllabi: {
    /** Null for the last group: the school's own subjects outside any used curriculum. */
    id: number | null;
    name: string;
    subjects: {
      id: number;
      name: string;
      grade: string | null;
      chapters: { id: number; title: string; lessons: AdminContentLesson[] }[];
    }[];
  }[];
};

export const adminApi = {
  /** not in legacy: the institution's branches and the cap (admins only). */
  branches: () => load<{ max_branches: number; branches: Branch[]; unassigned?: BranchUnassigned; login_as?: boolean }>('/admin/branches'),
  home: () =>
    load<{
      admin: { name: string; school: string | null; school_code: string | null };
      stats: {
        students: number;
        teachers: number;
        parents: number;
        classes: number;
        subjects: number;
        attendance_percent: number;
        active_assignments: number;
      };
      recent_signups: { id: number; public_id?: string; name: string; role: string; role_label: string | null; created_at: string | null }[];
      recent_attempts: { student: string | null; quiz: string | null; subject: string | null; percent: number; submitted_at: string | null }[];
    }>('/admin/home'),
  users: async (params: URLSearchParams) => {
    const { data, meta } = await apiEnvelope<AdminUserRow[]>(`/admin/users?${params}`);
    return { users: data, meta: meta as PageMeta };
  },
  /** Branch choices for forms and filters: the admin's own; a branch manager is pinned to its branch by the API. */
  branchOptions: async (role: string): Promise<Branch[]> => (role === 'admin' ? (await load<{ branches: Branch[] }>('/admin/branches')).branches : []),
  /** Seat usage vs the school's caps (null without a school). */
  /** not in legacy (2026-11-29): the admin's own institution (Settings → Institution). */
  school: () =>
    load<{
      id: number; name: string; code: string | null; email: string | null; phone: string | null; address: string | null; city: string | null; state: string | null; country: string | null;
      logo: string | null; plan: string; status: string; plan_expires_at: string | null; max_students: number; max_teachers: number; max_branches: number; ai_daily_token_limit: number;
      admin_login_as: boolean; created_at: string | null;
    }>('/admin/school'),
  seats: () =>
    load<{ teachers_used: number; teachers_max: number; students_used: number; students_max: number } | null>('/admin/users/seats'),
  user: (id: string) => load<AdminUser>(`/admin/users/${seg(id)}`),
  /** not in legacy (2026-11-29): the profile page's summary for one account. */
  userInsights: (id: string) => load<UserInsights>(`/admin/users/${seg(id)}/insights`),
  classes: () =>
    load<
      {
        id: number;
        slug?: string;
        label: string;
        grade: string;
        section: string;
        academic_year: string | null;
        class_teacher: string | null;
        students_count: number;
        subjects_count: number;
        branch_id?: number | null;
        branch?: BranchRef | null;
        /** not in legacy (2026-11-29). */
        attendance_30d_percent?: number | null;
        marked_today?: boolean;
        avg_quiz_percent?: number | null;
        open_assignments?: number;
        pending_grading?: number;
        subjects_without_teacher?: number;
      }[]
    >('/admin/classes'),
  class: (id: string) =>
    load<{
      class: { id: number; slug?: string; label: string; grade: string; section: string; academic_year: string | null; class_teacher: string | null; class_teacher_id?: number | null; branch?: BranchRef | null };
      students: { id: number; name: string; roll_no: string | null; grade: string | null; avatar: string | null }[];
      subjects: { id: number; name: string; teacher_id: number | null; icon: string | null; grade: string | null }[];
    }>(`/admin/classes/${seg(id)}`),
  classOptions: (id: string) =>
    load<{
      available_students: { id: number; name: string; grade: string | null }[];
      available_subjects: { id: number; name: string; grade: string | null }[];
      teachers: { id: number; name: string }[];
    }>(`/admin/classes/${seg(id)}/options`),
  /** not in legacy (2026-11-29): the class page's attendance, students, subjects and coursework. */
  classInsights: (id: string) => load<ClassInsights>(`/admin/classes/${seg(id)}/insights`),
  /** `withCurricula` (not in legacy, 2026-11-29): also the subscribed syllabuses' subjects. */
  subjects: (withCurricula = false) => load<AdminSubject[]>(`/admin/subjects${withCurricula ? '?include=curricula' : ''}`),
  content: () => load<AdminContent>('/admin/content'),
  analytics: () =>
    load<{
      classes: { id: number; slug?: string; label: string; students: number; attendance_percent: number; avg_quiz_percent: number }[];
      attendance_trend: { date: string; percent: number }[];
      totals: { lessons_completed: number; quiz_attempts: number; avg_quiz_percent: number };
      /** not in legacy (2026-11-29); optional until every API serves it. */
      insights?: AnalyticsInsights;
    }>('/admin/analytics'),
  links: (id: string) =>
    load<{
      links: { id: number; name: string; role: string; pivot: { relation: string | null } }[];
      linkable: { id: number; name: string; grade?: string | null; phone?: string | null }[];
    }>(`/admin/users/${seg(id)}/links`),
  syllabi: () =>
    load<{
      school: { id: number; name: string };
      syllabi: { id: number; board: string; grade: string; name: string; description: string | null; subjects_count: number; academic_year?: string | null; term?: string | null; subjects?: { id: number; name: string; icon: string | null; chapters: number; lessons: number }[] }[];
      opted_ids: number[];
    }>('/admin/syllabi'),
};

/** not in legacy (2026-11-29): GET /admin/analytics → insights. */
export type StudentStanding = { id: number; name: string; quiz_attempts: number; avg_quiz_percent: number; lessons_completed: number };
export type AnalyticsInsights = {
  activity_30d: { date: string; lessons: number; quizzes: number; ai_questions: number }[];
  engagement: { students: number; active_7d: number; active_30d: number; never_signed_in: number; active_7d_percent: number };
  subjects: { id: number; name: string; quiz_attempts: number; avg_quiz_percent: number; pass_percent: number }[];
  assignments: { total: number; published: number; overdue: number; submissions: number; graded: number; pending_grading: number; submission_percent: number };
  ai_tutor: { sessions_30d: number; students_30d: number; questions_30d: number };
  top_students: StudentStanding[];
  needs_attention: StudentStanding[];
};

/** not in legacy (2026-11-29): GET /admin/users/:user/insights. */
type Attempt = { id: number; quiz: string; percent: number; passed: boolean; submitted_at: string | null };
export type StudentInsights = {
  classes: { id: number; slug: string | null; label: string; subjects: number; class_teacher: string | null }[];
  lessons: { completed: number; in_progress: number; watch_minutes: number };
  quizzes: { attempts: number; avg_percent: number | null; best_percent: number | null; pass_percent: number | null };
  recent_attempts: (Attempt & { subject: string | null })[];
  recent_lessons: { id: number; title: string; status: string; progress: number | null; at: string | null }[];
  attendance_30d: { percent: number | null; present: number; late: number; absent: number; excused: number; marked: number };
  assignments: { assigned: number; submitted: number; graded: number; missing: number; late: number; avg_score_percent: number | null };
  ai_tutor: { sessions: number; questions_30d: number };
  activity_30d: { date: string; lessons: number; quizzes: number }[];
};
export type TeacherInsights = {
  classes: { id: number; slug: string | null; label: string; is_class_teacher: boolean; students: number; subjects: string[] }[];
  students: number;
  assignments: { created: number; published: number; submissions: number; pending: number };
  quizzes_created: number;
  live_classes: { upcoming: number; held: number };
  activity_30d: { date: string; graded: number; assignments: number }[];
  recent_submissions: { id: number; student: string; assignment: string; submitted_at: string | null; graded: boolean; score: number | null; max_marks: number | null }[];
};
export type ParentInsights = {
  children: { id: number; public_id: string; name: string; grade: string | null; status: string; relation: string | null; last_login_at: string | null; avg_quiz_percent: number | null; lessons_completed: number; attendance_30d_percent: number | null }[];
  activity_30d: { date: string; lessons: number; quizzes: number }[];
  recent_attempts: (Attempt & { child: string })[];
};
export type UserInsights = {
  last_login_at: string | null;
  created_at: string | null;
  student?: StudentInsights;
  teacher?: TeacherInsights;
  parent?: ParentInsights;
};

/** not in legacy (2026-11-29): GET /admin/classes/:class/insights. */
export type ClassInsights = {
  attendance_14d: { date: string; marked: number; percent: number | null }[];
  attendance_14d_percent: number | null;
  avg_quiz_percent: number | null;
  students: { id: number; public_id: string | null; name: string; avatar: string | null; status: string; roll_no: string | null; last_login_at: string | null; attendance_30d_percent: number | null; avg_quiz_percent: number | null; quiz_attempts: number; lessons_completed: number; parents_count: number; assignments_handed_in: number }[];
  subjects: { id: number; name: string; icon: string | null; color: string | null; teacher: { id: number; name: string } | null; chapters: number; lessons: number; quizzes: number; avg_quiz_percent: number | null; quiz_attempts: number }[];
  assignments: {
    published: number;
    overdue: number;
    submission_percent: number | null;
    recent: { id: number; slug: string | null; title: string; subject: string | null; due_date: string | null; is_published: boolean; max_marks: number | null; submitted: number; graded: number }[];
  };
};
