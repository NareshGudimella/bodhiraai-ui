"use client";

import { useSearchParams } from "next/navigation";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { EmptyState, PageHero, Segmented } from "@/components/kit";
import type { studentApi } from "@/lib/student-api";
import { usePageData } from "@/components/browser-page";

/** 2026-11-30: loaded in the browser (not in legacy). */

/** Legacy's All / Earned / Locked filter, here in the URL (?tab=). */
const TABS = [
  { key: "all", label: "All" },
  { key: "earned", label: "Earned" },
  { key: "locked", label: "Locked" },
] as const;

export function BadgesClient() {
  const sp = useSearchParams();
  const { data: b, gate } = usePageData<
    Awaited<ReturnType<typeof studentApi.badges>>
  >("/student/badges", {}, "your badges");
  if (gate || !b) return gate;
  const tab = TABS.find((t) => t.key === sp.get("tab"))?.key ?? "all";
  const shown = b.badges.filter(
    (x) => tab === "all" || (tab === "earned") === x.earned,
  );
  const n = (k: (typeof TABS)[number]["key"]) =>
    k === "all"
      ? b.badges.length
      : b.badges.filter((x) => (k === "earned") === x.earned).length;

  return (
    <div className="space-y-6">
      <PageHero
        icon="🏅"
        eyebrow="Achievements"
        title="My badges"
        subtitle={
          b.earned_count
            ? `${b.earned_count} of ${b.total} earned. Keep collecting!`
            : "Pass tests and keep your streak to earn your first badge."
        }
        stats={[
          { label: "Earned", value: `${b.earned_count}/${b.total}` },
          {
            label: "XP from badges",
            value: b.total_xp.toLocaleString("en-IN"),
          },
          { label: "Still to unlock", value: b.total - b.earned_count },
        ]}
        aside={
          <ProgressRing
            value={b.completion_percent}
            label="Collection"
            size={76}
            color="var(--success)"
          />
        }
      />

      <Segmented
        label="Filter badges"
        items={TABS.map((t) => ({
          key: t.key,
          href: t.key === "all" ? "/app/badges" : `/app/badges?tab=${t.key}`,
          on: tab === t.key,
          label: t.label,
          count: n(t.key),
        }))}
      />

      {shown.length ? (
        <ul className="grid gap-4 [&>*]:min-w-0 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((badge) => (
            <li
              key={badge.key}
              className={`relative flex h-full items-center gap-4 overflow-hidden rounded-2xl bg-card p-4 shadow-card ring-1 ring-line ${badge.earned ? "" : "opacity-60 grayscale"}`}
            >
              <span
                aria-hidden
                className="flex size-14 shrink-0 items-center justify-center rounded-full text-2xl shadow-md ring-2 ring-card"
                style={{
                  background: `linear-gradient(135deg, ${badge.colors.join(", ")})`,
                  boxShadow: badge.earned
                    ? `0 0 18px ${badge.glow}`
                    : undefined,
                }}
              >
                {badge.earned ? badge.icon : "🔒"}
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-ink">{badge.title}</p>
                <p className="text-xs text-ink-2">{badge.desc}</p>
                <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-3">
                  <span className="rounded-full bg-primary-light px-2 py-0.5 font-medium text-ink-2 ring-1 ring-inset ring-line">
                    {badge.tier_label}
                  </span>
                  <span className="font-semibold text-success">
                    +{badge.xp} XP
                  </span>
                  {badge.earned_at && (
                    <span>
                      ·{" "}
                      {new Date(badge.earned_at).toLocaleDateString("en-IN", {
                        dateStyle: "medium",
                      })}
                    </span>
                  )}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl bg-card shadow-card ring-1 ring-line">
          <EmptyState
            icon="🏆"
            title="No badges in this tab yet"
            hint={
              tab === "earned"
                ? "Pass a test to earn your first badge."
                : "Try another tab."
            }
          />
        </div>
      )}
    </div>
  );
}
