"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { BarChart } from "@/components/charts/BarChart";
import { ProgressRing } from "@/components/charts/ProgressRing";
import {
  EmptyState,
  PageHero,
  Panel,
  Segmented,
  StatusPill,
  Trail,
} from "@/components/kit";
import { usePageData } from "@/components/browser-page";
import type { QuizAnalytics } from "@/lib/teacher-api";
import { plural } from "../../parts";

const BANDS = ["0–20%", "21–40%", "41–60%", "61–80%", "81–100%"];
const TABS = [
  ["", "All"],
  ["pass", "Passed"],
  ["fail", "Failed"],
] as const;

/** 2026-11-30: loaded in the browser (not in legacy). */
export function QuizAnalyticsClient() {
  const router = useRouter();
  // useParams keeps non-ASCII slugs percent-encoded: decode before re-encoding (Hindi lesson slugs 404ed).
  const { id = "" } = useParams<{ id: string }>();
  const resultParam = useSearchParams().get("result");
  const result =
    resultParam === "pass" || resultParam === "fail" ? resultParam : "";
  const { data, gate } = usePageData<QuizAnalytics>(
    `/teacher/tests/${encodeURIComponent(decodeURIComponent(id))}/analytics`,
    {},
    "test",
  );
  const slug = data?.quiz.slug;
  // Old numeric links go to the slug URL (the server version answered 308).
  useEffect(() => {
    if (slug && /^\d+$/.test(id))
      router.replace(
        `/app/tests/${encodeURIComponent(slug)}${result ? `?result=${result}` : ""}`,
      );
  }, [slug, id, result, router]);
  if (gate) return gate;
  if (!data) return null;
  const { quiz, stats, attempts } = data;
  const passed = (a: (typeof attempts)[number]) => a.score >= quiz.pass_marks;
  const count = (k: string) =>
    attempts.filter((a) => !k || (k === "pass") === passed(a)).length;
  const shown = attempts.filter(
    (a) => !result || (result === "pass") === passed(a),
  );
  const bands = BANDS.map((label, i) => ({
    label,
    value: attempts.filter(
      (a) => Math.min(4, Math.max(0, Math.ceil(a.percent / 20) - 1)) === i,
    ).length,
  }));
  const here = `/app/tests/${quiz.slug ?? quiz.id}`;

  return (
    <div className="space-y-6">
      <Trail
        items={[
          { href: "/app/tests", label: "Tests" },
          ...(quiz.subject ? [{ label: quiz.subject.name }] : []),
          { label: quiz.title },
        ]}
      />
      <PageHero
        icon="❓"
        eyebrow="Test analytics"
        title={quiz.title}
        chips={[
          ...(quiz.subject
            ? [{ label: quiz.subject.name, tone: "brand" as const }]
            : []),
          ...(quiz.chapter ? [{ label: quiz.chapter.title }] : []),
        ]}
        details={[
          ["Pass mark", `${quiz.pass_marks}/${quiz.total_marks}`],
          ["Total marks", quiz.total_marks],
        ]}
        stats={[
          {
            label: "Attempts",
            value: stats.attempts,
            hint: `${count("pass")} passed · ${count("fail")} failed`,
          },
          {
            label: "Average",
            value: `${stats.avg_percent}%`,
            hint: "of total marks",
          },
          {
            label: "Highest",
            value: stats.highest,
            hint: `out of ${quiz.total_marks}`,
          },
          {
            label: "Lowest",
            value: stats.lowest,
            hint: `out of ${quiz.total_marks}`,
          },
        ]}
        aside={
          <ProgressRing
            value={stats.attempts ? stats.pass_rate : null}
            label="Pass rate"
            size={76}
          />
        }
      />

      <div className="grid items-start gap-6 [&>*]:min-w-0 lg:grid-cols-[2fr_3fr]">
        <Panel
          title="Score distribution"
          subtitle={
            attempts.length ? plural(attempts.length, "attempt") : undefined
          }
        >
          {attempts.length ? (
            <BarChart label="Attempts by score band" bars={bands} />
          ) : (
            <EmptyState
              icon="📊"
              title="No data yet"
              hint="The chart fills in as students submit."
            />
          )}
        </Panel>
        <Panel
          title="Attempts"
          action={
            attempts.length > 0 && (
              <Segmented
                label="Result"
                items={TABS.map(([k, label]) => ({
                  key: k || "all",
                  href: k ? `${here}?result=${k}` : here,
                  on: result === k,
                  label,
                  count: count(k),
                }))}
              />
            )
          }
          flush
        >
          {shown.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-page/50 text-[11px] uppercase tracking-wide text-ink-3">
                  <tr>
                    <th className="px-5 py-2 font-medium">Student</th>
                    <th className="px-3 py-2 font-medium">Score</th>
                    <th className="px-3 py-2 font-medium">Result</th>
                    <th className="px-5 py-2 text-right font-medium">When</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {shown.map((a) => (
                    <tr key={a.id}>
                      <td className="px-5 py-2.5 font-medium text-ink">
                        {a.student}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-ink-2">
                        {a.score}/{a.total}{" "}
                        <span className="text-ink-3">({a.percent}%)</span>
                      </td>
                      <td className="px-3 py-2.5">
                        {passed(a) ? (
                          <StatusPill tone="success">Pass</StatusPill>
                        ) : (
                          <StatusPill tone="danger">Fail</StatusPill>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-2.5 text-right text-xs text-ink-3">
                        {a.submitted_at}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon="📝"
              title={
                attempts.length
                  ? "No attempts in this view"
                  : "No submitted attempts yet"
              }
              hint={attempts.length ? "Try another tab." : undefined}
            />
          )}
        </Panel>
      </div>
    </div>
  );
}
