"use client";

import Link from "next/link";
import { useState } from "react";
import { heroPrimary, rowClass, rowLinkClass } from "@/components/kit";
import type { Dashboard } from "@/lib/student-api";
import { DOC, Icon, Meter, PLAY, RowArrow } from "./parts";

const SHOWN = 5;
const href = (c: Dashboard["continue_learning"][number]) => `/app/lessons/${c.lesson_slug ?? c.lesson_id}`;

/**
 * Continue learning: the latest lesson as a "pick up" card, then rows up to five in all, then
 * "View more" for the rest (legacy home.blade.php `$clShown`/`$clMore`).
 */
export function ContinueLearning({ items }: { items: Dashboard["continue_learning"] }) {
  const [all, setAll] = useState(false);
  const [first, ...rest] = items;
  const shown = all ? rest : rest.slice(0, SHOWN - 1);
  const more = items.length - SHOWN;
  return (
    <>
      <div className="relative overflow-hidden border-b border-line p-5">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,color-mix(in_srgb,var(--primary)_14%,transparent),transparent_60%)]" />
        <div className="relative flex flex-wrap items-center gap-4">
          <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand text-on-brand shadow-sm">
            <Icon d={first.type === "pdf" ? DOC : PLAY} className="size-6" />
          </span>
          <div className="min-w-0 flex-1 basis-56">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-3">Pick up where you left off</p>
            <p className="mt-0.5 truncate text-lg font-semibold tracking-tight text-ink">{first.title}</p>
            <p className="truncate text-xs text-ink-2">{[first.subject, first.chapter].filter(Boolean).join(" · ")}</p>
            <div className="mt-2.5 flex items-center gap-3">
              <Meter value={first.progress_percent} label={`${first.title} progress`} className="h-2" />
              <span className="shrink-0 text-xs font-semibold tabular-nums text-ink">{first.progress_percent}%</span>
            </div>
          </div>
          <Link href={href(first)} className={`${heroPrimary} inline-flex items-center gap-1.5`}>
            Resume <Icon d="M7.5 5l5 5-5 5" />
          </Link>
        </div>
      </div>
      {shown.length > 0 && (
        <ul className="divide-y divide-line">
          {shown.map((c) => (
            <li key={c.lesson_id} className={rowClass.replace("items-start", "items-center")}>
              <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-light text-primary-dark ring-1 ring-line">
                <Icon d={c.type === "pdf" ? DOC : PLAY} />
              </span>
              <div className="min-w-0 flex-1">
                <Link href={href(c)} className={`${rowLinkClass} block truncate text-sm`}>{c.title}</Link>
                <p className="truncate text-xs text-ink-3">{[c.subject, c.chapter, all && c.last_viewed_at].filter(Boolean).join(" · ")}</p>
                <div className="mt-1.5 max-w-xs">
                  <Meter value={c.progress_percent} label={`${c.title} progress`} className="h-1" />
                </div>
              </div>
              <span className="shrink-0 text-xs font-semibold tabular-nums text-ink-2">{c.progress_percent}%</span>
              <RowArrow />
            </li>
          ))}
        </ul>
      )}
      {more > 0 && (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          aria-expanded={all}
          className="w-full border-t border-line py-2.5 text-sm font-medium text-ink-2 transition hover:bg-primary-light/40 hover:text-ink"
        >
          {all ? "Show less" : `View ${more} more`}
        </button>
      )}
    </>
  );
}
