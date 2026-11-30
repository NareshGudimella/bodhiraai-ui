"use client";

import { Select } from "@/components/select";
import Link from "next/link";
import { useActionState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { savePost } from "@/lib/cms-actions";
import type { Category, Post, Tag } from "@/lib/cms-api";
import type { InputHTMLAttributes, ReactNode } from "react";
import {
  DATETIME_MAX,
  DATETIME_MIN,
  FILE,
  L,
  N,
  SLUG_PATTERN,
  numberProps,
} from "@/lib/input-limits";
import { CountedTextarea } from "@/components/counted-textarea";
import { useEditClose } from "../../../super/institutions/read-only-panel";
import { useAfterAction } from "../studio-browser";
import { checkImage } from "@/lib/shrink-image";

/** `Y-m-d\TH:i` for a datetime-local input (legacy prints the stored wall time). */
const local = (iso: string | null) => (iso ? iso.slice(0, 16) : "");

/** Legacy `cms.posts.form`. */
export function PostForm({
  post,
  categories,
  tags,
  cover,
}: {
  post: Post | null;
  categories: Category[];
  tags: Tag[];
  cover: string | null;
}) {
  const after = useAfterAction();
  const [state, action, pending] = useActionState(
    after(savePost.bind(null, post?.slug ?? null)),
    undefined,
  );
  const onCancel = useEditClose();
  const v = state?.values;
  const e = state?.errors;
  const val = (k: keyof Post) => {
    if (v) return v[k] ?? "";
    const x = post?.[k];
    return x === null || x === undefined ? "" : String(x);
  };
  const text = (
    k: keyof Post,
    label: string,
    hint?: string,
    props: InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <Field label={label} error={e?.[k]} hint={hint}>
      <input
        key={`${k}${v?.[k] ?? ""}`}
        name={k}
        defaultValue={val(k)}
        {...props}
        className={inputClass}
      />
    </Field>
  );
  const tagText = v
    ? (v.tags ?? "")
    : (post?.tags ?? []).map((t) => t.name).join(", ");
  const group = (title: string, children: ReactNode, hint?: string) => (
    <section className="space-y-4 rounded-2xl bg-card p-5 shadow-card ring-1 ring-line">
      <header>
        <h2 className="text-base font-semibold text-ink">{title}</h2>
        {hint && <p className="text-xs text-ink-3">{hint}</p>}
      </header>
      {children}
    </section>
  );
  return (
    <form
      action={action}
      className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1fr)_22rem]"
    >
      <div className="space-y-6">
        {group(
          "Article",
          <>
            {text("title", "Title", undefined, {
              required: true,
              maxLength: L.titleLong,
            })}
            <div className="grid gap-4 [&>*]:min-w-0 sm:grid-cols-2">
              {text("slug", "Slug", "Blank: from the title.", {
                maxLength: 220,
                pattern: SLUG_PATTERN,
                title: "Lowercase letters, numbers and dashes",
              })}
              <Field label="Category" error={e?.blog_category_id}>
                <Select
                  key={`c${v?.blog_category_id ?? ""}`}
                  name="blog_category_id"
                  defaultValue={val("blog_category_id")}
                  className={inputClass}
                >
                  <option value="">—</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label="Excerpt" error={e?.excerpt}>
              <CountedTextarea
                key={`x${v?.excerpt ?? ""}`}
                name="excerpt"
                maxLength={500}
                defaultValue={val("excerpt")}
                rows={2}
                className={inputClass}
              />
            </Field>
            <Field label="Body" error={e?.body}>
              <CountedTextarea
                key={`b${v?.body ?? ""}`}
                name="body"
                maxLength={L.body}
                defaultValue={val("body")}
                rows={16}
                className={inputClass}
              />
            </Field>
          </>,
        )}
        {group(
          "Cover image",
          <Field
            label="Image URL or upload"
            error={e?.cover_image_url ?? e?.cover_file}
          >
            <span className="flex flex-wrap items-center gap-3">
              {cover && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={cover}
                  alt=""
                  className="h-20 w-36 rounded-lg object-cover ring-1 ring-line"
                />
              )}
              <input
                name="cover_image_url"
                maxLength={L.urlShort}
                defaultValue={val("cover_image_url")}
                placeholder="Image URL"
                className={`${inputClass} min-w-0 flex-1`}
              />
              <input
                name="cover_file"
                type="file"
                accept={FILE.image.accept}
                onChange={checkImage(FILE.image)}
                className="w-full text-sm"
              />
            </span>
          </Field>,
          "Shown on the blog list and at the top of the post.",
        )}
      </div>
      <div className="space-y-6">
        {group(
          "Publishing",
          <>
            <Field label="Status" error={e?.status}>
              <Select
                key={`s${v?.status ?? ""}`}
                name="status"
                defaultValue={val("status") || "draft"}
                className={inputClass}
              >
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="published">Published</option>
              </Select>
            </Field>
            <Field
              label="Publish at"
              error={e?.published_at}
              hint="Blank when published: now."
            >
              <input
                key={`p${v?.published_at ?? ""}`}
                name="published_at"
                type="datetime-local"
                min={DATETIME_MIN}
                max={DATETIME_MAX}
                defaultValue={
                  v ? (v.published_at ?? "") : local(post?.published_at ?? null)
                }
                className={inputClass}
              />
            </Field>
            <label className="flex items-center gap-2 text-sm text-ink-2">
              <input type="hidden" name="is_featured" value="0" />
              <input
                type="checkbox"
                name="is_featured"
                value="1"
                defaultChecked={v ? v.is_featured === "1" : post?.is_featured}
              />{" "}
              Featured
            </label>
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
              <FormMessage state={state} />
              {onCancel ? (
                <button
                  type="button"
                  onClick={onCancel}
                  className={secondaryButtonClass}
                >
                  Cancel
                </button>
              ) : (
                <Link
                  href="/app/website/posts"
                  className={secondaryButtonClass}
                >
                  Cancel
                </Link>
              )}
              <button type="submit" disabled={pending} className={buttonClass}>
                {pending ? "Saving…" : "Save post"}
              </button>
            </div>
          </>,
        )}
        {group(
          "Details",
          <>
            {text(
              "reading_minutes",
              "Reading minutes",
              undefined,
              numberProps(N.readingMinutes),
            )}
            <Field
              label="Tags"
              error={e?.tags}
              hint={
                tags.length
                  ? `Existing: ${tags.map((t) => t.name).join(", ")}`
                  : "Comma separated"
              }
            >
              <input
                key={`t${tagText}`}
                name="tags"
                maxLength={1000}
                defaultValue={tagText}
                placeholder="comma, separated"
                className={inputClass}
              />
            </Field>
          </>,
        )}
        {group(
          "Search & sharing",
          <>
            {text("meta_title", "Meta title", undefined, { maxLength: 180 })}
            <Field label="Meta description" error={e?.meta_description}>
              <CountedTextarea
                key={`m${v?.meta_description ?? ""}`}
                name="meta_description"
                maxLength={320}
                defaultValue={val("meta_description")}
                rows={3}
                className={inputClass}
              />
            </Field>
            {text("og_image", "OG image URL", undefined, {
              maxLength: L.urlShort,
            })}
          </>,
          "Meta tags for search results and link previews.",
        )}
      </div>
    </form>
  );
}
