import { Suspense } from "react";
import { ClientShell } from "@/components/client-shell";
import { Flash } from "@/components/flash";

/** not in legacy: the SEO panel. Its editors are the Web Studio pages (/cms/pages, /cms/posts, ...), opened from this sidebar. */
export default function SeoLayout({ children }: LayoutProps<"/seo">) {
  return (
    <ClientShell
      shell="seo"
      flash={
        <Suspense>
          <Flash />
        </Suspense>
      }
    >
      {children}
    </ClientShell>
  );
}
