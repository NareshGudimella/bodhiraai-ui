import type { Metadata } from "next";
import { Card, PageHeader } from "@/components/ui";
import { SyllabusForm } from "../syllabus-form";
import { requireRole } from "@/lib/dal";
import { CONTENT } from "@/lib/roles";
import { superApi } from "@/lib/super-api";

export const metadata: Metadata = { title: "New syllabus" };

/** `?board=CBSE&grade=3` (from "+ Add" in the curriculum grid) prefills the form. */
export default async function NewSyllabusPage({ searchParams }: PageProps<"/super/curriculum/new">) {
  await requireRole(...CONTENT);
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const [boards, existing] = await Promise.all([superApi.boards(), superApi.syllabi()]);
  const board = boards.find((b) => b.is_active && b.code === one("board"))?.code;
  const grade = one("grade")?.match(/^\d{1,2}$/)?.[0];
  return (
    <>
      <PageHeader back={{ href: "/app/curriculum", label: "Curriculum" }} title="New syllabus" />
      <Card>{/* Keyed by the prefill: the page is reused when only ?board=&grade= change, which would keep the last form's values. */}
        <SyllabusForm key={`${board ?? ""}-${grade ?? ""}`} boards={boards} existing={existing} initial={{ board, grade }} /></Card>
    </>
  );
}
