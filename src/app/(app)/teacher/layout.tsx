import { DashboardShell } from "@/components/dashboard-shell";

// Live classes left the teacher panel on 2026-11-29 (their pages stay reachable by URL).
const NAV = [
  { label: "Dashboard", href: "/app/dashboard", icon: "🏠", group: "Overview" },
  { label: "Notifications", href: "/app/notifications", icon: "🔔", group: "Overview" },
  { label: "Messages", href: "/app/messages", icon: "💬", group: "Overview" },
  { label: "Classes", href: "/app/classes", icon: "🏫", group: "Teaching" },
  { label: "Students", href: "/app/students", icon: "👥", group: "Teaching" },
  { label: "Attendance", href: "/app/attendance", icon: "✅", group: "Teaching" },
  { label: "Assignments", href: "/app/assignments", icon: "📝", group: "Teaching" },
  { label: "Grading", href: "/app/grading", icon: "📥", group: "Teaching" },
  { label: "Tests", href: "/app/tests", icon: "📊", group: "Teaching" },
  { label: "Class reports", href: "/app/reports", icon: "📈", group: "Insights" },
  { label: "Settings", href: "/app/settings", icon: "⚙️", group: "Account" },
];

export default function TeacherLayout({ children }: LayoutProps<"/teacher">) {
  return (
    <DashboardShell roles={["teacher"]} title="Teacher" nav={NAV}>
      {children}
    </DashboardShell>
  );
}
