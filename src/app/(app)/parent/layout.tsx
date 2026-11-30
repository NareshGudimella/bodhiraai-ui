import { Suspense } from "react";
import { ClientShell } from "@/components/client-shell";
import { Flash } from "@/components/flash";

/** Parent; the sidebar (with a section per linked child) is in ./nav.ts. */
export default function ParentLayout({ children }: LayoutProps<"/parent">) {
  return (
    <ClientShell
      shell="parent"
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
