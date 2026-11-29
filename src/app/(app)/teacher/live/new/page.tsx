import type { Metadata } from "next";
import { PageHero, Trail } from "@/components/kit";
import { teacherApi } from "@/lib/teacher-api";
import { LiveForm } from "./live-form";

export const metadata: Metadata = { title: "Schedule a live class" };

export default async function NewLivePage() {
  const scopes = await teacherApi.liveScopes();
  return (
    <div className="space-y-6">
      <Trail items={[{ href: "/app/live-classes", label: "Live classes" }, { label: "Schedule" }]} />
      <PageHero icon="🎥" eyebrow="Live classes" title="Schedule a live class" subtitle="Pick the audience, the time and how students join." />
      <LiveForm {...scopes} />
    </div>
  );
}
