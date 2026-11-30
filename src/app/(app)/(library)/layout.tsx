import { Suspense, type ReactNode } from "react";
import { ClientShell } from "@/components/client-shell";
import { Flash } from "@/components/flash";

/** Subjects and the quiz builder (moved from /content, 2026-11-29: not in legacy).
 * shortcut: /subjects/chapters and /subjects/lessons are fixed segments, so a subject whose slug is "chapters" or
 * "lessons" opens by its id only; move those under the subject if that ever matters. */
export default function LibraryLayout({ children }: { children: ReactNode }) {
  return (
    <ClientShell
      shell="library"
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
