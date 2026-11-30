import { Suspense } from "react";
import { ClientShell } from "@/components/client-shell";
import { Flash } from "@/components/flash";

/** Teacher; the sidebar is in ./nav.ts. Live classes left the teacher panel on 2026-11-29 (their pages stay reachable by URL). */
export default function TeacherLayout({ children }: LayoutProps<"/teacher">) {
  return (
    <ClientShell
      shell="teacher"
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
