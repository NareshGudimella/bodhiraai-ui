import { DashboardShell } from "@/components/dashboard-shell";
import { SEO_NAV } from "../cms/(studio)/nav";
import { navFor, titleFor } from "../super/nav";

/** not in legacy: the SEO panel. Its editors are the Web Studio pages (/cms/pages, /cms/posts, ...), opened from this sidebar. */
export default function SeoLayout({ children }: LayoutProps<"/seo">) {
  return (
    <DashboardShell roles={["super_admin", "cms_manager", "seo"]} title={(u) => titleFor(u.role, "cms")} nav={(u) => (u.role === "cms_manager" ? navFor(u.role, "cms") : SEO_NAV)}>
      {children}
    </DashboardShell>
  );
}
