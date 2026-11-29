import type { Metadata } from "next";
import { requireRole } from "@/lib/dal";
import { ADMIN_ONLY } from "@/lib/roles";
import { CurriculumView } from "./curriculum-view";

export const metadata: Metadata = { title: "Curriculum" };

export default async function AdminSyllabiPage({ searchParams }: PageProps<"/admin/curriculum">) {
  await requireRole(...ADMIN_ONLY);
  const { show } = await searchParams;
  return <CurriculumView boardParam={null} show={show === "subscribed" || show === "available" ? show : ""} />;
}
