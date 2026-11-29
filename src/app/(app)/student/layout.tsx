import { DashboardShell } from "@/components/dashboard-shell";
import { requireStudent } from "@/lib/dal";
import { studentNav } from "./nav";

export default function StudentLayout({ children }: LayoutProps<"/student">) {
  return (
    <DashboardShell roles={["student"]} title="Student" nav={studentNav} authorize={requireStudent}>
      {children}
    </DashboardShell>
  );
}
