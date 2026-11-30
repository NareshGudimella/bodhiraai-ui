"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { PageHero, Trail, heroPrimary, heroSecondary } from "@/components/kit";
import type { LiveClass } from "@/lib/student-api";
import { usePageData } from "@/components/browser-page";
import { STATUS, when } from "../live-card";

/** 2026-11-30: loaded in the browser (not in legacy). */
export function LiveClassClient() {
  // useParams keeps non-ASCII slugs percent-encoded: decode before re-encoding (Hindi lesson slugs 404ed).
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: c, gate } = usePageData<LiveClass>(
    `/student/live-classes/${encodeURIComponent(decodeURIComponent(id))}`,
    {},
    "this class",
  );
  const slug = c?.slug;
  // Old numeric links go to the slug URL (lib/canonical.ts did this on the server).
  useEffect(() => {
    if (slug && /^\d+$/.test(id))
      router.replace(`/app/live-classes/${encodeURIComponent(slug)}`);
  }, [slug, id, router]);
  if (gate || !c) return gate;
  const s = STATUS[c.live_status];
  // Only a live class can be joined; a scheduled one opens at its start time (legacy live/show.blade.php).
  const joinable = c.live_status === "live" && c.meeting_url;

  return (
    <div className="space-y-6">
      <Trail
        items={[
          { href: "/app/live-classes", label: "Live classes" },
          { label: c.title },
        ]}
      />
      <PageHero
        icon="🎥"
        accent={c.live_status === "live" ? "var(--success)" : undefined}
        eyebrow={c.subject ? `📚 ${c.subject}` : "Live class"}
        title={c.title}
        subtitle={
          c.description ? (
            <span className="whitespace-pre-line">{c.description}</span>
          ) : undefined
        }
        chips={[
          {
            label: s.label,
            tone:
              c.live_status === "live"
                ? "success"
                : c.live_status === "scheduled"
                  ? "warning"
                  : c.live_status === "cancelled"
                    ? "danger"
                    : "neutral",
          },
        ]}
        details={[
          ["When", when(c.scheduled_at)],
          ["Duration", `${c.duration_min} min`],
          ...(c.host_name
            ? ([["Teacher", c.host_name]] as [string, string][])
            : []),
        ]}
        actions={
          joinable ? (
            <a
              href={`/app/live-classes/${c.slug ?? c.id}/join`}
              target="_blank"
              rel="noopener"
              className={heroPrimary}
            >
              ▶ Join now
            </a>
          ) : c.live_status === "scheduled" ? (
            <button
              type="button"
              disabled
              className={`${heroSecondary} cursor-not-allowed opacity-70`}
            >
              Opens at{" "}
              {new Date(c.scheduled_at).toLocaleTimeString("en-IN", {
                hour: "numeric",
                minute: "2-digit",
                timeZone: "UTC",
              })}
            </button>
          ) : undefined
        }
      />
      {!joinable && c.live_status !== "scheduled" && (
        <p className="rounded-2xl bg-card px-5 py-4 text-sm text-ink-2 shadow-card ring-1 ring-line">
          {c.live_status === "live"
            ? "The meeting link isn't available yet."
            : c.live_status === "cancelled"
              ? "This class was cancelled."
              : "This class has ended."}
        </p>
      )}
    </div>
  );
}
