import { Suspense, type ReactNode } from "react";
import { ClientShell } from "@/components/client-shell";
import { Flash } from "@/components/flash";

/** The Web Studio (legacy `/app/website`): super admins and CMS managers; the seo, sales and accounts roles reach only their own pages (ROLE_AREAS). */
export default function CmsLayout({ children }: { children: ReactNode }) {
  return (
    <ClientShell
      shell="cms"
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
