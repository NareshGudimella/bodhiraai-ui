"use client";

import { Select } from "@/components/select";
import Link from "next/link";
import { useActionState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { savePage } from "@/lib/cms-actions";
import type { CmsPage } from "@/lib/cms-api";
import type { InputHTMLAttributes, ReactNode } from "react";
import { L, N, SLUG_PATTERN, numberProps } from "@/lib/input-limits";
import { CountedTextarea } from "@/components/counted-textarea";
import { useEditClose } from "../../../super/institutions/read-only-panel";
import { useAfterAction } from "../studio-browser";

const Group = ({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) => (
  <section className="space-y-4 rounded-2xl bg-card p-5 shadow-card ring-1 ring-line">
    <header>
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      {hint && <p className="text-xs text-ink-3">{hint}</p>}
    </header>
    {children}
  </section>
);

/**
 * Legacy `cms.pages.form`: page settings and SEO. `split` (the new-page screen) puts the basics in a main
 * column and status + SEO in a side column; otherwise one column (the edit page's side panel).
 */
export function PageForm({
  page,
  split = false,
}: {
  page: CmsPage | null;
  split?: boolean;
}) {
  const after = useAfterAction();
  const [state, action, pending] = useActionState(
    after(savePage.bind(null, page?.slug ?? null)),
    undefined,
  );
  const onCancel = useEditClose();
  const v = state?.values;
  const e = state?.errors;
  const val = (k: keyof CmsPage) => {
    if (v) return v[k] ?? "";
    const x = page?.[k];
    if (x === null || x === undefined) return "";
    return typeof x === "object" ? JSON.stringify(x, null, 2) : String(x);
  };
  const text = (
    k: keyof CmsPage,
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
  const basics = (
    <>
      {text("name", "Name", undefined, { required: true, maxLength: 160 })}
      {text(
        "slug",
        "Slug",
        "Lowercase letters, numbers and dashes. Blank: from the name.",
        {
          maxLength: 120,
          pattern: SLUG_PATTERN,
          title: "Lowercase letters, numbers and dashes",
        },
      )}
      <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
        {text("template", "Template", undefined, { maxLength: 40 })}
        {text("sort_order", "Sort order", undefined, numberProps(N.sortOrder))}
      </div>
    </>
  );
  const status = (
    <Field label="Status" error={e?.status}>
      <Select
        key={`st${v?.status ?? ""}`}
        name="status"
        defaultValue={val("status") || "draft"}
        className={inputClass}
      >
        <option value="draft">Draft</option>
        <option value="published">Published</option>
      </Select>
    </Field>
  );
  const seo = (
    <>
      {text("meta_title", "Meta title", undefined, { maxLength: 180 })}
      <Field label="Meta description" error={e?.meta_description}>
        <CountedTextarea
          key={`md${v?.meta_description ?? ""}`}
          name="meta_description"
          maxLength={320}
          defaultValue={val("meta_description")}
          rows={3}
          className={inputClass}
        />
      </Field>
      {text("meta_keywords", "Meta keywords", undefined, { maxLength: 320 })}
      {text("og_image", "OG image URL", undefined, { maxLength: L.urlShort })}
      <label className="flex items-center gap-2 text-sm text-ink-2">
        <input type="hidden" name="noindex" value="0" />
        <input
          type="checkbox"
          name="noindex"
          value="1"
          defaultChecked={v ? v.noindex === "1" : page?.noindex}
        />{" "}
        Hide from search engines (noindex)
      </label>
    </>
  );
  const schema = (
    <Field
      label="Schema (JSON-LD)"
      error={e?.schema}
      hint="Invalid JSON is dropped."
    >
      <CountedTextarea
        key={`sc${v?.schema ?? ""}`}
        name="schema"
        maxLength={20000}
        defaultValue={val("schema")}
        rows={split ? 8 : 4}
        className={`${inputClass} font-mono text-xs`}
      />
    </Field>
  );
  const submit = (
    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
      <FormMessage state={state} />
      {!page && (
        <Link href="/app/website/pages" className={secondaryButtonClass}>
          Cancel
        </Link>
      )}
      {onCancel && (
        <button
          type="button"
          onClick={onCancel}
          className={secondaryButtonClass}
        >
          Cancel
        </button>
      )}
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Saving…" : page ? "Save settings" : "Create page"}
      </button>
    </div>
  );

  if (!split) {
    return (
      <form action={action} className="space-y-4">
        {basics}
        {status}
        <p className="border-t border-line pt-4 text-xs font-semibold uppercase tracking-wide text-ink-3">
          Search &amp; sharing
        </p>
        {seo}
        {schema}
        {submit}
      </form>
    );
  }
  return (
    <form
      action={action}
      className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1fr)_22rem]"
    >
      <div className="space-y-6">
        <Group title="Page" hint="Name, address and template.">
          {basics}
        </Group>
        <Group
          title="Structured data"
          hint="Optional JSON-LD printed in the page head."
        >
          {schema}
        </Group>
      </div>
      <div className="space-y-6 xl:sticky xl:top-20 xl:self-start">
        <Group title="Publishing">
          {status}
          {submit}
        </Group>
        <Group
          title="Search & sharing"
          hint="Meta tags for search results and link previews."
        >
          {seo}
        </Group>
      </div>
    </form>
  );
}
