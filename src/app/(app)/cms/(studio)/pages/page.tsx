import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState, PageHero, Panel, Segmented, StatusPill, heroPrimary, rowClass, rowLinkClass } from "@/components/kit";
import { cmsApi } from "@/lib/cms-api";
import { requireRole } from "@/lib/dal";
import { WEBSITE } from "@/lib/roles";
import { Chevron, capital, plural, smallButton, statusTone } from "../studio-ui";

export const metadata: Metadata = { title: "Pages" };

/** Legacy `cms.pages.index`. The status tabs filter on this page (not in legacy). */
export default async function CmsPagesPage({ searchParams }: PageProps<"/cms/pages">) {
  await requireRole(...WEBSITE);
  const sp = await searchParams;
  const status = sp.status === "published" || sp.status === "draft" ? sp.status : "";
  const pages = await cmsApi.pages();
  const published = pages.filter((p) => p.status === "published").length;
  const sections = pages.reduce((n, p) => n + (p.sections_count ?? 0), 0);
  const noSeo = pages.filter((p) => !p.meta_title || !p.meta_description).length;
  const shown = pages.filter((p) => !status || p.status === status);
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Website content"
        title="Pages"
        subtitle="SEO settings and section blocks per page"
        actions={<Link href="/app/website/pages/new" className={heroPrimary}>+ New page</Link>}
        stats={[
          { label: "Pages", value: pages.length, hint: `${pages.filter((p) => p.is_system).length} system` },
          { label: "Published", value: published, hint: `${pages.length - published} draft` },
          { label: "Sections", value: sections, hint: pages.length ? `≈ ${(sections / pages.length).toFixed(1)} per page` : undefined },
          { label: "Missing meta", value: noSeo, hint: noSeo ? "title or description" : "every page has both" },
        ]}
      />
      <Panel
        title="All pages"
        subtitle="Open a page to edit its settings and sections."
        flush
        action={
          <Segmented
            label="Page status"
            items={[["", "All", pages.length], ["published", "Published", published], ["draft", "Drafts", pages.length - published]].map(([v, label, n]) => ({
              key: String(v || "all"), href: v ? `/app/website/pages?status=${v}` : "/app/website/pages", on: status === v, label, count: Number(n),
            }))}
          />
        }
      >
        {shown.length ? (
          <ul className="divide-y divide-line">
            {shown.map((p) => (
              <li key={p.id} className={rowClass}>
                <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-light text-base ring-1 ring-line">{p.is_system ? "🔒" : "📄"}</span>
                <span className="min-w-0 flex-1">
                  <Link href={`/app/website/pages/${p.slug}`} className={rowLinkClass}>{p.name}</Link>
                  <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
                    <code className="text-[12px]">/{p.slug}</code>
                    <span className={p.sections_count ? "" : "font-medium text-warning"}>{p.sections_count ? plural(p.sections_count ?? 0, "section") : "No sections yet"}</span>
                    {p.is_system && <span>System page</span>}
                    {p.noindex && <span className="font-medium text-warning">Noindex</span>}
                  </span>
                </span>
                {/* the public page (legacy: url($slug === 'home' ? '/' : '/'.$slug)) */}
                <a href={p.slug === "home" ? "/" : `/${p.slug}`} target="_blank" rel="noreferrer" title="View the page" className={smallButton}>View ↗</a>
                <StatusPill tone={statusTone(p.status)}>{capital(p.status)}</StatusPill>
                <Chevron />
              </li>
            ))}
          </ul>
        ) : pages.length ? (
          <EmptyState icon="📄" title={`No ${status === "draft" ? "draft" : "published"} pages`} hint="Try another tab." />
        ) : (
          <EmptyState icon="📄" title="No pages yet" action={<Link href="/app/website/pages/new" className={heroPrimary}>+ New page</Link>} />
        )}
      </Panel>
    </div>
  );
}
