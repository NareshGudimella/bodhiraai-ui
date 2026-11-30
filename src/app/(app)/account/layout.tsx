import { Suspense } from "react";
import { ClientShell } from "@/components/client-shell";
import { Flash } from "@/components/flash";

/** not in legacy (2026-11-29): account settings for the staff roles without a /super area (CMS manager, SEO, content manager). */
export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <ClientShell
      shell="account"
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
