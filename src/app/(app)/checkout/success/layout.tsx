import { Suspense } from "react";
import { ClientShell } from "@/components/client-shell";
import { Flash } from "@/components/flash";

/** The thank-you page sits in the student frame (legacy layouts.student) without the paywall gate. */
export default function CheckoutSuccessLayout({
  children,
}: LayoutProps<"/checkout/success">) {
  return (
    <ClientShell
      shell="checkout"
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
