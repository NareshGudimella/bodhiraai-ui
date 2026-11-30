import type { Metadata } from "next";
import { Panel, Trail } from "@/components/kit";
import { FormHeader } from "../../institutions/list-parts";
import { BoardForm } from "../board-form";

export const metadata: Metadata = { title: "Add board" };

/** 2026-11-30: no data to load, so no role check here: proxy.ts and the API enforce CONTENT for /super/boards. */
export default function NewBoardPage() {
  return (
    <div className="max-w-2xl space-y-6">
      <Trail
        items={[
          { href: "/app/curriculum", label: "Curriculum" },
          { label: "Add board" },
        ]}
      />
      <FormHeader
        eyebrow="Curriculum"
        title="Add board"
        subtitle="A national, state or international board. Its syllabuses are added from the Curriculum page."
      />
      <Panel>
        <BoardForm />
      </Panel>
    </div>
  );
}
