import type { Metadata } from "next";
import { SettingsView } from "@/components/account/settings-view";

export const metadata: Metadata = { title: "Settings" };

/** 2026-11-30: no server work; the role check is the proxy's (ROLE_AREAS gives /super to super admin, sales and accounts, as STAFF_ALL did) and the API's. */
export default function SuperSettingsPage() {
  return <SettingsView />;
}
