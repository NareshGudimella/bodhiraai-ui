import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/dal";
import { ADMIN_ONLY } from "@/lib/roles";
import { CurriculumView } from "../curriculum-view";

export const metadata: Metadata = { title: "Curriculum" };

/** not in legacy (2026-11-29): one board's syllabuses (/app/curriculum/cbse). */
export default async function BoardPage({ params, searchParams }: PageProps<"/admin/curriculum/[board]">) {
  await requireRole(...ADMIN_ONLY);
  const [{ board }, { show }] = await Promise.all([params, searchParams]);
  const view = await CurriculumView({ boardParam: board, show: show === "subscribed" || show === "available" ? show : "" });
  if (!view) notFound();
  return view;
}
