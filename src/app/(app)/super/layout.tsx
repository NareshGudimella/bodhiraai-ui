import { DashboardShell } from "@/components/dashboard-shell";
import { navFor, titleFor } from "./nav";

/** Super admin, sales and accounts; content managers only reach the syllabi. Pages gate themselves with requireRole(). */
export default function SuperAdminLayout({ children }: LayoutProps<"/super">) {
  return (
    <DashboardShell
      roles={["super_admin", "sales", "accounts", "content_manager"]}
      title={(u) => titleFor(u.role, "super")}
      nav={(u) => navFor(u.role, "super")}
    >
      {children}
    </DashboardShell>
  );
}
