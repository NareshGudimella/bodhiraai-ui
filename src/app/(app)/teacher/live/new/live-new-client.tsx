"use client";

import { usePageData } from "@/components/browser-page";
import { PageHero, Trail } from "@/components/kit";
import { LiveForm } from "./live-form";

type Scopes = Parameters<typeof LiveForm>[0];

/** 2026-11-30: loaded in the browser (not in legacy). The form still posts as a Server Action (it redirects to the new class). */
export function LiveNewClient() {
  const { data: scopes, gate } = usePageData<Scopes>(
    "/teacher/live-classes/scopes",
    {},
    "the form",
  );
  if (gate) return gate;
  if (!scopes) return null;
  return (
    <div className="space-y-6">
      <Trail
        items={[
          { href: "/app/live-classes", label: "Live classes" },
          { label: "Schedule" },
        ]}
      />
      <PageHero
        icon="🎥"
        eyebrow="Live classes"
        title="Schedule a live class"
        subtitle="Pick the audience, the time and how students join."
      />
      <LiveForm {...scopes} />
    </div>
  );
}
