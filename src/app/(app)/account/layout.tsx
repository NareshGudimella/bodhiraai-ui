import { DashboardShell } from "@/components/dashboard-shell";
import { navFor, titleFor } from "../super/nav";

/** not in legacy (2026-11-29): account settings for the staff roles without a /super area (CMS manager, SEO, content manager). */
export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <DashboardShell roles={["cms_manager", "seo", "content_manager"]} title={(u) => titleFor(u.role, "cms")} nav={(u) => navFor(u.role, "cms")}>
      {children}
    </DashboardShell>
  );
}
