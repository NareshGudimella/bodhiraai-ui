"use client";

import { useActionState, useEffect, useState, type FormEvent } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { inkOn, type BrandTheme } from "@/lib/brand-theme";
import { BrowserApiError, browserApi } from "@/lib/browser-api";
import { uploadBrandingLogo } from "@/lib/branding-actions";
import { FILE } from "@/lib/input-limits";
import { appLinkFor } from "@/lib/get-app";
import { checkImage } from "@/lib/shrink-image";
import { useBrowserData } from "@/lib/use-browser-data";

type Data = {
  enabled: boolean;
  name: string;
  logo: string | null;
  colours: "logo" | "custom";
  primary: string | null;
  brand: string | null;
  theme: BrandTheme;
};

/**
 * not in legacy (2026-12-05): Settings → Branding (institution admin): the name, logo and colours the
 * school's people see instead of Bodhira's, and the school's own sign-in link.
 */
export function BrandingPanel({ slug, schoolName }: { slug?: string; schoolName: string }) {
  const branding = useBrowserData<Data>("/admin/branding");
  if (branding.error && !branding.data) return <p role="alert" className="text-sm text-danger">{branding.error.message}</p>;
  if (!branding.data) return <div className="h-40 animate-pulse rounded-xl bg-page" aria-busy="true" />;
  return <Form data={branding.data} slug={slug} schoolName={schoolName} reload={() => void branding.reload()} />;
}

function Form({ data, slug, schoolName, reload }: { data: Data; slug?: string; schoolName: string; reload: () => void }) {
  const [enabled, setEnabled] = useState(data.enabled);
  const [name, setName] = useState(data.name === schoolName ? "" : data.name);
  const [colours, setColours] = useState(data.colours);
  const [primary, setPrimary] = useState(data.primary ?? data.theme.primary);
  const [brand, setBrand] = useState(data.brand ?? data.theme.brand);
  const [saved, setSaved] = useState<{ ok: boolean; message: string; errors?: Record<string, string[]> } | null>(null);
  const [saving, setSaving] = useState(false);
  const [upload, uploadAction, uploading] = useActionState(uploadBrandingLogo, undefined);
  useEffect(() => {
    if (upload?.ok) reload();
  }, [upload, reload]);

  const shown = colours === "custom" ? { primary, brand } : { primary: data.theme.primary, brand: data.theme.brand };
  const link = slug && typeof window !== "undefined" ? `${window.location.origin}/login/${slug}` : null;
  const err = saved?.errors ?? {};

  async function save(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await browserApi("/admin/branding", {
        method: "PUT",
        body: { enabled, name, colours, ...(colours === "custom" && { primary, brand }) },
      });
      setSaved({ ok: true, message: res.message ?? "Branding saved." });
      reload();
    } catch (x) {
      setSaved({ ok: false, message: x instanceof BrowserApiError ? x.message : "Could not save.", errors: x instanceof BrowserApiError ? x.errors : undefined });
    } finally {
      setSaving(false);
    }
  }

  async function removeLogo() {
    try {
      await browserApi("/admin/branding/logo", { method: "DELETE" });
      reload();
    } catch (x) {
      setSaved({ ok: false, message: x instanceof BrowserApiError ? x.message : "Could not remove the logo." });
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
      <div className="space-y-6">
        <form onSubmit={save} className="space-y-5">
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" role="switch" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="mt-0.5 size-5 accent-(--primary-dark)" />
            <span>
              <span className="block font-medium text-ink">Show my institution&apos;s branding to everyone in it</span>
              <span className="block text-xs text-ink-3">
                Your students, teachers, parents and admins see your name, logo and colours instead of Bodhira&apos;s. Bodhira staff and other institutions are not affected.
              </span>
            </span>
          </label>

          <Field label="Display name" error={err.name} hint={`Up to 60 characters. Leave empty to use “${schoolName}”.`}>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder={schoolName} className={inputClass} />
          </Field>

          <fieldset className="space-y-3">
            <legend className="mb-1 text-sm font-medium text-ink">Colours</legend>
            {(
              [
                ["logo", "From the logo", "Picked automatically from your logo's colours."],
                ["custom", "Custom", "Choose the two colours yourself."],
              ] as const
            ).map(([v, label, hint]) => (
              <label key={v} className="flex items-start gap-2.5 text-sm">
                <input type="radio" name="colours" checked={colours === v} onChange={() => setColours(v)} className="mt-1 accent-(--primary-dark)" />
                <span>
                  <span className="block font-medium text-ink">{label}</span>
                  <span className="block text-xs text-ink-3">{hint}</span>
                </span>
              </label>
            ))}
            {colours === "custom" && (
              <div className="grid gap-4 pl-6 sm:grid-cols-2">
                <Field label="Primary colour" error={err.primary} hint="Buttons, highlights and accents.">
                  <input type="color" value={primary} onChange={(e) => setPrimary(e.target.value)} className="block h-10 w-full cursor-pointer rounded-lg border border-line bg-card p-1" />
                </Field>
                <Field label="Brand colour" error={err.brand} hint="Sidebar and header areas.">
                  <input type="color" value={brand} onChange={(e) => setBrand(e.target.value)} className="block h-10 w-full cursor-pointer rounded-lg border border-line bg-card p-1" />
                </Field>
              </div>
            )}
          </fieldset>

          <div className="flex flex-wrap items-center gap-3">
            <button disabled={saving} className={buttonClass}>
              {saving ? "Saving…" : "Save branding"}
            </button>
            {saved && <FormMessage state={{ ok: saved.ok, message: saved.message }} />}
          </div>
        </form>

        <div className="border-t border-line pt-5">
          <form action={uploadAction} className="space-y-3">
            <Field label="Logo" error={upload?.errors?.logo} hint="PNG, JPG or WebP, up to 5 MB. A square image works best.">
              <input
                name="logo"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={checkImage(FILE.logo)}
                className="block w-full text-sm text-ink-2 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-primary-light file:px-3 file:py-2 file:text-sm file:font-medium file:text-brand"
              />
            </Field>
            <div className="flex flex-wrap items-center gap-2">
              <button disabled={uploading} className={secondaryButtonClass}>
                {uploading ? "Uploading…" : data.logo ? "Replace logo" : "Upload logo"}
              </button>
              {data.logo && (
                <button type="button" onClick={() => void removeLogo()} className="rounded-lg px-3 py-2 text-sm font-medium text-danger ring-1 ring-inset ring-danger/30 transition hover:bg-danger-light">
                  Remove logo
                </button>
              )}
              {upload && !upload.ok && !upload.errors?.logo && <FormMessage state={upload} />}
            </div>
          </form>
        </div>

        {enabled && data.enabled && link && (
          <div className="space-y-5 border-t border-line pt-5">
            <CopyLink title="Your students' sign-in page" hint="Share this link with your students and put it on your school website. It shows your name and logo." label="Sign-in link" link={link} />
            {/* not in legacy (2026-12-05): the install link; phones go to their store, others see your branded download page. */}
            <CopyLink title="Your app link" hint="Send this to students and parents: Android and iPhone go to the store, other devices see your download page." label="App link" link={appLinkFor(link)} />
          </div>
        )}
      </div>

      <Preview name={name || schoolName} logo={data.logo} {...shown} />
    </div>
  );
}

function CopyLink({ title, hint, label, link }: { title: string; hint: string; label: string; link: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <p className="text-sm font-medium text-ink">{title}</p>
      <p className="mt-0.5 text-xs text-ink-3">{hint}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <input readOnly value={link} aria-label={label} onFocus={(e) => e.currentTarget.select()} className={`${inputClass} min-w-0 flex-1 font-mono text-xs`} />
        <button
          type="button"
          onClick={() => void navigator.clipboard.writeText(link).then(() => (setCopied(true), setTimeout(() => setCopied(false), 2000)))}
          className={secondaryButtonClass}
        >
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
    </div>
  );
}

/** A mini student sidebar and button in the chosen colours. */
function Preview({ name, logo, primary, brand }: { name: string; logo: string | null; primary: string; brand: string }) {
  const on = inkOn(brand);
  return (
    <div aria-label="Preview" className="self-start overflow-hidden rounded-xl ring-1 ring-line">
      <p className="bg-page px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-3">Preview</p>
      <div className="flex h-52">
        <div className="w-32 space-y-3 p-3" style={{ background: brand, color: on }}>
          <div className="flex items-center gap-2">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element -- signed, short-lived link
              <img src={logo} alt="" className="size-7 shrink-0 rounded-md bg-white object-contain p-0.5" />
            ) : (
              <span className="grid size-7 shrink-0 place-items-center rounded-md text-xs font-bold" style={{ background: primary, color: inkOn(primary) }}>
                {name.charAt(0).toUpperCase()}
              </span>
            )}
            <span className="truncate text-xs font-semibold">{name}</span>
          </div>
          {["Dashboard", "Subjects", "Tests"].map((l, i) => (
            <p key={l} className="rounded-md px-2 py-1 text-[11px]" style={i === 0 ? { background: `color-mix(in srgb, ${on} 16%, transparent)` } : { opacity: 0.8 }}>
              {l}
            </p>
          ))}
        </div>
        <div className="flex flex-1 flex-col justify-center gap-2 bg-card p-3">
          <p className="text-xs font-semibold text-ink">Welcome back</p>
          <span className="w-fit rounded-md px-3 py-1.5 text-[11px] font-semibold" style={{ background: brand, color: on }}>
            Continue
          </span>
          <span className="w-fit rounded-md px-3 py-1.5 text-[11px] font-semibold" style={{ background: primary, color: inkOn(primary) }}>
            Start test
          </span>
        </div>
      </div>
    </div>
  );
}
