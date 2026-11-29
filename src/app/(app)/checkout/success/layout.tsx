import { DashboardShell } from "@/components/dashboard-shell";
import { studentNav } from "../../student/nav";

/** The thank-you page sits in the student frame (legacy layouts.student) without the paywall gate. */
export default function CheckoutSuccessLayout({ children }: LayoutProps<"/checkout/success">) {
  return (
    <DashboardShell roles={["student"]} title="Student" nav={studentNav}>
      {children}
    </DashboardShell>
  );
}
