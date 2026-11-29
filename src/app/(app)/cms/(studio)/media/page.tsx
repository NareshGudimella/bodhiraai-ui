import type { Metadata } from "next";
import Link from "next/link";
import { ConfirmButton } from "@/components/confirm-button";
import { Pagination, toParams } from "@/components/list-tools";
import { EmptyState, PageHero, Panel, heroPrimary, heroSecondary } from "@/components/kit";
import { ModalButton } from "@/components/kit-dialog";
import { deleteFolder, deleteMedia } from "@/lib/cms-actions";
import { cmsApi } from "@/lib/cms-api";
import { mediaUrl } from "@/lib/media";
import { CopyUrl, FolderForm, MediaDetails, UploadForm } from "./media-forms";
import { requireRole } from "@/lib/dal";
import { WEBSITE } from "@/lib/roles";
import { dangerButton, plural } from "../studio-ui";

export const metadata: Metadata = { title: "Media" };

/** Legacy `cms.media.index`: folders, the upload form (a dialog, not in legacy), a 24-per-page grid. */
export default async function CmsMediaPage({ searchParams }: PageProps<"/cms/media">) {
  await requireRole(...WEBSITE);
  const params = toParams(await searchParams, ["folder", "page"]);
  const { data, meta } = await cmsApi.media(params);
  const { folders, active_folder: active, media } = data;
  const kb = (n: number) => `${Math.max(1, Math.round(n / 1024))} KB`;
  const onPage = media.reduce((n, m) => n + m.size, 0);
  const navLink = (on: boolean) =>
    `flex min-w-0 flex-1 items-center gap-2 truncate rounded-lg px-2.5 py-1.5 text-sm transition ${on ? "bg-brand text-on-brand" : "text-ink-2 hover:bg-primary-light hover:text-ink"}`;
  const upload = (
    <ModalButton label="⬆ Upload images" title="Upload images" description={active ? `Into ${active.name} unless you pick another folder.` : "Add images to the media library."} className={heroPrimary}>
      <UploadForm folders={folders} activeFolder={active?.id ?? null} />
    </ModalButton>
  );
  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Site"
        title="Media"
        subtitle="Images for pages, posts and settings"
        actions={
          <>
            <ModalButton label="+ New folder" title="New folder" description="Group files; deleting a folder keeps its files in All media." className={heroSecondary}>
              <FolderForm folders={folders} />
            </ModalButton>
            {upload}
          </>
        }
        stats={[
          { label: active ? `Files in ${active.name}` : "Files", value: meta.total.toLocaleString("en-IN") },
          { label: "Folders", value: folders.length },
          { label: "On this page", value: media.length ? kb(onPage) : "—", hint: media.length ? plural(media.length, "file") : undefined },
        ]}
      />
      <div className="grid gap-6 [&>*]:min-w-0 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <Panel title="Folders" className="h-fit">
          <nav aria-label="Folders" className="-mx-2 -my-1 space-y-0.5">
            <Link href="/app/website/media" aria-current={!active ? "page" : undefined} className={navLink(!active)}>🗂️ All media</Link>
            {folders.map((f) => (
              <span key={f.id} className="flex items-center gap-1">
                <Link href={`/app/website/media?folder=${f.id}`} aria-current={active?.id === f.id ? "page" : undefined} className={navLink(active?.id === f.id)}>
                  📁 <span className="truncate">{f.name}</span>
                </Link>
                <ConfirmButton action={deleteFolder.bind(null, f.id)} message={`Delete the folder "${f.name}"? Its files stay in All media.`} className="rounded px-1.5 py-1 text-xs text-ink-3 hover:bg-danger-light hover:text-danger">
                  <span aria-hidden>✕</span><span className="sr-only">Delete folder {f.name}</span>
                </ConfirmButton>
              </span>
            ))}
            {!folders.length && <p className="px-2.5 py-1.5 text-xs text-ink-3">No folders yet.</p>}
          </nav>
        </Panel>
        <Panel title={active ? active.name : "All media"} subtitle={plural(meta.total, "file")}>
          {media.length ? (
            <ul className="grid grid-cols-1 gap-4 [&>*]:min-w-0 sm:grid-cols-2 2xl:grid-cols-3">
              {media.map((m) => (
                <li key={m.id} className="overflow-hidden rounded-xl bg-card ring-1 ring-line transition hover:shadow-card">
                  <div className="flex aspect-video items-center justify-center bg-[repeating-conic-gradient(var(--page)_0_25%,var(--card)_0_50%)] bg-[length:16px_16px]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={mediaUrl(m.url) ?? m.url} alt={m.alt ?? ""} className="max-h-full max-w-full object-contain" />
                  </div>
                  <div className="space-y-2.5 p-3 text-xs">
                    <p className="flex items-baseline justify-between gap-2">
                      <span className="min-w-0 truncate font-medium text-ink" title={m.original_name ?? undefined}>{m.original_name}</span>
                      <span className="shrink-0 text-ink-3">{m.width && m.height ? `${m.width}×${m.height} · ` : ""}{kb(m.size)}</span>
                    </p>
                    <CopyUrl url={mediaUrl(m.url) ?? m.url} />
                    <MediaDetails media={m} folders={folders} />
                    <div className="flex justify-end border-t border-line pt-2.5">
                      <ConfirmButton action={deleteMedia.bind(null, m.id)} message="Delete this file?" className={dangerButton}>Delete</ConfirmButton>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState icon="🎞️" title={active ? "No files in this folder" : "No media yet"} hint="Upload images to use them in pages, posts and settings." action={upload} />
          )}
        </Panel>
      </div>
      <Pagination base="/app/website/media" params={params} page={meta.current_page} lastPage={meta.last_page} perPage={meta.per_page} total={meta.total} />
    </div>
  );
}
