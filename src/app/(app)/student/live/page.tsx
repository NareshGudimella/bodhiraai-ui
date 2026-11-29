import type { Metadata } from "next";
import { EmptyState, PageHero, Panel } from "@/components/kit";
import { studentApi } from "@/lib/student-api";
import { plural } from "../parts";
import { LiveCard } from "./live-card";

export const metadata: Metadata = { title: "Live classes" };

export default async function LivePage() {
  const [{ live_now, upcoming, past }, subjects] = await Promise.all([studentApi.liveClasses(), studentApi.subjects()]);
  // The list only carries subject_id; resolve the name from the student's subjects.
  const subjectName = new Map(subjects.map((s) => [s.id, s.name]));
  const sections = [
    { title: "Live now", items: live_now, empty: null },
    { title: "Upcoming", items: upcoming, empty: "No upcoming classes scheduled yet." },
    { title: "Past", items: past, empty: null },
  ];

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Classes"
        title="Live classes"
        subtitle="Join your teachers' live sessions."
        chips={live_now.length ? [{ label: `${plural(live_now.length, "class", "classes")} live now`, tone: "success" }] : undefined}
        stats={[
          { label: "Live now", value: live_now.length },
          { label: "Upcoming", value: upcoming.length },
          { label: "Past", value: past.length },
        ]}
      />
      {sections.map(({ title, items, empty }) =>
        items.length || empty ? (
          <Panel key={title} title={title} subtitle={items.length ? plural(items.length, "class", "classes") : undefined} flush={!items.length}>
            {items.length ? (
              <ul className="grid gap-4 [&>*]:min-w-0 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((c) => (
                  <li key={c.id}>
                    <LiveCard c={c} subject={c.subject_id ? subjectName.get(c.subject_id) : undefined} />
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon="🎥" title="Nothing scheduled" hint={empty} />
            )}
          </Panel>
        ) : null,
      )}
    </div>
  );
}
