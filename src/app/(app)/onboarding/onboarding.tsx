"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AppearancePicker } from "@/components/account/appearance-picker";
import { ProfileForm } from "@/components/account/settings-forms";
import { PageSkeleton } from "@/components/browser-page";
import { Field, FormMessage, inputClass } from "@/components/form";
import { Panel } from "@/components/kit";
import { BrowserApiError, browserApi } from "@/lib/browser-api";
import { useBranding } from "@/lib/branding";
import type { User } from "@/lib/dal";
import { L, PHONE_HINT, digitsOnly, emailProps, phoneProps } from "@/lib/input-limits";
import { mediaUrlBrowser } from "@/lib/media-browser";
import { homeFor } from "@/lib/roles";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { useBrowserData } from "@/lib/use-browser-data";
import { Relation } from "../admin/people/link-form";

type ParentRequest = { name: string; phone: string | null; email: string | null; relation: string | null };
type Data = {
  locale: string | null;
  parents: { name: string; relation: string | null; phone_masked: string | null; email_masked: string | null }[];
  parent_request: ParentRequest | null;
};

const STEPS = ["Profile", "Language & appearance", "Parent contact"];
const LANGUAGES: [string, string][] = [
  ["en", "English"],
  ["hi", "हिन्दी"],
  ["te", "తెలుగు"],
];

/** The 3-step wizard; the step is in the URL (`?step=2`) so the language switch, which reloads the page, comes back to it. */
export function Onboarding() {
  const router = useRouter();
  const sp = useSearchParams();
  const [step, setStep] = useState(() => Math.min(3, Math.max(1, Number(sp.get("step")) || 1)));
  // Not router.replace: the profile save's refresh() would undo it. The URL is for the language switch, which reloads and comes back here.
  const go = useCallback((n: number) => {
    setStep(n);
    window.history.replaceState(null, "", `/app/onboarding?step=${n}`);
  }, []);
  const me = useBrowserData<User>("/auth/me");
  const info = useBrowserData<Data>("/me/onboarding");
  const user = me.data;
  useBranding(user?.school?.branding); // not in legacy (2026-12-05): the school's white-label look
  const away = !!user && (user.role !== "student" || !user.onboarding_required);
  useEffect(() => {
    if (user && away) router.replace(homeFor(user.role));
  }, [user, away, router]);
  if (!user || away || !info.data) {
    if (info.error || me.error) return <p role="alert" className="text-sm text-danger">{(me.error ?? info.error)?.message}</p>;
    return <PageSkeleton label="Loading" />;
  }
  const data = info.data;
  return (
    <>
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-3">Welcome to Bodhira</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">Finish setting up, {user.name.split(" ")[0]}</h1>
      </header>
      <ol className="flex items-center gap-2 text-sm" aria-label="Steps">
        {STEPS.map((label, i) => (
          <li key={label} aria-current={i + 1 === step ? "step" : undefined} className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className={`h-1.5 rounded-full ${i + 1 <= step ? "bg-primary-dark" : "bg-line"}`} />
            <span className={`truncate text-xs ${i + 1 === step ? "font-semibold text-ink" : "text-ink-3"}`}>
              {i + 1}. {label}
            </span>
          </li>
        ))}
      </ol>

      {step === 1 && (
        <Panel title="Confirm your profile" subtitle="Check your name, date of birth and gender. A photo is optional.">
          <ProfileForm
            user={{ ...user, avatar: mediaUrlBrowser(user.avatar) }}
            onSaved={() => (void me.reload(), go(2))}
          />
          <div className="mt-3 text-right">
            <button type="button" onClick={() => go(2)} className={secondaryButtonClass}>
              Looks right, continue →
            </button>
          </div>
        </Panel>
      )}

      {step === 2 && (
        <Panel title="Language & appearance" subtitle="You can change these any time in Settings.">
          <div className="space-y-6">
            <div>
              <p className="mb-2.5 text-xs font-semibold text-ink">Language</p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Language">
                {/* A plain link: /locale/<code> switches and comes back here (not <Link>: prefetch would switch). */}
                {LANGUAGES.map(([code, label]) => (
                  <a
                    key={code}
                    href={`/locale/${code}`}
                    aria-current={(data.locale ?? "en") === code ? "true" : undefined}
                    className={`rounded-lg px-4 py-2 text-sm font-medium ring-1 ring-line transition hover:bg-primary-light aria-[current=true]:bg-primary-light aria-[current=true]:ring-2 aria-[current=true]:ring-primary`}
                  >
                    {label}
                  </a>
                ))}
              </div>
            </div>
            <AppearancePicker />
          </div>
          <Nav back={() => go(1)} next={() => go(3)} />
        </Panel>
      )}

      {step === 3 && <ParentStep data={data} onSaved={() => void info.reload()} back={() => go(2)} />}
    </>
  );
}

function Nav({ back, next }: { back: () => void; next: () => void }) {
  return (
    <div className="mt-6 flex justify-between gap-2 border-t border-line pt-4">
      <button type="button" onClick={back} className={secondaryButtonClass}>
        ← Back
      </button>
      <button type="button" onClick={next} className={buttonClass}>
        Continue →
      </button>
    </div>
  );
}

function ParentStep({ data, onSaved, back }: { data: Data; onSaved: () => void; back: () => void }) {
  const router = useRouter();
  const [state, setState] = useState<{ ok?: boolean; message?: string; errors?: Record<string, string[]> }>();
  const [pending, setPending] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const req = data.parent_request;
  const e = state?.errors ?? {};

  const save = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    const form = new FormData(ev.currentTarget);
    setPending(true);
    try {
      await browserApi("/me/onboarding/parent", {
        body: Object.fromEntries(["name", "phone", "email", "relation"].map((k) => [k, String(form.get(k) ?? "").trim() || undefined])),
      });
      setState({ ok: true, message: "Saved. Your school will see this parent contact." });
      onSaved();
    } catch (err) {
      setState(
        err instanceof BrowserApiError
          ? { ok: false, message: err.message, errors: err.errors }
          : { ok: false, message: "Something went wrong. Try again." },
      );
    } finally {
      setPending(false);
    }
  };
  const finish = async () => {
    setFinishing(true);
    setError(null);
    try {
      await browserApi("/me/onboarding/complete", { method: "POST", body: {} });
      router.replace("/app/dashboard");
    } catch (err) {
      setError(err instanceof BrowserApiError ? err.message : "Something went wrong. Try again.");
      setFinishing(false);
    }
  };

  return (
    <Panel
      title="Parent contact"
      subtitle={data.parents.length ? "These parents are linked to your account." : "Add a parent or guardian so your school can link them to you."}
    >
      {data.parents.length > 0 ? (
        <ul className="divide-y divide-line rounded-xl ring-1 ring-line">
          {data.parents.map((p, i) => (
            <li key={i} className="px-4 py-3 text-sm">
              <p className="font-medium text-ink">
                {p.name}
                {p.relation && <span className="font-normal capitalize text-ink-3"> · {p.relation}</span>}
              </p>
              <p className="text-xs text-ink-3">{[p.phone_masked, p.email_masked].filter(Boolean).join(" · ")}</p>
            </li>
          ))}
        </ul>
      ) : (
        <form onSubmit={(ev) => void save(ev)} className="space-y-4">
          {req && (
            <p role="status" className="rounded-lg bg-success/10 px-3 py-2 text-sm text-success ring-1 ring-inset ring-success/25">
              You added {req.name}. Your school will link them. Save again to change it.
            </p>
          )}
          <Field label="Parent's name" error={e.name}>
            <input name="name" required maxLength={L.name} defaultValue={req?.name ?? ""} className={inputClass} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone" error={e.phone} hint={PHONE_HINT}>
              <input name="phone" {...phoneProps()} onInput={digitsOnly} defaultValue={req?.phone ?? ""} className={inputClass} />
            </Field>
            <Field label="Email" error={e.email} hint="Phone or email is needed.">
              <input name="email" {...emailProps(L.email)} defaultValue={req?.email ?? ""} className={inputClass} />
            </Field>
          </div>
          <Relation error={e.relation} defaultValue={req?.relation ?? ""} />
          {state?.ok === false && <FormMessage state={state} />}
          <button disabled={pending} className={secondaryButtonClass}>
            {pending ? "Saving…" : req ? "Save changes" : "Save parent contact"}
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-between gap-2 border-t border-line pt-4">
        <button type="button" onClick={back} className={secondaryButtonClass}>
          ← Back
        </button>
        <button type="button" disabled={finishing} onClick={() => void finish()} className={buttonClass}>
          {finishing ? "Finishing…" : "Go to my dashboard"}
        </button>
      </div>
    </Panel>
  );
}
