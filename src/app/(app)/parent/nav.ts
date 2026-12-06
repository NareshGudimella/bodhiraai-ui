import type { NavItem } from "@/components/nav-links";

// 2026-11-29 (not in legacy): grouped, with Notifications.
export const PARENT_NAV: NavItem[] = [
  { label: "Dashboard", href: "/app/dashboard", icon: "🏠", group: "Overview" },
  {
    label: "Notifications",
    href: "/app/notifications",
    icon: "🔔",
    group: "Overview",
  },
  { label: "Messages", href: "/app/messages", icon: "💬", group: "Overview" },
];
export const PARENT_ACCOUNT: NavItem[] = [
  { label: "Settings", href: "/app/settings", icon: "⚙️", group: "Account" },
];

/** A child's pages, as sidebar items (the same tabs as the child header). */
const CHILD_PAGES: [string, string, string][] = [
  ["Overview", "", "👤"],
  ["Progress", "/progress", "📈"],
  ["Attendance", "/attendance", "📊"],
  ["Performance", "/performance", "🏅"],
  ["Assignments", "/assignments", "📂"],
  ["Class & teachers", "/class", "🏫"],
  // not in legacy (2026-12-06): study notes, as in the child header.
  ["Notes", "/notes", "📒"],
];

/**
 * Legacy parent layout: a CHILDREN section in the sidebar, one link per linked child.
 * 2026-11-29 (not in legacy): one section per child with every page of theirs, titled with the
 * child's full name, so nothing hides behind the child's overview.
 */
export function parentNav(
  kids: { id: number; public_id?: string | null; name: string }[],
): NavItem[] {
  return [
    ...PARENT_NAV,
    ...kids.flatMap((k) => {
      const base = `/app/children/${k.public_id ?? k.id}`;
      return CHILD_PAGES.map(([label, path, icon]) => ({
        label,
        href: `${base}${path}`,
        icon,
        group: k.name,
      }));
    }),
    ...PARENT_ACCOUNT,
  ];
}
