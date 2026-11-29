import { cache } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import type { NavItem } from "@/components/nav-links";
import { adminApi } from "@/lib/admin-api";
import type { User } from "@/lib/dal";

/** Grouped sidebar (2026-11-29, not in legacy): overview, people by role, academics, the institution. */
const NAV: NavItem[] = [
  { label: "Dashboard", href: "/app/dashboard", icon: "🏠", group: "Overview" },
  { label: "Analytics", href: "/app/analytics", icon: "📈", group: "Overview" },
  // People: one section per kind of account (2026-11-29).
  { label: "Students", href: "/app/students", icon: "🎓", group: "People" },
  { label: "Teachers", href: "/app/teachers", icon: "🧑‍🏫", group: "People" },
  { label: "Parents", href: "/app/parents", icon: "👪", group: "People" },
  { label: "Admins & managers", href: "/app/admins", icon: "🛡️", group: "People" },
  { label: "Classes", href: "/app/classes", icon: "🏫", group: "Academics" },
  { label: "Subjects", href: "/app/subjects", icon: "📚", group: "Academics" },
  { label: "Curriculum", href: "/app/curriculum", icon: "🗂️", group: "Academics" },
  // not in legacy: watch the Super Admin curricula the school uses.
  { label: "Course library", href: "/app/library", icon: "🎬", group: "Academics" },
  { label: "Plan & billing", href: "/app/billing", icon: "💳", group: "Institution" },
  { label: "Settings", href: "/app/settings", icon: "⚙️", group: "Institution" },
];
const BRANCHES: NavItem = { label: "Branches", href: "/app/branches", icon: "🏬", group: "Academics" };
// not in legacy: a branch manager has no billing, branches or syllabi.
const BRANCH_MANAGER_HIDDEN = ["/app/billing", "/app/curriculum", "/app/admins"];

const hasBranches = cache(async () => (await adminApi.branches()).branches.length > 0);

/** Institution Admin (legacy "School Admin") and Branch Manager (not in legacy). */
async function navFor(u: User) {
  if (u.role === "branch_manager") return NAV.filter((i) => !BRANCH_MANAGER_HIDDEN.includes(i.href));
  if (u.role !== "admin") return NAV;
  // Branches show once the institution is multi-branch (or already has one).
  const multi = (u.school?.max_branches ?? 1) > 1 || (await hasBranches());
  const at = NAV.findIndex((i) => i.href === "/app/classes") + 1;
  return multi ? [...NAV.slice(0, at), BRANCHES, ...NAV.slice(at)] : NAV;
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <DashboardShell
      roles={["admin", "branch_manager"]}
      title={(u) => (u.role === "branch_manager" ? "Branch Manager" : "Institution Admin")}
      nav={navFor}
    >
      {children}
    </DashboardShell>
  );
}
