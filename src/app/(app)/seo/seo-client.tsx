"use client";

// 2026-11-30: loaded in the browser (not in legacy)

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  PageSkeleton,
  usePageData,
  useRoleGate,
} from "@/components/browser-page";
import {
  EmptyState,
  PageHero,
  Panel,
  Segmented,
  StatusPill,
  heroSecondary,
  rowClass,
  rowLinkClass,
} from "@/components/kit";
import { ProgressRing } from "@/components/charts/ProgressRing";
import type { SeoOverview } from "@/lib/cms-api";
import { SEO_ISSUES } from "@/lib/cms-shared";

import {
  Chevron,
  capital,
  plural,
  statusTone,
} from "../cms/(studio)/studio-ui";

/** not in legacy: counts and the pages and posts that need SEO work, each linking to its editor. `?issue=` and `?type=` filter on this page. */
export function SeoOverviewClient() {
  const sp = useSearchParams();
  // 2026-11-30: the CMS manager too (its sidebar links here; shell, proxy and API already let it in).
  const { ok } = useRoleGate(["super_admin", "cms_manager", "seo"]);
  const r = usePageData<SeoOverview>(
    ok ? "/cms/seo/overview" : null,
    {},
    "the SEO overview",
  );
  if (!ok) return null;
  if (r.gate) return r.gate;
  if (!r.data) return <PageSkeleton />;
  const { counts, limits, items } = r.data;
  const byIssue = Object.entries(counts.by_issue)
    .filter(([, n]) => n > 0)
    .sort(([, a], [, b]) => b - a);
  const issueParam = sp.get("issue") ?? "";
  const issue = counts.by_issue[issueParam] ? issueParam : "";
  const typeParam = sp.get("type");
  const type = typeParam === "page" || typeParam === "post" ? typeParam : "";
  const total = counts.pages + counts.posts;
  const clean = Math.max(0, total - counts.with_issues);
  const shown = items.filter(
    (i) => (!issue || i.issues.includes(issue)) && (!type || i.type === type),
  );
  const top = byIssue[0]?.[1] ?? 0;
  const href = (next: Record<string, string>) => {
    const p = new URLSearchParams({
      ...(issue && { issue }),
      ...(type && { type }),
      ...next,
    });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return p.size ? `/app/website/seo?${p}` : "/app/website/seo";
  };
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="SEO"
        title="SEO overview"
        subtitle={`Titles up to ${limits.title} characters, descriptions up to ${limits.description}`}
        actions={
          <Link href="/app/website/settings?tab=seo" className={heroSecondary}>
            ⚙️ SEO settings
          </Link>
        }
        stats={[
          { label: "Pages", value: counts.pages },
          { label: "Posts", value: counts.posts },
          {
            label: "With issues",
            value: counts.with_issues,
            hint: counts.with_issues
              ? `${plural(
                  byIssue.reduce((n, [, c]) => n + c, 0),
                  "issue",
                )} in all`
              : "nothing to fix",
          },
          { label: "Issue types", value: byIssue.length },
        ]}
        aside={
          <ProgressRing
            value={total ? Math.round((clean / total) * 100) : null}
            label="Pages and posts without issues"
            size={76}
          />
        }
      />

      <div className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-[20rem_minmax(0,1fr)]">
        <Panel
          title="Issues"
          subtitle="Pick one to list only what has it."
          className="h-fit"
        >
          {byIssue.length ? (
            <ul className="-mx-2 space-y-0.5">
              {byIssue.map(([code, n]) => {
                const on = issue === code;
                return (
                  <li key={code}>
                    <Link
                      href={href({ issue: on ? "" : code })}
                      aria-current={on ? "page" : undefined}
                      scroll={false}
                      className={`block rounded-lg px-2.5 py-2 text-sm transition ${on ? "bg-brand text-on-brand" : "text-ink-2 hover:bg-primary-light hover:text-ink"}`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="min-w-0 truncate">
                          {SEO_ISSUES[code] ?? code}
                        </span>
                        <span className="tabular-nums font-semibold">{n}</span>
                      </span>
                      <span
                        aria-hidden
                        className={`mt-1.5 block h-1 overflow-hidden rounded-full ${on ? "bg-primary-light/30" : "bg-page"}`}
                      >
                        <span
                          className={`block h-full rounded-full ${on ? "bg-primary-light" : "bg-warning"}`}
                          style={{ width: `${top ? (n / top) * 100 : 0}%` }}
                        />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              icon="✅"
              title="No SEO issues"
              hint="Every page and post has a fitting title and description."
            />
          )}
        </Panel>

        <Panel
          title={
            issue ? (SEO_ISSUES[issue] ?? issue) : "Pages and posts with issues"
          }
          subtitle={plural(shown.length, type || "item")}
          flush
          action={
            <Segmented
              label="Type"
              items={[
                ["", "All", items.length],
                [
                  "page",
                  "Pages",
                  items.filter((i) => i.type === "page").length,
                ],
                [
                  "post",
                  "Posts",
                  items.filter((i) => i.type === "post").length,
                ],
              ].map(([v, label, n]) => ({
                key: String(v || "all"),
                href: href({ type: String(v) }),
                on: type === v,
                label,
                count: Number(n),
              }))}
            />
          }
        >
          {shown.length ? (
            <ul className="divide-y divide-line">
              {shown.map((i) => (
                <li key={`${i.type}-${i.id}`} className={rowClass}>
                  <span
                    aria-hidden
                    className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-light text-base ring-1 ring-line"
                  >
                    {i.type === "page" ? "📄" : "✍️"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <Link
                      href={`/app/website/${i.type === "page" ? "pages" : "posts"}/${i.slug}`}
                      className={rowLinkClass}
                    >
                      {i.title}
                    </Link>
                    <span
                      className={`mt-0.5 block truncate text-xs ${i.meta_title ? "text-ink-3" : "font-medium text-warning"}`}
                    >
                      {i.meta_title ?? "No meta title"}
                    </span>
                    <span className="mt-2 flex flex-wrap gap-1">
                      {i.issues.map((c) => (
                        <span
                          key={c}
                          className={`rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${c === issue ? "bg-warning text-card ring-warning" : "bg-warning-light text-warning ring-warning/25"}`}
                        >
                          {SEO_ISSUES[c] ?? c}
                        </span>
                      ))}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1.5">
                    <StatusPill tone={statusTone(i.status)}>
                      {capital(i.status)}
                    </StatusPill>
                    <span className="text-[11px] text-ink-3">
                      {capital(i.type)}
                    </span>
                  </span>
                  <Chevron />
                </li>
              ))}
            </ul>
          ) : items.length ? (
            <EmptyState
              icon="🔎"
              title="Nothing matches these filters"
              hint="Try another issue or type."
            />
          ) : (
            <EmptyState
              icon="✅"
              title="No SEO issues found"
              hint="Every page and post passes the checks."
            />
          )}
        </Panel>
      </div>
    </div>
  );
}
