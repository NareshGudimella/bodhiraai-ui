"use client";

import { EmptyState, PageHero, Panel } from "@/components/kit";
import { AreaChart } from "@/components/charts/AreaChart";
import { Sparkline } from "@/components/charts/Sparkline";
import { CHART_COLORS } from "@/components/charts/scale";
import { usePageData } from "@/components/browser-page";
import type { superApi } from "@/lib/super-api";
import { plural } from "../institutions/list-parts";

const [GOLD, BLUE, GREEN] = CHART_COLORS;

/** 2026-11-30: loaded in the browser (not in legacy). */
export function SuperAiClient() {
  const { data, gate } = usePageData<
    Awaited<ReturnType<typeof superApi.aiUsage>>
  >("/super/ai-usage", {}, "AI usage");
  if (gate || !data) return gate;
  const { totals, top_users, engagement_14d } = data;
  const sessions14 = engagement_14d.reduce((n, d) => n + d.sessions, 0);
  const activeDays = engagement_14d.filter((d) => d.sessions > 0).length;
  const top = Math.max(1, ...top_users.map((u) => u.sessions));
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Platform"
        title="AI usage"
        subtitle="The AI tutor across the platform: sessions, messages and tokens, with learning activity alongside."
        chips={[
          {
            label: `${plural(sessions14, "session")} in the last 14 days`,
            tone: sessions14 ? "success" : "neutral",
          },
        ]}
        stats={[
          {
            label: "Tutor sessions",
            value: totals.sessions.toLocaleString("en-IN"),
            hint: "all time",
          },
          {
            label: "Messages",
            value: totals.messages.toLocaleString("en-IN"),
            hint: "students and tutor",
          },
          {
            label: "Tokens",
            value: totals.tokens.toLocaleString("en-IN"),
            hint: totals.messages
              ? `≈ ${Math.round(totals.tokens / totals.messages).toLocaleString("en-IN")} per message`
              : "none used yet",
          },
          {
            label: "Messages / session",
            value: totals.avg_messages_per_session,
            hint: "average",
          },
        ]}
        aside={
          sessions14 > 0 && (
            <Sparkline
              values={engagement_14d.map((d) => d.sessions)}
              label="AI sessions, last 14 days"
              color={GOLD}
              width={120}
              height={40}
            />
          )
        }
      />

      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Panel
          title="Engagement, last 14 days"
          subtitle={`AI sessions next to lessons completed and test attempts · AI used on ${plural(activeDays, "day")}`}
        >
          <AreaChart
            label="AI sessions, lessons completed and test attempts by day"
            labels={engagement_14d.map((d) => d.date)}
            series={[
              {
                key: "sessions",
                label: "AI sessions",
                color: GOLD,
                values: engagement_14d.map((d) => d.sessions),
              },
              {
                key: "lessons",
                label: "Lessons",
                color: BLUE,
                values: engagement_14d.map((d) => d.lessons),
              },
              {
                key: "attempts",
                label: "Test attempts",
                color: GREEN,
                values: engagement_14d.map((d) => d.attempts),
              },
            ]}
            height={260}
          />
        </Panel>

        <Panel
          title="Most active users"
          subtitle="By tutor sessions"
          flush
          className="h-fit"
        >
          {top_users.length ? (
            <ol className="divide-y divide-line">
              {top_users.map((u, i) => (
                <li key={i} className="flex items-center gap-3 px-5 py-3">
                  <span
                    aria-hidden
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-primary-light text-xs font-semibold tabular-nums text-ink-2 ring-1 ring-line"
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex items-baseline justify-between gap-2 text-sm">
                      <span className="truncate font-medium text-ink">
                        {u.name}
                      </span>
                      <span className="shrink-0 text-xs tabular-nums text-ink-3">
                        {plural(u.sessions, "session")}
                      </span>
                    </p>
                    <p className="text-xs capitalize text-ink-3">
                      {u.role?.replace("_", " ")}
                    </p>
                    <span
                      aria-hidden
                      className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-line/60"
                    >
                      <span
                        className="block h-full rounded-full"
                        style={{
                          width: `${(u.sessions / top) * 100}%`,
                          background: GOLD,
                        }}
                      />
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState
              icon="🤖"
              title="No tutor sessions yet"
              hint="Students who chat with the AI tutor show up here."
            />
          )}
        </Panel>
      </div>
    </div>
  );
}
