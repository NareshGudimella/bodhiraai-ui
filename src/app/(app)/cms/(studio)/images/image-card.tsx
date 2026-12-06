"use client";

import { useActionState } from "react";
import { ConfirmButton } from "@/components/confirm-button";
import { StatusPill } from "@/components/kit";
import { replaceSiteImage, replaceSiteVideo, restoreSiteImage } from "@/lib/cms-actions";
import { FILE, checkFiles } from "@/lib/input-limits";
import { checkImage } from "@/lib/shrink-image";

type Image = { path: string; label: string; rec?: string; url: string; replaced: boolean; size: number | null };
const kb = (n: number | null) => (n === null ? "" : ` · ${Math.max(1, Math.round(n / 1024))} KB`);
const firstError = (s: { errors?: Record<string, string[]>; message?: string; ok?: boolean } | undefined) =>
  s?.errors ? Object.values(s.errors)[0]?.[0] : s?.ok === false ? s.message : undefined;

export function ImageCard({ image }: { image: Image }) {
  const [state, action, pending] = useActionState(replaceSiteImage.bind(null, image.path), undefined);
  const error = firstError(state);
  return (
    <li className="flex flex-col overflow-hidden rounded-xl bg-card ring-1 ring-line transition hover:shadow-card">
      <div className="flex aspect-video items-center justify-center bg-[repeating-conic-gradient(var(--page)_0_25%,var(--card)_0_50%)] bg-[length:16px_16px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image.url} alt={image.label} className="max-h-full max-w-full object-contain" />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3 text-xs">
        <p className="flex items-start justify-between gap-2">
          <span className="min-w-0 text-[13px] font-medium text-ink">{image.label}</span>
          {image.replaced ? <StatusPill tone="success">Replaced</StatusPill> : <StatusPill tone="neutral">Original</StatusPill>}
        </p>
        <p className="truncate text-ink-3" title={image.path}>{image.path}{kb(image.size)}</p>
        {image.rec && <p className="text-ink-2">{image.rec}</p>}
        <form action={action} className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-2.5">
          <input name="image" type="file" accept={FILE.image.accept} onChange={checkImage(FILE.image)} required aria-label={`New image for ${image.label}`} className="min-w-0 flex-1 text-xs" />
          <button type="submit" disabled={pending} className="rounded-lg bg-brand px-2.5 py-1 font-semibold text-on-brand transition hover:bg-brand-mid disabled:opacity-60">
            {pending ? "Uploading…" : "Replace"}
          </button>
        </form>
        {error && <p role="alert" className="text-danger">{error}</p>}
        {image.replaced && (
          <ConfirmButton action={restoreSiteImage.bind(null, image.path)} message="Restore the original image?" className="text-brand hover:underline">
            Restore original
          </ConfirmButton>
        )}
      </div>
    </li>
  );
}

export function VideoCard({ video }: { video: { path: string; label: string; rec: string; url: string | null; replaced: boolean } }) {
  const [state, action, pending] = useActionState(replaceSiteVideo.bind(null, video.path), undefined);
  const error = firstError(state);
  return (
    <li className="flex flex-col overflow-hidden rounded-xl bg-card ring-1 ring-line transition hover:shadow-card">
      {/* not in legacy (2026-11-30): the legacy video isn't carried over; nothing plays until one is uploaded. */}
      {video.url ? (
        <video src={video.url} controls preload="metadata" className="aspect-video w-full bg-black" />
      ) : (
        <div className="grid aspect-video w-full place-items-center bg-page text-sm text-ink-3">No video uploaded yet</div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-3 text-xs">
        <p className="flex items-start justify-between gap-2">
          <span className="min-w-0 text-[13px] font-medium text-ink">{video.label}</span>
          {video.replaced ? <StatusPill tone="success">Replaced</StatusPill> : <StatusPill tone="neutral">Not set</StatusPill>}
        </p>
        <p className="text-ink-3">{video.rec}</p>
        <form action={action} className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-2.5">
          <input name="video" type="file" accept={FILE.siteVideo.accept} onChange={checkFiles(FILE.siteVideo.kb)} required aria-label={`New video for ${video.label}`} className="min-w-0 flex-1 text-xs" />
          <button type="submit" disabled={pending} className="rounded-lg bg-brand px-2.5 py-1 font-semibold text-on-brand transition hover:bg-brand-mid disabled:opacity-60">
            {pending ? "Uploading…" : "Replace"}
          </button>
        </form>
        {error && <p role="alert" className="text-danger">{error}</p>}
      </div>
    </li>
  );
}
