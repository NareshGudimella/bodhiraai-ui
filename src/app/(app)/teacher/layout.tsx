import { DashboardShell } from "@/components/dashboard-shell";

const NAV = [
  { label: "Dashboard", href: "/dashboard", icon: "🏠" },
  { label: "Classes", href: "/classes", icon: "🏫" },
  { label: "Assignments", href: "/assignments", icon: "📝" },
  { label: "Quizzes", href: "/quizzes", icon: "📊" },
  { label: "Live classes", href: "/live-classes", icon: "🎥" },
  { label: "Messages", href: "/messages", icon: "💬" },
  { label: "Settings", href: "/settings", icon: "⚙️" },
];

export default function TeacherLayout({ children }: LayoutProps<"/teacher">) {
  return (
    <DashboardShell roles={["teacher"]} title="Teacher" nav={NAV}>
      {children}
    </DashboardShell>
  );
}
