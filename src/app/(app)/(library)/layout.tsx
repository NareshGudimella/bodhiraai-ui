import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { navFor, titleFor } from "../super/nav";

/** Subjects and the quiz builder (moved from /content, 2026-11-29: not in legacy).
 * shortcut: /subjects/chapters and /subjects/lessons are fixed segments, so a subject whose slug is "chapters" or
 * "lessons" opens by its id only; move those under the subject if that ever matters. */
export default function LibraryLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardShell roles={["super_admin", "content_manager"]} title={(u) => titleFor(u.role, "super")} nav={(u) => navFor(u.role, "super")}>
      {children}
    </DashboardShell>
  );
}
