import type { NavItem } from "@/components/nav-links";
import type { Role } from "@/lib/roles";

/** Grouped sidebar (2026-11-29, not in legacy): overview, people by role, academics, the institution. */
export const ADMIN_NAV: NavItem[] = [
  { label: "Dashboard", href: "/app/dashboard", icon: "🏠", group: "Overview" },
  { label: "Analytics", href: "/app/analytics", icon: "📈", group: "Overview" },
  // not in legacy (2026-12-05): attendance, academics, assignments, teachers, seats and fees reports.
  { label: "Reports", href: "/app/reports", icon: "📊", group: "Overview" },
  // People: one section per kind of account (2026-11-29).
  { label: "Students", href: "/app/students", icon: "🎓", group: "People" },
  { label: "Teachers", href: "/app/teachers", icon: "🧑‍🏫", group: "People" },
  { label: "Parents", href: "/app/parents", icon: "👪", group: "People" },
  {
    label: "Admins & managers",
    href: "/app/admins",
    icon: "🛡️",
    group: "People",
  },
  { label: "Classes", href: "/app/classes", icon: "🏫", group: "Academics" },
  { label: "Subjects", href: "/app/subjects", icon: "📚", group: "Academics" },
  // not in legacy (2026-12-05): study notes.
  { label: "Notes", href: "/app/notes", icon: "📒", group: "Academics" },
  {
    label: "Curriculum",
    href: "/app/curriculum",
    icon: "🗂️",
    group: "Academics",
  },
  // not in legacy: watch the Super Admin curricula the school uses.
  {
    label: "Course library",
    href: "/app/library",
    icon: "🎬",
    group: "Academics",
  },
  {
    label: "Plan & billing",
    href: "/app/billing",
    icon: "💳",
    group: "Institution",
  },
  {
    label: "Settings",
    href: "/app/settings",
    icon: "⚙️",
    group: "Institution",
  },
];
export const BRANCHES: NavItem = {
  label: "Branches",
  href: "/app/branches",
  icon: "🏬",
  group: "Academics",
};
// not in legacy: a branch manager has no billing, branches or syllabi.
const BRANCH_MANAGER_HIDDEN = [
  "/app/billing",
  "/app/curriculum",
  "/app/admins",
];

/**
 * Institution Admin (legacy "School Admin") and Branch Manager (not in legacy). `multiBranch`:
 * the institution may have branches (its plan allows several, or it already has one).
 */
export function adminNav(u: { role: Role }, multiBranch: boolean): NavItem[] {
  if (u.role === "branch_manager")
    return ADMIN_NAV.filter((i) => !BRANCH_MANAGER_HIDDEN.includes(i.href));
  if (u.role !== "admin" || !multiBranch) return ADMIN_NAV;
  const at = ADMIN_NAV.findIndex((i) => i.href === "/app/classes") + 1;
  return [...ADMIN_NAV.slice(0, at), BRANCHES, ...ADMIN_NAV.slice(at)];
}
