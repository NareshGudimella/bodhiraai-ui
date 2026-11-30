import { Suspense } from "react";
import { ClientShell } from "@/components/client-shell";
import { Flash } from "@/components/flash";

/** Institution Admin (legacy "School Admin") and Branch Manager (not in legacy); the sidebar is in ./nav.ts. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <ClientShell
      shell="admin"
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
