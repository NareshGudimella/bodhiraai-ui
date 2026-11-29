import { Suspense, type ReactNode } from "react";
import { DashboardShell, type NavItem } from "@/components/dashboard-shell";
import { parentApi } from "@/lib/parent-api";

// 2026-11-29 (not in legacy): grouped, with Notifications.
const NAV: NavItem[] = [
  { label: "Dashboard", href: "/app/dashboard", icon: "🏠", group: "Overview" },
  { label: "Notifications", href: "/app/notifications", icon: "🔔", group: "Overview" },
  { label: "Messages", href: "/app/messages", icon: "💬", group: "Overview" },
];
const ACCOUNT: NavItem[] = [{ label: "Settings", href: "/app/settings", icon: "⚙️", group: "Account" }];

export default function ParentLayout({ children }: LayoutProps<"/parent">) {
  // The static frame first; the linked children join the sidebar once the session resolves.
  return (
    <Suspense fallback={<DashboardShell roles={["parent"]} title="Parent" nav={[...NAV, ...ACCOUNT]}>{null}</DashboardShell>}>
      <ParentShell>{children}</ParentShell>
    </Suspense>
  );
}

/** A child's pages, as sidebar items (the same tabs as the child header). */
const CHILD_PAGES: [string, string, string][] = [
  ["Overview", "", "👤"],
  ["Progress", "/progress", "📈"],
  ["Attendance", "/attendance", "📊"],
  ["Performance", "/performance", "🏅"],
  ["Assignments", "/assignments", "📂"],
  ["Class & teachers", "/class", "🏫"],
];

/**
 * Legacy parent layout: a CHILDREN section in the sidebar, one link per linked child.
 * 2026-11-29 (not in legacy): one section per child with every page of theirs, so nothing
 * hides behind the child's overview.
 */
async function ParentShell({ children }: { children: ReactNode }) {
  const kids = await parentApi.children().catch(() => []);
  const nav: NavItem[] = [
    ...NAV,
    ...kids.flatMap((k) => {
      const base = `/app/children/${k.public_id ?? k.id}`;
      // Titled with the child's full name.
      const group = k.name;
      return CHILD_PAGES.map(([label, path, icon]) => ({ label, href: `${base}${path}`, icon, group }));
    }),
    ...ACCOUNT,
  ];
  return (
    <DashboardShell roles={["parent"]} title="Parent" nav={nav}>
      {children}
    </DashboardShell>
  );
}
