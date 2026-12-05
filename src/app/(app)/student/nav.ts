import type { User } from "@/lib/dal";

type Item = {
  label: string;
  href: string;
  icon: string;
  group: string;
  schoolOnly?: boolean;
  individualOnly?: boolean;
};

/**
 * Student sidebar, shared by /student and the checkout pages.
 * 2026-11-29 (not in legacy): grouped, with My progress, Attendance, My class, Planner and
 * Notifications; live classes removed. Individual (Bodhira Direct) students have no class,
 * so they don't get the class-based pages and get My plan instead.
 */
const ITEMS: Item[] = [
  { label: "Dashboard", href: "/app/dashboard", icon: "🏠", group: "Overview" },
  { label: "Planner", href: "/app/planner", icon: "🗓️", group: "Overview" },
  {
    label: "Notifications",
    href: "/app/notifications",
    icon: "🔔",
    group: "Overview",
  },
  { label: "Subjects", href: "/app/subjects", icon: "📚", group: "Learn" },
  { label: "Tests", href: "/app/tests", icon: "📝", group: "Learn" },
  {
    label: "Assignments",
    href: "/app/assignments",
    icon: "📂",
    group: "Learn",
    schoolOnly: true,
  },
  // not in legacy (2026-12-05): study notes from the class teachers.
  {
    label: "Notes",
    href: "/app/notes",
    icon: "📒",
    group: "Learn",
    schoolOnly: true,
  },
  { label: "AI Tutor", href: "/app/ai-tutor", icon: "🤖", group: "Learn" },
  {
    label: "My progress",
    href: "/app/progress",
    icon: "📈",
    group: "Progress",
  },
  {
    label: "Attendance",
    href: "/app/attendance",
    icon: "📊",
    group: "Progress",
    schoolOnly: true,
  },
  { label: "Badges", href: "/app/badges", icon: "🏅", group: "Progress" },
  {
    label: "My class",
    href: "/app/my-class",
    icon: "🏫",
    group: "School",
    schoolOnly: true,
  },
  {
    label: "My plan",
    href: "/app/plan",
    icon: "💳",
    group: "Account",
    individualOnly: true,
  },
  { label: "Profile", href: "/app/profile", icon: "👤", group: "Account" },
  { label: "Settings", href: "/app/settings", icon: "⚙️", group: "Account" },
];

/** A school student has a school; an individual student (Bodhira Direct, or none) doesn't. */
export const isIndividual = (u: Pick<User, "school">) => !u.school;

/**
 * The student's sidebar. `features` (GET /student/features, individual students only): a Basic
 * plan keeps the AI tutor in the menu, marked Premium; opening it offers the upgrade.
 */
export function studentNavItems(
  u: Pick<User, "school">,
  features: { ai_tutor?: boolean } | null,
) {
  const individual = isIndividual(u);
  const items = ITEMS.filter((i) =>
    individual ? !i.schoolOnly : !i.individualOnly,
  );
  if (!individual) return items;
  return features && !features.ai_tutor
    ? items.map((i) =>
        i.href === "/app/ai-tutor" ? { ...i, label: "AI Tutor · Premium" } : i,
      )
    : items;
}
