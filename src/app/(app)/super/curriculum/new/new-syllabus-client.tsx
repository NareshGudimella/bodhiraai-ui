"use client";

import { useSearchParams } from "next/navigation";
import { Card, PageHeader } from "@/components/ui";
import { SyllabusForm } from "../syllabus-form";
import { useBoardsAndSyllabi } from "../use-curriculum";

// 2026-11-30: loaded in the browser (not in legacy)

/** `?board=CBSE&grade=3` (from "+ Add" in the curriculum grid) prefills the form. */
export function NewSyllabusClient() {
  const sp = useSearchParams();
  const one = (k: string) => sp.get(k) ?? undefined;
  const { boards, syllabi: existing, gate } = useBoardsAndSyllabi();
  if (!boards || !existing) return gate;
  const board = boards.find(
    (b) => b.is_active && b.code === one("board"),
  )?.code;
  const grade = one("grade")?.match(/^\d{1,2}$/)?.[0];
  return (
    <>
      <PageHeader
        back={{ href: "/app/curriculum", label: "Curriculum" }}
        title="New syllabus"
      />
      <Card>
        {/* Keyed by the prefill: the page is reused when only ?board=&grade= change, which would keep the last form's values. */}
        <SyllabusForm
          key={`${board ?? ""}-${grade ?? ""}`}
          boards={boards}
          existing={existing}
          initial={{ board, grade }}
        />
      </Card>
    </>
  );
}
