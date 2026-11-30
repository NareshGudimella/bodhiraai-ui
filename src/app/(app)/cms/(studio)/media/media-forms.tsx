"use client";

import { Select } from "@/components/select";
import { useActionState, useState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { useCloseOnSuccess, useModalClose } from "@/components/kit-dialog";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { createFolder, updateMedia, uploadMedia } from "@/lib/cms-actions";
import type { FormState } from "@/lib/action-result";
import type { Folder, Media } from "@/lib/cms-api";
import {
  FILE,
  L,
  MEDIA_MAX_FILES,
  maxSizeLabel,
} from "@/lib/input-limits";
import { useAfterAction } from "../studio-browser";
import { checkImage } from "@/lib/shrink-image";

const firstError = (errors?: Record<string, string[]>) =>
  errors ? Object.values(errors)[0]?.[0] : undefined;

export function UploadForm({
  folders,
  activeFolder,
}: {
  folders: Folder[];
  activeFolder: number | null;
}) {
  const after = useAfterAction();
  const [state, action, pending] = useActionState(
    after(uploadMedia),
    undefined,
  );
  useCloseOnSuccess(state);
  const close = useModalClose();
  const error = firstError(state?.errors);
  return (
    <form action={action} className="space-y-4">
      <Field
        label="Images"
        hint={`Up to ${maxSizeLabel(FILE.mediaImage)} each, ${MEDIA_MAX_FILES} at a time.`}
      >
        <input
          name="files[]"
          type="file"
          accept={FILE.mediaImage.accept}
          multiple
          required
          onChange={checkImage(FILE.mediaImage, MEDIA_MAX_FILES)}
          className="block w-full rounded-lg border border-dashed border-line bg-page px-3 py-6 text-sm"
        />
      </Field>
      <Field label="Folder">
        <Select
          name="media_folder_id"
          defaultValue={activeFolder ?? ""}
          className={inputClass}
        >
          <option value="">— None —</option>
          {folders.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </Select>
      </Field>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : (
        state?.ok === false && <FormMessage state={state} />
      )}
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        {close && (
          <button
            type="button"
            onClick={close}
            className={secondaryButtonClass}
          >
            Cancel
          </button>
        )}
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Uploading…" : "Upload"}
        </button>
      </div>
    </form>
  );
}

export function FolderForm({ folders }: { folders: Folder[] }) {
  const after = useAfterAction();
  const [state, action, pending] = useActionState(
    after(createFolder),
    undefined,
  );
  useCloseOnSuccess(state);
  const close = useModalClose();
  const v = state?.ok ? undefined : state?.values;
  return (
    <form action={action} className="space-y-4">
      <Field label="Name" error={state?.errors?.name}>
        <input
          key={`n${v?.name}`}
          name="name"
          defaultValue={v?.name}
          required
          autoFocus
          maxLength={L.name}
          className={inputClass}
        />
      </Field>
      <Field label="Inside" error={state?.errors?.parent_id}>
        <Select name="parent_id" defaultValue="" className={inputClass}>
          <option value="">— Top level —</option>
          {folders.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </Select>
      </Field>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        {close && (
          <button
            type="button"
            onClick={close}
            className={secondaryButtonClass}
          >
            Cancel
          </button>
        )}
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Creating…" : "Create folder"}
        </button>
      </div>
    </form>
  );
}

/** Alt text, title and folder for one file: read-only first, "Edit details" opens the form (not in legacy layout). */
export function MediaDetails({
  media,
  folders,
}: {
  media: Media;
  folders: Folder[];
}) {
  const [editing, setEditing] = useState(false);
  const after = useAfterAction();
  const [state, action, pending] = useActionState(
    async (prev: FormState, form: FormData) => {
      const result = await after(updateMedia)(media.id, prev, form);
      if (result?.ok) setEditing(false);
      return result;
    },
    undefined,
  );
  const v = state?.ok === false ? state.values : undefined;
  if (!editing) {
    const folder = folders.find((f) => f.id === media.media_folder_id)?.name;
    const row = (label: string, value: string | null | undefined) => (
      <div className="grid grid-cols-[3rem_minmax(0,1fr)] gap-2">
        <dt className="text-ink-3">{label}</dt>
        <dd
          className={`truncate ${value ? "text-ink" : "text-ink-3"}`}
          title={value ?? undefined}
        >
          {value || "Not set"}
        </dd>
      </div>
    );
    return (
      <div className="space-y-1.5 text-xs">
        <dl className="space-y-1">
          {row("Alt", media.alt)}
          {row("Title", media.title)}
          {row(
            "Folder",
            folder ?? (media.media_folder_id ? null : "No folder"),
          )}
        </dl>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="rounded-lg px-2.5 py-1 text-xs font-semibold text-brand ring-1 ring-inset ring-line hover:bg-primary-light"
        >
          Edit details
        </button>
      </div>
    );
  }
  return (
    <form
      action={action}
      className="space-y-1.5"
      key={JSON.stringify(v ?? null)}
    >
      <input
        name="alt"
        maxLength={255}
        defaultValue={v?.alt ?? media.alt ?? ""}
        placeholder="Alt text"
        aria-label="Alt text"
        className={`${inputClass} py-1 text-xs`}
      />
      <input
        name="title"
        maxLength={255}
        defaultValue={v?.title ?? media.title ?? ""}
        placeholder="Title"
        aria-label="Title"
        className={`${inputClass} py-1 text-xs`}
      />
      <Select
        name="media_folder_id"
        defaultValue={v?.media_folder_id ?? media.media_folder_id ?? ""}
        aria-label="Folder"
        className={`${inputClass} py-1 text-xs`}
      >
        <option value="">— No folder —</option>
        {folders.map((f) => (
          <option key={f.id} value={f.id}>
            {f.name}
          </option>
        ))}
      </Select>
      {firstError(state?.errors) && (
        <p className="text-danger">{firstError(state?.errors)}</p>
      )}
      <span className="flex gap-1.5">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg px-2.5 py-1 text-xs font-semibold text-brand ring-1 ring-inset ring-line hover:bg-primary-light"
        >
          {pending ? "Saving…" : "Save details"}
        </button>
        <button
          type="button"
          onClick={() => setEditing(false)}
          className="rounded-lg px-2.5 py-1 text-xs font-medium text-ink-2 ring-1 ring-inset ring-line hover:bg-primary-light"
        >
          Cancel
        </button>
      </span>
    </form>
  );
}

/** The file's URL in a read-only box (legacy `onclick=select`) with a copy button. */
export function CopyUrl({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="flex items-center gap-1">
      <input
        type="text"
        readOnly
        value={url}
        onClick={(e) => e.currentTarget.select()}
        aria-label="File URL"
        className={`${inputClass} min-w-0 flex-1 py-1 font-mono text-[10px]`}
      />
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          } catch {
            /* clipboard blocked: the box above is still selectable */
          }
        }}
        className="shrink-0 rounded-md border border-line px-2 py-1 text-xs hover:bg-primary-light"
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </span>
  );
}
