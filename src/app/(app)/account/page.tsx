import type { Metadata } from "next";
import { SettingsView } from "@/components/account/settings-view";

export const metadata: Metadata = { title: "Settings" };

/** 2026-11-30: loaded in the browser (not in legacy). proxy.ts keeps other roles out (ROLE_AREAS '/account'). */
export default function AccountSettingsPage() {
  return <SettingsView />;
}
