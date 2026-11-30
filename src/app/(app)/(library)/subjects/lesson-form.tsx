"use client";

import { Select } from "@/components/select";
import { useRouter } from "next/navigation";
import {
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import {
  ProgressBar,
  buttonClass,
  secondaryButtonClass,
} from "@/components/ui";
import type { FormState } from "@/lib/action-result";
import {
  startLessonVideoUpload,
  saveLessonFields,
} from "@/lib/content-actions";
import { putWithProgress } from "@/lib/direct-upload";
import { isSignedFileUrl } from "@/lib/signed-file";
import {
  FILE,
  L,
  N,
  checkFiles,
  maxSizeLabel,
  numberProps,
  urlProps,
} from "@/lib/input-limits";
import { CountedTextarea } from "@/components/counted-textarea";
import { useEditClose } from "../../super/institutions/read-only-panel";
import { durationLabel } from "@/lib/duration";
import type { ReactNode } from "react";
import { checkImage } from "@/lib/shrink-image";

/** A titled group of the lesson form (not in legacy: presentation only). */
function Group({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="space-y-3 border-t border-line pt-4 first:border-t-0 first:pt-0">
      <legend className="float-left mb-1 w-full">
        <span className="block text-xs font-semibold uppercase tracking-wider text-ink-3">
          {title}
        </span>
        {hint && <span className="block text-xs text-ink-3">{hint}</span>}
      </legend>
      <div className="clear-left space-y-3">{children}</div>
    </fieldset>
  );
}

type Initial = Partial<{
  title: string;
  type: string;
  content_url: string | null;
  content_body: string | null;
  thumbnail: string | null;
  duration_sec: number;
  sort_order: number;
  is_free: boolean;
  is_published: boolean;
}>;

const DIRECT_MAX = 5_000_000_000; // stream upload limit (docs/video-hls-contract.md)
const mb = (n: number) => (n / 1e6).toFixed(n < 1e7 ? 1 : 0);

/**
 * Add / edit lesson form (legacy content/chapter and lesson-edit). Picking a
 * video fills the duration and grabs a frame at 25% as the thumbnail, sent as
 * `thumbnail_data`, like the legacy form's script.
 */
export function LessonForm({
  action: run,
  initial = {},
  edit = false,
  submitLabel,
  chapterId,
  lessonId,
  onSaved,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  initial?: Initial;
  edit?: boolean;
  submitLabel: string;
  chapterId: number | string;
  lessonId?: number;
  /** Called after a lesson was added, so the chapter page loads its lessons again. */
  onSaved?: () => unknown;
}) {
  const router = useRouter();
  const onCancel = useEditClose();
  const [formState, action, formPending] = useActionState(run, undefined);
  // Video upload (browser to the API's host): runs from onSubmit, outside the form action.
  const [local, setLocal] = useState<FormState>();
  const state = local ?? formState;
  const [sent, setSent] = useState<{ done: number; total: number } | null>(
    null,
  );
  const [info, setInfo] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const xhr = useRef<XMLHttpRequest | null>(null);
  const createdId = useRef<number | null>(null); // a retry must not create the lesson twice
  const uploading = sent !== null;
  const pending = formPending || uploading;

  useEffect(() => {
    if (formState?.ok) void onSaved?.();
  }, [formState]); // eslint-disable-line react-hooks/exhaustive-deps -- once per result
  useEffect(() => {
    if (!uploading) return;
    const warn = (ev: BeforeUnloadEvent) => ev.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [uploading]);

  async function submitVideo(form: HTMLFormElement, file: File) {
    const fail = (message: string) => {
      setSent(null);
      // values refill the fields after the form remounts; the file must be chosen again
      const values = Object.fromEntries(
        [...new FormData(form)].filter(
          ([k, x]) => typeof x === "string" && k !== "thumbnail_data",
        ),
      ) as Record<string, string>;
      setLocal({ ok: false, message, values });
    };
    setLocal(undefined);
    setInfo(null);
    if (file.size > DIRECT_MAX) return fail("The video is larger than 5 GB.");
    const data = new FormData(form);
    data.delete("content_file");
    setSent({ done: 0, total: file.size });
    const saved = await saveLessonFields(
      chapterId,
      createdId.current ?? lessonId ?? null,
      data,
    );
    if ("error" in saved) {
      setSent(null);
      return setLocal(saved.error);
    }
    createdId.current = saved.id;
    const ext = file.name.split(".").pop()?.toLowerCase();
    const contentType =
      file.type || (ext === "mkv" ? "video/x-matroska" : "video/mp4");
    const presign = await startLessonVideoUpload(saved.id, {
      filename: file.name,
      size: file.size,
      content_type: contentType,
    });
    if ("message" in presign) return fail(presign.message);
    const up = presign.data;
    let res;
    try {
      const req = (xhr.current = new XMLHttpRequest());
      res = await putWithProgress(
        up.upload_url,
        contentType,
        file,
        (done) => setSent({ done, total: file.size }),
        req,
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError")
        return fail("Upload cancelled.");
      return fail("Upload failed, retry");
    } finally {
      xhr.current = null;
    }
    // 200 = the API has finished everything (the body is the lesson resource).
    if (res.status === 403) return fail("Upload link expired, try again");
    if (res.status === 422) {
      let msg = "Upload failed, retry";
      try {
        msg = JSON.parse(res.body).message ?? msg;
      } catch {
        /* not JSON */
      }
      return fail(msg);
    }
    if (res.status !== 200) return fail("Upload failed, retry");
    setSent(null);
    const live = (
      form.elements.namedItem("is_published") as HTMLInputElement | null
    )?.checked;
    setInfo(
      `Processing: the video will be ready in a few minutes${live ? " and the lesson will be published automatically then" : ""}`,
    );
    if (edit) setTimeout(() => router.push(`/app/chapters/${chapterId}`), 1500);
    else {
      createdId.current = null;
      setResetKey((k) => k + 1);
      router.refresh();
      void onSaved?.();
    }
  }

  const e = state?.errors ?? {};
  const v = {
    ...initial,
    ...(state?.ok === false ? state.values : {}),
  } as Record<string, string | number | boolean | null | undefined>;
  const [type, setType] = useState(String(v.type ?? "video"));
  const [thumb, setThumb] = useState<string | null>(null);
  const video = useRef<HTMLVideoElement | null>(null);
  const duration = useRef<HTMLInputElement>(null);
  const text = (k: string) => (v[k] == null ? "" : String(v[k]));
  // The typed or detected length, shown as minutes/hours next to the seconds field.
  const [secs, setSecs] = useState(text("duration_sec"));
  // The current file's link is only a hint; a signed link of ours (it expires) isn't worth showing.
  // security: not in legacy
  const current = (k: string) =>
    isSignedFileUrl(text(k)) ? "Uploaded file" : text(k);
  const checked = (k: string, fallback: boolean) =>
    v[k] === undefined ? fallback : v[k] === true || v[k] === "1";

  function grab(at: number) {
    const el = video.current;
    if (!el) return;
    el.addEventListener(
      "seeked",
      () => {
        const canvas = document.createElement("canvas");
        canvas.width = el.videoWidth || 640;
        canvas.height = el.videoHeight || 360;
        canvas
          .getContext("2d")
          ?.drawImage(el, 0, 0, canvas.width, canvas.height);
        try {
          const data = canvas.toDataURL("image/jpeg", 0.85);
          setThumb(data.length <= L.thumbnailData ? data : null); // the API refuses a larger data URL
        } catch {
          setThumb(null);
        }
      },
      { once: true },
    );
    el.currentTime = Math.min(at, Math.max(0.1, el.duration - 0.1));
  }

  /** Not in legacy: a video lesson's duration is the video's own length, never typed in. */
  function setDuration(seconds: number) {
    if (duration.current && Number.isFinite(seconds) && seconds > 0) {
      duration.current.value = String(Math.round(seconds));
      setSecs(duration.current.value);
    }
  }

  /** The length of a pasted video URL, read from its metadata (no download of the whole file). */
  function measureUrl(url: string) {
    if (type !== "video" || !/^(https?:\/\/|\/)/.test(url.trim())) return;
    const el = Object.assign(document.createElement("video"), {
      muted: true,
      preload: "metadata",
    });
    el.addEventListener("loadedmetadata", () => setDuration(el.duration), {
      once: true,
    });
    el.src = url.trim();
  }

  function picked(file: File | undefined) {
    setThumb(null);
    if (!file || !file.type.startsWith("video/")) return;
    if (video.current?.src) URL.revokeObjectURL(video.current.src);
    const el = (video.current ??= Object.assign(
      document.createElement("video"),
      { muted: true, playsInline: true, preload: "metadata" },
    ));
    el.addEventListener(
      "loadedmetadata",
      () => {
        setDuration(el.duration);
        grab(el.duration * 0.25);
      },
      { once: true },
    );
    el.src = URL.createObjectURL(file);
  }

  return (
    <form
      action={action}
      className="space-y-4"
      key={JSON.stringify(state ?? null) + resetKey}
      onSubmit={(ev) => {
        const file = (
          ev.currentTarget.elements.namedItem(
            "content_file",
          ) as HTMLInputElement | null
        )?.files?.[0];
        if (type !== "video" || !file) return;
        ev.preventDefault();
        void submitVideo(ev.currentTarget, file);
      }}
    >
      <Group title="Basics">
        <Field label="Title" error={e.title}>
          <input
            name="title"
            required
            maxLength={L.title}
            defaultValue={text("title")}
            placeholder="e.g. 1.1 A Brief History of Computing"
            className={inputClass}
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Type" error={e.type}>
            <Select
              name="type"
              value={type}
              onChange={(ev) => setType(ev.target.value)}
              className={inputClass}
            >
              <option value="video">Video</option>
              <option value="pdf">PDF</option>
              <option value="text">Text</option>
            </Select>
          </Field>
          <Field
            label="Duration (seconds)"
            error={e.duration_sec}
            hint={
              type === "video"
                ? "Taken from the video (the exact length is set again when it finishes processing)"
                : "How long it takes to read or work through"
            }
          >
            <div className="relative">
              <input
                ref={duration}
                name="duration_sec"
                {...numberProps(N.durationSec)}
                defaultValue={text("duration_sec")}
                onInput={(ev) => setSecs(ev.currentTarget.value)}
                readOnly={type === "video"}
                aria-readonly={type === "video"}
                aria-describedby="duration-human"
                className={`${inputClass} pr-28 tabular-nums${type === "video" ? " bg-page text-ink-2" : ""}`}
              />
              <span
                id="duration-human"
                aria-live="polite"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-ink-2"
              >
                {durationLabel(Number(secs))
                  ? `= ${durationLabel(Number(secs))}`
                  : ""}
              </span>
            </div>
          </Field>
        </div>
      </Group>
      {type !== "text" && (
        <Group
          title={type === "pdf" ? "PDF" : "Video"}
          hint={
            edit
              ? "Upload a new file or paste a link to replace the current one"
              : "Upload a file or paste a link"
          }
        >
          <div className="space-y-3 rounded-xl bg-page p-3 ring-1 ring-line">
            <Field
              label={edit ? "Replace file" : "Upload file"}
              error={e.content_file}
              hint={
                type === "pdf"
                  ? `PDF up to ${maxSizeLabel(FILE.lessonPdf)}`
                  : `MP4, MOV, WebM or MKV up to ${maxSizeLabel(FILE.lessonVideo)}`
              }
            >
              <input
                name="content_file"
                type="file"
                accept={
                  type === "pdf"
                    ? FILE.lessonPdf.accept
                    : FILE.lessonVideo.accept
                }
                onChange={(ev) => {
                  checkFiles(
                    (type === "pdf" ? FILE.lessonPdf : FILE.lessonVideo).kb,
                  )(ev);
                  picked(ev.target.files?.[0]);
                }}
                className="block w-full text-sm"
              />
            </Field>
            <Field
              label="…or a URL"
              error={e.content_url}
              hint={edit ? "Leave blank to keep the current file" : undefined}
            >
              <input
                name="content_url"
                {...urlProps()}
                defaultValue={edit ? "" : text("content_url")}
                placeholder={edit ? current("content_url") : "https://"}
                onBlur={(ev) => measureUrl(ev.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
        </Group>
      )}
      <Group title={type === "text" ? "Lesson text" : "Notes"}>
        <Field
          label="Body"
          error={e.content_body}
          hint="Text lessons, or notes shown under the media"
        >
          <CountedTextarea
            name="content_body"
            rows={type === "text" ? 10 : 5}
            maxLength={L.body}
            defaultValue={text("content_body")}
            className={inputClass}
          />
        </Field>
      </Group>
      <Group
        title="Thumbnail"
        hint={
          type === "video"
            ? "Picked from the video automatically; upload one to use your own"
            : "The picture on the lesson card"
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Thumbnail image" error={e.thumbnail_file}>
            <input
              name="thumbnail_file"
              type="file"
              accept={FILE.image.accept}
              onChange={checkImage(FILE.image)}
              className="block w-full text-sm"
            />
          </Field>
          <Field label="…or thumbnail URL" error={e.thumbnail}>
            <input
              name="thumbnail"
              {...urlProps()}
              defaultValue={edit ? "" : text("thumbnail")}
              placeholder={edit ? current("thumbnail") : "https://"}
              className={inputClass}
            />
          </Field>
        </div>
        {thumb && (
          <div className="flex items-center gap-3 text-xs text-ink-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- a data URL preview */}
            <img
              src={thumb}
              alt="Frame from the chosen video"
              className="h-16 rounded-md ring-1 ring-line"
            />
            <span>Thumbnail from the video</span>
            <button
              type="button"
              onClick={() =>
                video.current && grab(Math.random() * video.current.duration)
              }
              className={secondaryButtonClass}
            >
              Another frame
            </button>
            <input type="hidden" name="thumbnail_data" value={thumb} />
          </div>
        )}
      </Group>
      <Group title="Visibility">
        {edit && (
          <Field label="Position in the chapter" error={e.sort_order}>
            <input
              name="sort_order"
              {...numberProps(N.sortOrderContent)}
              defaultValue={text("sort_order")}
              className={inputClass}
            />
          </Field>
        )}
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="flex cursor-pointer items-start gap-3 rounded-xl p-3 ring-1 ring-line transition hover:bg-primary-light/40 has-[:checked]:bg-primary-light/60 has-[:checked]:ring-primary">
            <input
              type="checkbox"
              name="is_published"
              value="1"
              defaultChecked={checked("is_published", true)}
              className="mt-0.5 size-4 accent-primary"
            />
            <span>
              <span className="block text-sm font-medium text-ink">
                Published
              </span>
              <span className="block text-xs text-ink-3">
                Students can see this lesson. If anything is still missing
                (video processing, thumbnail…), it waits as a draft and
                publishes itself once complete.
              </span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl p-3 ring-1 ring-line transition hover:bg-primary-light/40 has-[:checked]:bg-primary-light/60 has-[:checked]:ring-primary">
            <input
              type="checkbox"
              name="is_free"
              value="1"
              defaultChecked={checked("is_free", false)}
              className="mt-0.5 size-4 accent-primary"
            />
            <span>
              <span className="block text-sm font-medium text-ink">
                Free preview
              </span>
              <span className="block text-xs text-ink-3">
                Open to everyone, even without a plan
              </span>
            </span>
          </label>
        </div>
      </Group>
      {sent && (
        <div className="space-y-1.5 text-xs text-ink-2" aria-live="polite">
          <ProgressBar value={(sent.done / sent.total) * 100} />
          <div className="flex items-center justify-between">
            <span>
              {Math.floor((sent.done / sent.total) * 100)}% · {mb(sent.done)} MB
              / {mb(sent.total)} MB
            </span>
            <button
              type="button"
              onClick={() => xhr.current?.abort()}
              className={secondaryButtonClass}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
      {info && (
        <p role="status" className="text-sm text-success">
          {info}
        </p>
      )}
      <FormMessage state={state} />
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        {onCancel && !uploading && (
          <button
            type="button"
            onClick={onCancel}
            className={secondaryButtonClass}
          >
            Cancel
          </button>
        )}
        <button disabled={pending} className={buttonClass}>
          {uploading ? "Uploading…" : pending ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
