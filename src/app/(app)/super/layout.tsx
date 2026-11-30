import { Suspense } from "react";
import { ClientShell } from "@/components/client-shell";
import { Flash } from "@/components/flash";

/** Super admin, sales and accounts; content managers only reach the syllabi. Pages gate themselves with requireRole(). */
export default function SuperAdminLayout({ children }: LayoutProps<"/super">) {
  return (
    <ClientShell
      shell="super"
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
