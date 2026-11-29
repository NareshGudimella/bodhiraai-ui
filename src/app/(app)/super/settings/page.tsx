import type { Metadata } from "next";
import { SettingsView } from "@/components/account/settings-view";
import { requireRole } from "@/lib/dal";
import { STAFF_ALL } from "@/lib/roles";

export const metadata: Metadata = { title: "Settings" };

export default async function SuperSettingsPage() {
  await requireRole(...STAFF_ALL);
  return <SettingsView />;
}
