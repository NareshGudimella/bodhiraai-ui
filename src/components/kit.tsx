import Link from "next/link";
import { UiIcon, iconFor } from "./ui-icon";
import type { CSSProperties, ReactNode } from "react";

/**
 * Dashboard design kit (not in legacy, 2026-11-29): the high-end page patterns used by
 * /super/curriculum, /subjects and /subjects/[id]. Server-safe; the modal lives in kit-dialog.tsx.
 *
 * Page anatomy: <Trail/> → <PageHero/> (title, chips, details, actions, stats) → toolbar (<Segmented/>,
 * search) → <Panel/>s with lists or tables → <EmptyState/> when nothing to show.
 */

export type Crumb = { href?: string; label: ReactNode };

/** Path row above the hero: "Subjects › CBSE › Class 9 › Computer Science" (last item is the page). */
export function Trail({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Path" className="flex flex-wrap items-center gap-1.5 text-sm text-ink-3">
      {items.map((c, i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          {i > 0 && <span aria-hidden>›</span>}
          {c.href && i < items.length - 1 ? (
            <Link href={c.href} className="hover:text-ink hover:underline">{c.label}</Link>
          ) : (
            <span aria-current={i === items.length - 1 ? "page" : undefined} className={i === items.length - 1 ? "font-medium text-ink" : ""}>{c.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export type HeroStat = { label: string; value: ReactNode; hint?: ReactNode };
export type Chip = { label: ReactNode; tone?: "brand" | "neutral" | "outline" | "success" | "warning" | "danger" };

const CHIP: Record<NonNullable<Chip["tone"]>, string> = {
  brand: "bg-brand font-semibold text-on-brand",
  neutral: "bg-primary-light text-ink-2 ring-1 ring-inset ring-line",
  outline: "bg-card text-ink-2 ring-1 ring-inset ring-line",
  success: "bg-success/10 text-success ring-1 ring-inset ring-success/25",
  warning: "bg-warning-light text-warning ring-1 ring-inset ring-warning/25",
  danger: "bg-danger-light text-danger ring-1 ring-inset ring-danger/25",
};

export function Chips({ items }: { items: Chip[] }) {
  return (
    <div className="flex flex-wrap gap-1.5 text-xs">
      {items.map((c, i) => (
        <span key={i} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-medium ${CHIP[c.tone ?? "neutral"]}`}>
          {c.tone === "success" && <span aria-hidden className="size-1.5 rounded-full bg-success" />}
          {c.label}
        </span>
      ))}
    </div>
  );
}

/**
 * The page header panel: optional icon tile, eyebrow, title, subtitle, chips, inline details,
 * actions on the right, and a stats strip along the bottom. `accent` tints it (any CSS colour).
 */
export function PageHero({
  eyebrow,
  title,
  subtitle,
  icon,
  accent,
  chips,
  details,
  actions,
  stats,
  aside,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  accent?: string;
  chips?: Chip[];
  details?: [string, ReactNode][];
  actions?: ReactNode;
  stats?: HeroStat[];
  /** Right end of the stats strip (a ProgressRing, a sparkline…). */
  aside?: ReactNode;
}) {
  const tint = accent ?? "var(--primary)";
  const n = stats?.length ?? 0;
  const lineIcon = iconFor(icon);
  return (
    <header className="space-y-5">
      {/* Title block, directly on the canvas (2026-11-29: was one boxed card with a stats strip). */}
      <div className="flex flex-wrap items-start gap-4">
        {icon && (
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-card shadow-xs ring-1 ring-inset ring-line" style={{ color: tint }}>
            {lineIcon ? <UiIcon icon={icon} className="size-5" /> : <span className="text-2xl leading-none">{icon}</span>}
          </span>
        )}
        <div className="min-w-0 flex-1 basis-64">
          {eyebrow && <p className="text-xs font-medium text-ink-3">{eyebrow}</p>}
          <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
          {subtitle && <p className="mt-1 max-w-3xl text-sm leading-relaxed text-ink-2">{subtitle}</p>}
          {chips && chips.length > 0 && <div className="mt-2.5"><Chips items={chips} /></div>}
          {details && details.length > 0 && (
            <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-sm">
              {details.map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-[11px] text-ink-3">{label}</dt>
                  <dd className="min-w-0 break-words text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        {actions && <div className="flex max-w-full shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {n > 0 && (
        <dl
          className="grid grid-cols-2 gap-3 [&>*]:min-w-0 sm:gap-4 lg:grid-cols-[repeat(var(--n),minmax(0,1fr))_auto]"
          style={{ "--n": n } as CSSProperties}
        >
          {stats!.map((s) => (
            <div key={s.label} className="kstat rounded-xl bg-card px-4 py-3.5 shadow-card ring-1 ring-line">
              <dt className="text-xs font-medium text-ink-3">{s.label}</dt>
              <dd className="mt-1 truncate text-2xl font-semibold tabular-nums tracking-tight text-ink">{s.value}</dd>
              {s.hint && <dd className="mt-0.5 truncate text-[11px] text-ink-3">{s.hint}</dd>}
            </div>
          ))}
          {aside ? (
            <div className={`flex items-center justify-center rounded-xl bg-card px-5 py-3 shadow-card ring-1 ring-line ${n % 2 ? "" : "col-span-2 lg:col-span-1"}`}>{aside}</div>
          ) : (
            <span aria-hidden className="hidden lg:block" />
          )}
        </dl>
      )}
    </header>
  );
}

/** A titled surface: header (title, subtitle, action) + body. `flush` drops the body padding (lists, tables). */
export function Panel({ title, subtitle, action, children, flush = false, className = "", id }: {
  title?: ReactNode; subtitle?: ReactNode; action?: ReactNode; children: ReactNode; flush?: boolean; className?: string; id?: string;
}) {
  const titleId = id ? `${id}-title` : undefined;
  return (
    <section id={id} aria-labelledby={titleId} className={`overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line ${className}`}>
      {(title || action) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div className="min-w-0">
            {title && <h2 id={titleId} className="text-[15px] font-semibold text-ink">{title}</h2>}
            {subtitle && <p className="text-xs text-ink-3">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={flush ? "" : "p-5"}>{children}</div>
    </section>
  );
}

/** Segmented control made of links, so the choice lives in the URL. */
export function Segmented({ label, items }: { label: string; items: { key: string; href: string; on: boolean; label: ReactNode; count?: number }[] }) {
  return (
    <nav aria-label={label} className="flex max-w-full shrink-0 overflow-x-auto rounded-lg bg-page p-0.5 ring-1 ring-inset ring-line">
      {items.map((i) => (
        <Link key={i.key} href={i.href} aria-current={i.on ? "page" : undefined} scroll={false}
          className={`shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-[13px] font-medium transition ${i.on ? "bg-card text-ink shadow-xs ring-1 ring-line" : "text-ink-2 hover:text-ink"}`}>
          {i.label}
          {i.count !== undefined && <span className="ml-1 tabular-nums opacity-60">{i.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

/** Label/value rows (a details card body). */
export function DetailList({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="divide-y divide-line text-sm">
      {items.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3 py-2.5 first:pt-0 last:pb-0">
          <dt className="text-ink-3">{label}</dt>
          <dd className="min-w-0 break-words text-ink">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Centered empty state with an optional call to action. */
export function EmptyState({ title, hint, action, icon = "✨" }: { title: ReactNode; hint?: ReactNode; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span aria-hidden className="grid size-11 place-items-center rounded-full bg-page text-ink-3 ring-1 ring-inset ring-line">{iconFor(icon) ? <UiIcon icon={icon} className="size-5" /> : <span className="text-xl">{icon}</span>}</span>
      <p className="mt-3 text-sm font-semibold text-ink">{title}</p>
      {hint && <p className="mt-1 max-w-md text-xs text-ink-3">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Status pill with a dot: success (active, published…), warning (draft, pending…), neutral, danger. */
export function StatusPill({ tone, children }: { tone: "success" | "warning" | "neutral" | "danger"; children: ReactNode }) {
  const c = {
    success: ["bg-success/10 text-success ring-success/25", "bg-success"],
    warning: ["bg-warning-light text-warning ring-warning/25", "bg-warning"],
    neutral: ["bg-line/60 text-ink-2 ring-line", "bg-ink-3"],
    danger: ["bg-danger-light text-danger ring-danger/25", "bg-danger"],
  }[tone];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${c[0]}`}>
      <span aria-hidden className={`size-1.5 rounded-full ${c[1]}`} />
      {children}
    </span>
  );
}

/** Soft tile background + text colour from any CSS colour (subject colours, board tones). */
export const tintTile = (color?: string | null): CSSProperties => ({
  background: `color-mix(in srgb, ${color || "var(--primary)"} 16%, var(--card))`,
  color: color || "var(--primary-dark)",
});

/** List row that is one big link (the title link stretches over the row); put buttons in `relative z-10`. */
export const rowLinkClass = "font-medium text-ink after:absolute after:inset-0 group-hover:underline";
export const rowClass = "group relative flex items-start gap-4 px-5 py-4 transition hover:bg-primary-light/40";
/** `rowClass` with the content centred vertically (single-line rows). */
export const rowClassCenter = "group relative flex items-center gap-4 px-5 py-4 transition hover:bg-primary-light/40";

/** "1 chapter", "3 chapters", "1 quiz", "2 quizzes" (pass `many` for irregular plurals). */
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;

/** Primary / secondary action classes sized for heroes and toolbars. */
export const heroPrimary = "kbtn rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-on-brand shadow-xs transition hover:bg-brand-mid";
export const heroSecondary = "kbtn2 rounded-lg bg-card px-3 py-2 text-sm font-medium text-ink ring-1 ring-line transition hover:bg-primary-light";
