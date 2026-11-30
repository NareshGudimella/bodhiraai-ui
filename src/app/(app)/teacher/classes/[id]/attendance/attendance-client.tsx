"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { PageHero, Trail } from "@/components/kit";
import { usePageData } from "@/components/browser-page";
import type { AttendanceSheet } from "@/lib/teacher-api";
import { plural } from "../../../parts";
import { AttendanceForm } from "./attendance-form";

/** 2026-11-30: loaded in the browser (not in legacy); saving marks goes straight to the API (attendance-form.tsx). */
export function AttendanceClient() {
  const router = useRouter();
  // useParams keeps non-ASCII slugs percent-encoded: decode before re-encoding (Hindi lesson slugs 404ed).
  const { id = "" } = useParams<{ id: string }>();
  const date = useSearchParams().get("date");
  const {
    data: sheet,
    gate,
    reload,
  } = usePageData<AttendanceSheet>(
    `/teacher/classes/${encodeURIComponent(decodeURIComponent(id))}/attendance`,
    { date: date ?? undefined },
    "attendance",
  );
  const slug = sheet?.class.slug;
  // Old numeric links go to the slug URL (the server version answered 308).
  useEffect(() => {
    if (slug && /^\d+$/.test(id))
      router.replace(
        `/app/classes/${encodeURIComponent(slug)}/attendance${date ? `?date=${encodeURIComponent(date)}` : ""}`,
      );
  }, [slug, id, date, router]);
  if (gate) return gate;
  if (!sheet) return null;
  const label = `Grade ${sheet.class.grade} - ${sheet.class.section}`;
  const marked = sheet.records.filter((r) => r.status).length;
  const day = new Date(`${sheet.date}T00:00:00Z`).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return (
    <div className="space-y-6">
      <Trail
        items={[
          { href: "/app/classes", label: "Classes" },
          { href: `/app/classes/${sheet.class.slug ?? id}`, label },
          { label: "Attendance" },
        ]}
      />
      <PageHero
        icon="🗓️"
        eyebrow={label}
        title="Attendance"
        subtitle={day}
        chips={[
          { label: plural(sheet.records.length, "student"), tone: "outline" },
          marked
            ? {
                label:
                  marked === sheet.records.length
                    ? "Saved for this day"
                    : `${marked} saved`,
                tone: "success",
              }
            : { label: "Not taken yet", tone: "warning" },
        ]}
      />
      <AttendanceForm
        key={sheet.date}
        sheet={sheet}
        onSaved={() => void reload()}
      />
    </div>
  );
}
