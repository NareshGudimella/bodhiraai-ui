"use client";

// 2026-11-30: loaded in the browser (not in legacy)

import { useParams } from "next/navigation";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { ConfirmButton } from "@/components/confirm-button";
import {
  PageHero,
  StatusPill,
  Trail,
  heroSecondary,
  type Chip,
} from "@/components/kit";
import { deletePage } from "@/lib/cms-actions";
import type { CmsPage } from "@/lib/cms-api";
import { mediaUrlBrowser as mediaUrl } from "@/lib/media-browser";
import { PageForm } from "../page-form";
import { SectionList } from "./section-list";
import { ReadOnlyPanel } from "../../../../super/institutions/read-only-panel";
import { ReloadContext, useAfterAction } from "../../studio-browser";
import { capital } from "../../studio-ui";

/** Legacy `cms.pages.edit`: settings plus the section builder. */
export function EditCmsPageClient() {
  const { slug = "" } = useParams<{ slug: string }>();
  const r = usePageData<{
    page: CmsPage;
    section_types: Record<string, string>;
  }>(`/cms/pages/${encodeURIComponent(slug)}`, {}, "the page");
  const after = useAfterAction(() => void r.reload());
  if (r.gate) return r.gate;
  if (!r.data) return <PageSkeleton />;
  const { page, section_types } = r.data;
  const sections = (page.sections ?? []).map((s) => ({
    ...s,
    media_src: mediaUrl(s.media_url),
  }));
  const visible = sections.filter((s) => s.is_active).length;
  const url = page.slug === "home" ? "/" : `/${page.slug}`;
  const chips: Chip[] = [
    {
      label: capital(page.status),
      tone: page.status === "published" ? "success" : "warning",
    },
    ...(page.is_system
      ? [{ label: "🔒 System page", tone: "outline" } as Chip]
      : []),
    ...(page.noindex ? [{ label: "Noindex", tone: "warning" } as Chip] : []),
  ];
  const none = (k: string) => (
    <span key={k} className="text-ink-3">
      Not set
    </span>
  );
  const schema =
    page.schema == null || page.schema === ""
      ? null
      : JSON.stringify(page.schema);
  return (
    <ReloadContext
      value={() => {
        void r.reload();
      }}
    >
      <div className="space-y-6">
        <Trail
          items={[
            { href: "/app/website/pages", label: "Pages" },
            { label: page.name },
          ]}
        />
        <PageHero
          eyebrow="Page"
          icon={page.is_system ? "🔒" : "📄"}
          title={page.name}
          chips={chips}
          details={[
            [
              "URL",
              <code key="u" className="text-[12px]">
                {url}
              </code>,
            ],
            ["Template", page.template || "—"],
            [
              "Meta title",
              page.meta_title || (
                <span key="m" className="text-warning">
                  Not set
                </span>
              ),
            ],
          ]}
          actions={
            <>
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className={heroSecondary}
              >
                View ↗
              </a>
              {/* system pages can't be deleted (the API refuses), so no button */}
              {!page.is_system && (
                <ConfirmButton
                  action={after(deletePage.bind(null, page.slug))}
                  message="Delete this page?"
                  className={`${heroSecondary} text-danger`}
                >
                  Delete page
                </ConfirmButton>
              )}
            </>
          }
          stats={[
            {
              label: "Sections",
              value: sections.length,
              hint: sections.length ? undefined : "add the first block",
            },
            { label: "Visible", value: visible },
            { label: "Hidden", value: sections.length - visible },
            {
              label: "Description",
              value: page.meta_description
                ? `${page.meta_description.length}`
                : "—",
              hint: page.meta_description ? "characters" : "not set",
            },
          ]}
        />
        <div className="grid items-start gap-6 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1fr)_24rem]">
          <SectionList
            pageSlug={page.slug}
            sections={sections}
            types={section_types}
          />
          {/* keyed on the saved settings, so a save (it redirects back here) returns to the read view */}
          <ReadOnlyPanel
            key={JSON.stringify({
              ...page,
              sections: null,
              sections_count: null,
            })}
            title="Page settings"
            subtitle="Address, status, SEO and structured data."
            rows={[
              ["Name", page.name],
              [
                "Slug",
                <code key="s" className="text-[12px]">
                  {page.slug}
                </code>,
              ],
              ["Template", page.template || none("t")],
              ["Sort order", page.sort_order],
              [
                "Status",
                <StatusPill
                  key="st"
                  tone={page.status === "published" ? "success" : "warning"}
                >
                  {capital(page.status)}
                </StatusPill>,
              ],
              ["Meta title", page.meta_title || none("mt")],
              [
                "Description",
                page.meta_description ? (
                  <p key="md" className="line-clamp-3">
                    {page.meta_description}
                  </p>
                ) : (
                  none("md")
                ),
              ],
              [
                "Keywords",
                page.meta_keywords ? (
                  <span key="k" className="flex flex-wrap gap-1">
                    {page.meta_keywords
                      .split(",")
                      .map((w) => w.trim())
                      .filter(Boolean)
                      .map((w) => (
                        <span
                          key={w}
                          className="rounded-full bg-page px-2 py-0.5 text-xs text-ink-2 ring-1 ring-line"
                        >
                          {w}
                        </span>
                      ))}
                  </span>
                ) : (
                  none("k")
                ),
              ],
              [
                "OG image",
                page.og_image ? (
                  <code key="og" className="break-all text-[12px] text-ink-2">
                    {page.og_image}
                  </code>
                ) : (
                  none("og")
                ),
              ],
              [
                "Search",
                <span key="n" className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden
                    className={`size-2 rounded-full ${page.noindex ? "bg-warning" : "bg-success"}`}
                  />
                  {page.noindex ? "Hidden (noindex)" : "Indexed"}
                </span>,
              ],
              [
                "Schema",
                schema ? (
                  <code
                    key="sc"
                    className="line-clamp-2 break-all text-[12px] text-ink-2"
                  >
                    {schema}
                  </code>
                ) : (
                  none("sc")
                ),
              ],
            ]}
          >
            <PageForm key={page.slug} page={page} />
          </ReadOnlyPanel>
        </div>
      </div>
    </ReloadContext>
  );
}
