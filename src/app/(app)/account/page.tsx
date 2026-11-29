import type { Metadata } from "next";
import { SettingsView } from "@/components/account/settings-view";
import { requireRole } from "@/lib/dal";

export const metadata: Metadata = { title: "Settings" };

export default async function AccountSettingsPage() {
  await requireRole("cms_manager", "seo", "content_manager");
  return <SettingsView />;
}
