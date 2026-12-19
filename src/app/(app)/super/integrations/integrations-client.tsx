"use client";

import { UiIcon } from "@/components/ui-icon";
import Link from "next/link";
import { PageHero, StatusPill } from "@/components/kit";
import { ProgressRing } from "@/components/charts/ProgressRing";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { useBrowserData } from "@/lib/use-browser-data";
import type { IntegrationItem, MailSettings } from "@/lib/super-api";
import { INTEGRATIONS, PROVIDERS } from "@/lib/integrations-spec";
import { IntegrationCard } from "./integration-card";

type Tile = {
  key: string;
  icon: string;
  name: string;
  ok: boolean;
  status: string;
  powers: string;
  href: string;
  cta: string;
};

/** 2026-11-30: loaded and saved in the browser (not in legacy). */
export function IntegrationsClient() {
  const {
    data: items,
    gate,
    reload,
  } = usePageData<Record<string, IntegrationItem>>(
    "/super/integrations",
    {},
    "the integrations",
  );
  const mailReq = useBrowserData<MailSettings>("/super/mail-settings");
  if (gate || !items || mailReq.loading) return gate ?? <PageSkeleton />;
  const mail = mailReq.data; // a failed mail request leaves the tile as "not saved", as before
  const mailOk =
    !!mail &&
    mail.source !== "none" &&
    (mail.mailer === "smtp" || mail.mailer === "ses");
  // not in legacy (2026-12-06): the card names the active provider
  const mailName = !mailOk
    ? "Email (SMTP or Amazon SES)"
    : mail.mailer === "ses"
      ? "Email · Amazon SES"
      : "Email · SMTP";
  const tiles: Tile[] = [
    {
      key: "email",
      icon: "✉️",
      name: mailName,
      ok: mailOk,
      status: mailOk
        ? "Configured"
        : mail?.source === "none"
          ? "Not saved"
          : `${mail?.mailer ?? "log"} mailer`,
      powers: "Password resets and invoice emails",
      href: "/app/system/email",
      cta: mailOk ? "Manage" : "Set up",
    },
    ...PROVIDERS.map((p) => ({
      key: p,
      icon: INTEGRATIONS[p].meta.icon,
      name: INTEGRATIONS[p].title,
      ok: !!items[p]?.configured,
      status: items[p]?.configured ? "Configured" : "Not configured",
      powers: INTEGRATIONS[p].meta.powers.join(", "),
      href: `#int-${p}`,
      cta: items[p]?.configured ? "Manage" : "Set up",
    })),
  ];
  const ready = tiles.filter((t) => t.ok).length;
  const updated = PROVIDERS.map((p) => items[p]?.updated_at)
    .filter((d): d is string => !!d)
    .sort()
    .at(-1);
  const next = tiles.find((t) => !t.ok);

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Platform"
        icon="🔌"
        title="Integrations"
        subtitle="Connect the outside services Bodhira relies on. Each card shows what it powers, what happens until it is set up, and a test to confirm it works."
        stats={[
          {
            label: "Connected",
            value: `${ready}/${tiles.length}`,
            hint:
              ready === tiles.length
                ? "everything is set up"
                : `${tiles.length - ready} still to set up`,
          },
          {
            label: "Next to set up",
            value: next ? next.name.replace(/ \(.*\)$/, "") : "—",
            hint: next ? next.powers : "nothing left",
          },
          {
            label: "Last change",
            value: updated
              ? new Date(updated).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  timeZone: "Asia/Kolkata",
                })
              : "—",
            hint: updated ? "provider settings saved" : "never updated",
          },
        ]}
        aside={
          <ProgressRing
            value={Math.round((ready / tiles.length) * 100)}
            label="Connected"
            size={76}
            color={ready === tiles.length ? "var(--success)" : "var(--warning)"}
          />
        }
      />

      <nav
        aria-label="Providers"
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5 [&>*]:min-w-0"
      >
        {tiles.map((t) => {
          const inner = (
            <>
              <div className="flex items-start justify-between gap-2">
                <span
                  aria-hidden
                  className={`grid size-10 place-items-center rounded-xl text-ink-2 ring-1 ring-inset ${t.ok ? "bg-success/10 ring-success/20" : "bg-page ring-line"}`}
                >
                  <UiIcon icon={t.icon} className="size-[18px]" />
                </span>
                <StatusPill tone={t.ok ? "success" : "warning"}>
                  {t.status}
                </StatusPill>
              </div>
              <p className="mt-3 truncate text-sm font-semibold text-ink">
                {t.name}
              </p>
              <p className="mt-0.5 line-clamp-2 min-h-8 text-xs text-ink-3">
                {t.powers}
              </p>
              <p
                className={`mt-3 text-xs font-semibold ${t.ok ? "text-ink-2" : "text-brand"} group-hover:underline`}
              >
                {t.cta} →
              </p>
            </>
          );
          const cls =
            "group block rounded-2xl bg-card p-4 shadow-card ring-1 ring-line transition hover:-translate-y-0.5 hover:shadow-lg";
          return t.href.startsWith("#") ? (
            <a key={t.key} href={t.href} className={cls}>
              {inner}
            </a>
          ) : (
            <Link key={t.key} href={t.href} className={cls}>
              {inner}
            </Link>
          );
        })}
      </nav>

      {PROVIDERS.map((p) => (
        <IntegrationCard
          key={p}
          provider={p}
          spec={INTEGRATIONS[p]}
          item={items[p]}
          onSaved={() => void reload()}
        />
      ))}

      <p className="text-center text-xs text-ink-3">
        Email has its own page with a test email:{" "}
        <Link
          href="/app/system/email"
          className="font-medium text-brand hover:underline"
        >
          Mail settings
        </Link>
        . Live status of every service is on{" "}
        <Link
          href="/app/system/health"
          className="font-medium text-brand hover:underline"
        >
          System health
        </Link>
        .
      </p>
    </div>
  );
}
