import { EmptyState } from "@/components/kit";
import type { Subject } from "@/lib/student-api";
import { SubjectCard } from "../parts";

export function SubjectGrid({ subjects }: { subjects: Subject[] }) {
  if (!subjects.length) {
    return (
      <div className="rounded-2xl bg-card shadow-card ring-1 ring-line">
        <EmptyState icon="📚" title="No subjects yet" hint="No subjects are available for your class yet." />
      </div>
    );
  }
  return (
    <ul className="grid gap-4 [&>*]:min-w-0 sm:grid-cols-2 xl:grid-cols-3">
      {subjects.map((s) => (
        <li key={s.id}>
          <SubjectCard s={s} />
        </li>
      ))}
    </ul>
  );
}
