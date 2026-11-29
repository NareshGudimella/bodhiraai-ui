import type { Metadata } from "next";
import { NotificationsView } from "@/components/inbox/notifications-view";

export const metadata: Metadata = { title: "Notifications" };

export default async function TeacherNotificationsPage({ searchParams }: PageProps<"/teacher/notifications">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  return <NotificationsView basePath="/app/notifications" page={Number(sp.page) || 1} filter={one(sp.filter)} category={one(sp.category)} />;
}
