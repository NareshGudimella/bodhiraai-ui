import { DashboardShell } from "@/components/dashboard-shell";
import { SEO_NAV } from "../cms/(studio)/nav";

/** not in legacy: the SEO panel. Its editors are the Web Studio pages (/cms/pages, /cms/posts, ...), opened from this sidebar. */
export default function SeoLayout({ children }: LayoutProps<"/seo">) {
  return (
    <DashboardShell roles={["super_admin", "seo"]} title="SEO" nav={SEO_NAV}>
      {children}
    </DashboardShell>
  );
}
