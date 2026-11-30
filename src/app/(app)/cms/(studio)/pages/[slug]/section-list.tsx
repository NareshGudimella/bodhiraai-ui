"use client";

import { Select } from "@/components/select";
import { useActionState } from "react";
import { ConfirmButton } from "@/components/confirm-button";
import { Field, FormMessage, inputClass } from "@/components/form";
import { EmptyState, StatusPill, heroPrimary } from "@/components/kit";
import {
  ModalButton,
  useCloseOnSuccess,
  useModalClose,
} from "@/components/kit-dialog";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import {
  deleteSection,
  reorderSections,
  saveSection,
  toggleSection,
} from "@/lib/cms-actions";
import type { Section } from "@/lib/cms-api";
import { FILE, L } from "@/lib/input-limits";
import { CountedTextarea } from "@/components/counted-textarea";
import { dangerButton, smallButton } from "../../studio-ui";
import { useAfterAction } from "../../studio-browser";
import { checkImage } from "@/lib/shrink-image";

type Item = Section & { media_src: string | null };

/** The section builder: add, edit (both in a dialog), show/hide, move and remove blocks. */
export function SectionList({
  pageSlug,
  sections,
  types,
}: {
  pageSlug: string;
  sections: Item[];
  types: Record<string, string>;
}) {
  const after = useAfterAction();
  const ids = sections.map((s) => s.id);
  const move = (i: number, by: number) => {
    const next = [...ids];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    return after(reorderSections.bind(null, pageSlug, next));
  };
  const add = (
    <ModalButton
      label="+ Add section"
      title="New section"
      description="A block on this page; it goes after the last one."
      className={heroPrimary}
      size="lg"
    >
      <SectionForm pageSlug={pageSlug} section={null} types={types} />
    </ModalButton>
  );
  return (
    <section
      aria-labelledby="sections-title"
      className="overflow-hidden rounded-2xl bg-card shadow-card ring-1 ring-line"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h2 id="sections-title" className="text-base font-semibold text-ink">
            Sections
          </h2>
          <p className="text-xs text-ink-3">
            The page&apos;s blocks, top to bottom. Hidden blocks stay saved but
            don&apos;t show.
          </p>
        </div>
        {sections.length > 0 && add}
      </header>
      {sections.length ? (
        <ol className="divide-y divide-line">
          {sections.map((s, i) => {
            const name = s.heading || types[s.type] || s.type;
            return (
              <li
                key={s.id}
                className={`flex flex-wrap items-start gap-4 px-5 py-4 ${s.is_active ? "" : "bg-page/60"}`}
              >
                <span
                  aria-hidden
                  className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary-light text-sm font-semibold tabular-nums text-brand ring-1 ring-line"
                >
                  {i + 1}
                </span>
                {s.media_src && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={s.media_src}
                    alt=""
                    className="hidden h-12 w-20 shrink-0 rounded-lg object-cover ring-1 ring-line sm:block"
                  />
                )}
                <div className="min-w-0 flex-1 basis-48">
                  <p
                    className={`truncate font-medium ${s.is_active ? "text-ink" : "text-ink-2"}`}
                  >
                    {name}
                  </p>
                  <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-ink-3">
                    <span>{types[s.type] ?? s.type}</span>
                    {s.key && <code className="text-[11px]">{s.key}</code>}
                  </p>
                  {s.subheading && (
                    <p className="mt-1 line-clamp-1 text-[13px] text-ink-2">
                      {s.subheading}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusPill tone={s.is_active ? "success" : "neutral"}>
                    {s.is_active ? "Visible" : "Hidden"}
                  </StatusPill>
                  <form action={move(i, -1)}>
                    <button
                      className={smallButton}
                      disabled={i === 0}
                      aria-label={`Move ${name} up`}
                    >
                      ↑
                    </button>
                  </form>
                  <form action={move(i, 1)}>
                    <button
                      className={smallButton}
                      disabled={i === sections.length - 1}
                      aria-label={`Move ${name} down`}
                    >
                      ↓
                    </button>
                  </form>
                  <ModalButton
                    label="Edit"
                    title="Edit section"
                    description={name}
                    className={smallButton}
                    size="lg"
                  >
                    <SectionForm
                      pageSlug={pageSlug}
                      section={s}
                      types={types}
                    />
                  </ModalButton>
                  <form action={after(toggleSection.bind(null, s.id))}>
                    <button className={smallButton}>
                      {s.is_active ? "Hide" : "Show"}
                    </button>
                  </form>
                  <ConfirmButton
                    action={after(deleteSection.bind(null, s.id))}
                    message="Remove this section?"
                    className={dangerButton}
                  >
                    Remove
                  </ConfirmButton>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <EmptyState
          icon="🧱"
          title="No sections yet"
          hint="Add the first block: a hero, features, a call to action…"
          action={add}
        />
      )}
    </section>
  );
}

function SectionForm({
  pageSlug,
  section,
  types,
}: {
  pageSlug: string;
  section: Item | null;
  types: Record<string, string>;
}) {
  const after = useAfterAction();
  const [state, action, pending] = useActionState(
    after(saveSection.bind(null, pageSlug, section?.id ?? null)),
    undefined,
  );
  useCloseOnSuccess(state);
  const close = useModalClose();
  const v = state?.values;
  const e = state?.errors;
  const val = (k: keyof Section) => {
    if (v) return v[k] ?? "";
    const x = section?.[k];
    if (x === null || x === undefined) return "";
    return typeof x === "object" ? JSON.stringify(x, null, 2) : String(x);
  };
  const text = (k: keyof Section, label: string, maxLength: number) => (
    <Field label={label} error={e?.[k]}>
      <input
        key={`${k}${v?.[k] ?? ""}`}
        name={k}
        maxLength={maxLength}
        defaultValue={val(k)}
        className={inputClass}
      />
    </Field>
  );
  return (
    <form action={action} className="grid gap-3 [&>*]:min-w-0 sm:grid-cols-2">
      <Field label="Type" error={e?.type}>
        <Select
          key={`t${v?.type ?? ""}`}
          name="type"
          defaultValue={val("type") || "hero"}
          className={inputClass}
        >
          {Object.entries(types).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      {text("key", "Key", 60)}
      {text("eyebrow", "Eyebrow", 160)}
      {text("heading", "Heading", 255)}
      <div className="sm:col-span-2">
        {text("subheading", "Subheading", 500)}
      </div>
      <div className="sm:col-span-2">
        <Field label="Body" error={e?.body}>
          <CountedTextarea
            key={`b${v?.body ?? ""}`}
            name="body"
            maxLength={L.body}
            defaultValue={val("body")}
            rows={4}
            className={inputClass}
          />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="Image" error={e?.media_url ?? e?.media_file}>
          <span className="flex flex-wrap items-center gap-3">
            {section?.media_src && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={section.media_src}
                alt=""
                className="size-14 rounded-lg object-cover ring-1 ring-line"
              />
            )}
            <input
              name="media_url"
              maxLength={L.urlShort}
              defaultValue={val("media_url")}
              placeholder="Image URL (blank keeps the current one)"
              className={`${inputClass} min-w-0 flex-1`}
            />
            <input
              name="media_file"
              type="file"
              accept={FILE.image.accept}
              onChange={checkImage(FILE.image)}
              className="w-full text-sm"
            />
          </span>
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field
          label="Data (JSON)"
          error={e?.data}
          hint="Block-specific items, e.g. stats or CTA links. Invalid JSON is dropped."
        >
          <CountedTextarea
            key={`d${v?.data ?? ""}`}
            name="data"
            maxLength={L.body}
            defaultValue={val("data")}
            rows={4}
            className={`${inputClass} font-mono text-xs`}
          />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm text-ink-2">
        <input type="hidden" name="is_active" value="0" />
        <input
          type="checkbox"
          name="is_active"
          value="1"
          defaultChecked={section ? section.is_active : true}
        />{" "}
        Visible
      </label>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4 sm:col-span-2">
        {state?.ok === false && <FormMessage state={state} />}
        <button
          type="button"
          onClick={() => close?.()}
          className={secondaryButtonClass}
        >
          Cancel
        </button>
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Saving…" : section ? "Save section" : "Add section"}
        </button>
      </div>
    </form>
  );
}
