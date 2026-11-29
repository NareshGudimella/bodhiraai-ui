import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHero, Trail } from "@/components/kit";
import { BOARD_TYPES, boardPath } from "@/lib/boards";
import { requireRole } from "@/lib/dal";
import { CONTENT } from "@/lib/roles";
import { superApi } from "@/lib/super-api";
import { ReadOnlyPanel } from "../../institutions/read-only-panel";
import { BoardForm } from "../board-form";

export const metadata: Metadata = { title: "Edit board" };

export default async function EditBoardPage({ params }: PageProps<"/super/boards/[id]">) {
  await requireRole(...CONTENT);
  const { id } = await params;
  const [boards, syllabi] = await Promise.all([superApi.boards(), superApi.syllabi().catch(() => [])]);
  const board = boards.find((b) => String(b.id) === id);
  if (!board) notFound();
  const mine = syllabi.filter((s) => s.board.toLowerCase() === board.code.toLowerCase());
  const classes = new Set(mine.map((s) => s.grade)).size;
  const type = BOARD_TYPES.find(([t]) => t === board.type)?.[1] ?? board.type;
  return (
    <div className="space-y-6">
      <Trail items={[{ href: "/app/curriculum", label: "Curriculum" }, { href: boardPath(board.code), label: board.code }, { label: "Settings" }]} />
      <PageHero
        eyebrow="Board"
        title={board.name}
        icon={<span className="text-base font-bold tracking-tight sm:text-lg">{board.code.replace(/^STATE_/, "").slice(0, 4)}</span>}
        chips={[
          { label: board.code, tone: "brand" },
          { label: type, tone: "outline" },
          ...(board.state ? [{ label: board.state, tone: "outline" as const }] : []),
          { label: board.is_active ? "Active" : "Inactive", tone: board.is_active ? "success" : "warning" },
        ]}
        stats={[
          { label: "Syllabuses", value: mine.length, hint: mine.length ? `${mine.filter((s) => s.is_active).length} active` : "none yet" },
          { label: "Classes", value: classes, hint: classes ? "with a syllabus" : "add a syllabus first" },
          { label: "Subjects", value: mine.reduce((n, s) => n + s.subjects_count, 0), hint: "across its syllabuses" },
          { label: "Institutions", value: mine.reduce((n, s) => n + s.schools_count, 0), hint: "syllabus selections" },
        ]}
      />
      <ReadOnlyPanel
        className="max-w-3xl"
        title="Board settings"
        subtitle="Code, type, name, state, order and status."
        rows={[
          ["Code", <code key="c" className="text-[13px]">{board.code}</code>],
          ["Type", type],
          ["Name", board.name],
          ["State", board.state || <span key="s" className="text-ink-3">Not set</span>],
          ["Sort order", String(board.sort_order)],
          ["Status", board.is_active ? "Active (can get syllabuses)" : "Inactive (no new syllabuses)"],
        ]}
      >
        <BoardForm
          id={board.id}
          initial={{ code: board.code, name: board.name, type: board.type, state: board.state ?? "", sort_order: String(board.sort_order), is_active: board.is_active ? "1" : "0" }}
        />
      </ReadOnlyPanel>
    </div>
  );
}
