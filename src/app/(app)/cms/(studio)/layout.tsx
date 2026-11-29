import { DashboardShell } from "@/components/dashboard-shell";
import { navFor, titleFor } from "../../super/nav";

/** The Web Studio (legacy `/app/website`): super admins and CMS managers; the seo, sales and accounts roles reach only their own pages (ROLE_AREAS). */
export default function CmsLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell
      roles={["super_admin", "cms_manager", "seo", "sales", "accounts"]}
      title={(u) => titleFor(u.role, "cms")}
      nav={(u) => navFor(u.role, "cms")}
    >
      {children}
    </DashboardShell>
  );
}
