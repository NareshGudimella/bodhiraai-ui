import { PageHero, Trail } from "@/components/kit";
import { canonical } from "@/lib/canonical";
import { teacherApi } from "@/lib/teacher-api";
import { plural } from "../../../parts";
import { AttendanceForm } from "./attendance-form";

export default async function AttendancePage({ params, searchParams }: PageProps<"/teacher/classes/[id]/attendance">) {
  const { id } = await params;
  const date = (await searchParams).date;
  const sheet = await teacherApi.attendance(id, typeof date === "string" ? date : undefined);
  canonical(id, sheet.class.slug, "/app/classes", `/attendance${typeof date === "string" ? `?date=${encodeURIComponent(date)}` : ""}`);
  const label = `Grade ${sheet.class.grade} - ${sheet.class.section}`;
  const marked = sheet.records.filter((r) => r.status).length;
  const day = new Date(`${sheet.date}T00:00:00Z`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <div className="space-y-6">
      <Trail items={[{ href: "/app/classes", label: "Classes" }, { href: `/app/classes/${sheet.class.slug ?? id}`, label }, { label: "Attendance" }]} />
      <PageHero
        icon="🗓️"
        eyebrow={label}
        title="Attendance"
        subtitle={day}
        chips={[
          { label: plural(sheet.records.length, "student"), tone: "outline" },
          marked ? { label: marked === sheet.records.length ? "Saved for this day" : `${marked} saved`, tone: "success" } : { label: "Not taken yet", tone: "warning" },
        ]}
      />
      <AttendanceForm key={sheet.date} classId={sheet.class.id} sheet={sheet} />
    </div>
  );
}
