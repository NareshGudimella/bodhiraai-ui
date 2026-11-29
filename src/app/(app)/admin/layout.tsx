import { cache } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import type { NavItem } from "@/components/nav-links";
import { adminApi } from "@/lib/admin-api";
import type { User } from "@/lib/dal";

const NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: "🏠" },
  { label: "Users", href: "/users", icon: "👥" },
  { label: "Classes", href: "/classes", icon: "🏫" },
  { label: "Subjects", href: "/subjects", icon: "📚" },
  // not in legacy: watch the Super Admin curricula the school uses.
  { label: "Content", href: "/library", icon: "🎬" },
  { label: "Curriculum", href: "/curriculum", icon: "🗂️" },
  { label: "Analytics", href: "/analytics", icon: "📈" },
  { label: "Billing", href: "/billing", icon: "💳" },
  { label: "Settings", href: "/settings", icon: "⚙️" },
];
const BRANCHES: NavItem = { label: "Branches", href: "/branches", icon: "🏬" };
// not in legacy: a branch manager has no billing, branches or syllabi.
const BRANCH_MANAGER_HIDDEN = ["/billing", "/curriculum"];

const hasBranches = cache(async () => (await adminApi.branches()).branches.length > 0);

/** Institution Admin (legacy "School Admin") and Branch Manager (not in legacy). */
async function navFor(u: User) {
  if (u.role === "branch_manager") return NAV.filter((i) => !BRANCH_MANAGER_HIDDEN.includes(i.href));
  if (u.role !== "admin") return NAV;
  // Branches show once the institution is multi-branch (or already has one).
  const multi = (u.school?.max_branches ?? 1) > 1 || (await hasBranches());
  return multi ? [...NAV.slice(0, 3), BRANCHES, ...NAV.slice(3)] : NAV;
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
