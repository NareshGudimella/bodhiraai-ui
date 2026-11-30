"use client";

import { useActionState, useEffect, useState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { useCloseOnSuccess, useModalClose } from "@/components/kit-dialog";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { addSyllabusChapter, addSyllabusSubject } from "@/lib/super-actions";
import { L } from "@/lib/input-limits";
import { CountedTextarea } from "@/components/counted-textarea";

const ICONS = [
  "📘",
  "🔢",
  "🧪",
  "⚛️",
  "🧬",
  "🌍",
  "🏛️",
  "📖",
  "✍️",
  "💻",
  "🎨",
  "🎵",
];
const COLOURS = [
  "#C49560",
  "#7C3AED",
  "#15803D",
  "#B45309",
  "#BE185D",
  "#1D4ED8",
  "#0F766E",
  "#DC2626",
];

/** Cancel (inside a ModalButton) and submit. */
function Actions({ pending, label }: { pending: boolean; label: string }) {
  const close = useModalClose();
  return (
    <div className="flex justify-end gap-2 border-t border-line pt-4">
      {close && (
        <button type="button" onClick={close} className={secondaryButtonClass}>
          Cancel
        </button>
      )}
      <button disabled={pending} className={buttonClass}>
        {pending ? "Adding…" : label}
      </button>
    </div>
  );
}

/** Preset chips that fill the text input next to them; the input is what is sent. */
function Presets({
  values,
  value,
  onPick,
  label,
  swatch,
}: {
  values: string[];
  value: string;
  onPick: (v: string) => void;
  label: string;
  swatch?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="mt-2 flex flex-wrap gap-1.5"
    >
      {values.map((v) => (
        <button
          key={v}
          type="button"
          aria-label={swatch ? v : undefined}
          aria-pressed={value.toLowerCase() === v.toLowerCase()}
          onClick={() => onPick(v)}
          className={`grid size-8 place-items-center rounded-lg ring-1 ring-inset transition aria-pressed:ring-2 aria-pressed:ring-brand ${swatch ? "ring-black/10" : "bg-page text-base ring-line hover:bg-primary-light"}`}
          style={swatch ? { background: v } : undefined}
        >
          {swatch ? null : v}
        </button>
      ))}
    </div>
  );
}

/** Opens in a ModalButton; closes once added. */
export function SubjectForm({
  syllabusId,
  onDone,
}: {
  syllabusId: number;
  onDone?: () => void;
}) {
  const [state, action, pending] = useActionState(
    addSyllabusSubject.bind(null, syllabusId),
    undefined,
  );
  useCloseOnSuccess(state);
  // 2026-11-30: the page loads in the browser, so it reloads itself after the Server Action.
  useEffect(() => {
    if (state?.ok) onDone?.();
  }, [state, onDone]);
  const e = state?.errors ?? {};
  const v = state?.ok === false ? (state.values ?? {}) : {};
  return (
    <SubjectFields
      key={JSON.stringify(state ?? null)}
      action={action}
      pending={pending}
      state={state}
      e={e}
      v={v}
    />
  );
}

function SubjectFields({
  action,
  pending,
  state,
  e,
  v,
}: {
  action: (f: FormData) => void;
  pending: boolean;
  state: Parameters<typeof FormMessage>[0]["state"];
  e: Record<string, string[] | undefined>;
  v: Record<string, string | undefined>;
}) {
  const [icon, setIcon] = useState(v.icon ?? "📘");
  const [color, setColor] = useState(v.color ?? "#C49560");
  const hex = /^#[0-9a-f]{6}$/i.test(color) ? color : "#C49560";
  return (
    <form action={action} className="@container space-y-4">
      <div className="flex items-end gap-3">
        <span
          aria-hidden
          className="grid size-[42px] shrink-0 place-items-center rounded-xl text-xl"
          style={{ background: `color-mix(in srgb, ${hex} 16%, transparent)` }}
        >
          {icon || "📘"}
        </span>
        <div className="flex-1">
          <Field label="Name" error={e.name}>
            <input
              name="name"
              required
              maxLength={L.name}
              defaultValue={v.name}
              placeholder="e.g. Mathematics"
              className={inputClass}
            />
          </Field>
        </div>
      </div>
      <div className="grid gap-4 @md:grid-cols-2">
        <div>
          <Field label="Icon" error={e.icon}>
            <input
              name="icon"
              maxLength={8}
              value={icon}
              onChange={(ev) => setIcon(ev.target.value)}
              className={inputClass}
            />
          </Field>
          <Presets
            values={ICONS}
            value={icon}
            onPick={setIcon}
            label="Icon presets"
          />
        </div>
        <div>
          <Field label="Colour" error={e.color}>
            <span className="flex gap-2">
              <input
                type="color"
                value={hex}
                onChange={(ev) => setColor(ev.target.value.toUpperCase())}
                aria-label="Pick a colour"
                className="h-[42px] w-12 shrink-0 cursor-pointer rounded-lg border border-line bg-card p-1"
              />
              <input
                name="color"
                maxLength={20}
                value={color}
                onChange={(ev) => setColor(ev.target.value)}
                className={inputClass}
              />
            </span>
          </Field>
          <Presets
            values={COLOURS}
            value={color}
            onPick={setColor}
            label="Colour presets"
            swatch
          />
        </div>
      </div>
      <Field label="Description" error={e.description}>
        <CountedTextarea
          name="description"
          rows={2}
          maxLength={L.description}
          defaultValue={v.description}
          className={inputClass}
        />
      </Field>
      <FormMessage state={state} />
      <Actions pending={pending} label="Add subject" />
    </form>
  );
}

/** Opens in a ModalButton; closes once added. */
export function SyllabusChapterForm({
  syllabusId,
  subjectId,
  onDone,
}: {
  syllabusId: number;
  subjectId: number;
  onDone?: () => void;
}) {
  const [state, action, pending] = useActionState(
    addSyllabusChapter.bind(null, syllabusId, subjectId),
    undefined,
  );
  useCloseOnSuccess(state);
  useEffect(() => {
    if (state?.ok) onDone?.();
  }, [state, onDone]);
  const e = state?.errors ?? {};
  const v = state?.ok === false ? (state.values ?? {}) : {};
  return (
    <form
      action={action}
      className="space-y-3"
      key={JSON.stringify(state ?? null)}
    >
      <Field label="Title" error={e.title}>
        <input
          name="title"
          required
          maxLength={L.title}
          defaultValue={v.title}
          className={inputClass}
        />
      </Field>
      <Field label="Description" error={e.description}>
        <CountedTextarea
          name="description"
          rows={2}
          maxLength={L.description}
          defaultValue={v.description}
          className={inputClass}
        />
      </Field>
      <FormMessage state={state} />
      <Actions pending={pending} label="Add chapter" />
    </form>
  );
}
