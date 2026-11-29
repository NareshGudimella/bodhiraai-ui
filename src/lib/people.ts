/**
 * not in legacy (2026-11-29): the institution admin's people sections, one per kind of
 * account. Institution admins and branch managers share the Admins section.
 */
export type Section = 'students' | 'teachers' | 'parents' | 'admins';

export const SECTIONS: Record<Section, { path: string; title: string; one: string; many: string; roles: string[]; icon: string }> = {
  students: { path: '/app/students', title: 'Students', one: 'student', many: 'students', roles: ['student'], icon: '🎓' },
  teachers: { path: '/app/teachers', title: 'Teachers', one: 'teacher', many: 'teachers', roles: ['teacher'], icon: '🧑‍🏫' },
  parents: { path: '/app/parents', title: 'Parents', one: 'parent', many: 'parents', roles: ['parent'], icon: '👪' },
  admins: { path: '/app/admins', title: 'Admins & managers', one: 'admin', many: 'admins', roles: ['admin', 'branch_manager'], icon: '🛡️' },
};

/** The section an account belongs to (unknown roles: students, the largest). */
export function sectionOf(role: string | null | undefined): Section {
  return (Object.keys(SECTIONS) as Section[]).find((k) => SECTIONS[k].roles.includes(role ?? '')) ?? 'students';
}

/** A person's profile page: `/app/teachers/<public id>`. */
export const personHref = (role: string | null | undefined, ref: string | number) => `${SECTIONS[sectionOf(role)].path}/${ref}`;
