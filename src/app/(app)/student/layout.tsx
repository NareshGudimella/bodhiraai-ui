import { Suspense } from "react";
import { ClientShell } from "@/components/client-shell";
import { Flash } from "@/components/flash";

/** Student, behind the legacy `subscribed` gate (the API checks it too); the sidebar is in ./nav.ts. */
export default function StudentLayout({ children }: LayoutProps<"/student">) {
  return (
    <ClientShell
      shell="student"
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
