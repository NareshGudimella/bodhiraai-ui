"use client";

import Link from "next/link";
import { PageHero, Panel, heroSecondary } from "@/components/kit";
import { useState } from "react";
import { usePageData } from "@/components/browser-page";
import { FormMessage } from "@/components/form";
import type { MailSettings } from "@/lib/super-api";
import { MailSettingsPanel, TestMailForm } from "./mail-settings-form";

/** 2026-11-30: loaded and saved in the browser (not in legacy). */
export function MailSettingsClient() {
  const {
    data: s,
    gate,
    reload,
  } = usePageData<MailSettings>(
    "/super/mail-settings",
    {},
    "the mail settings",
  );
  const [notice, setNotice] = useState(false);
  if (gate || !s) return gate;
  const saved = s.source !== "none";
  return (
    <div className="max-w-5xl space-y-6">
      <PageHero
        eyebrow="Platform"
        title="Email (SMTP or Amazon SES)"
        subtitle="Outgoing email for password resets and invoices."
        icon="✉️"
        chips={[
          {
            label: saved ? "Saved" : "Not saved",
            tone: saved ? "success" : "warning",
          },
          {
            label:
              s.mailer === "log"
                ? "Log mailer (development)"
                : s.mailer === "ses"
                  ? "Amazon SES"
                  : "SMTP",
            tone: s.mailer === "log" ? "warning" : "outline",
          },
        ]}
        details={[
          s.mailer === "ses"
            ? ["Region", s.region || "Not set"]
            : [
                "Server",
                s.host ? `${s.host}${s.port ? `:${s.port}` : ""}` : "Not set",
              ],
          [
            "Sends as",
            s.from_name
              ? `${s.from_name} <${s.from_address}>`
              : s.from_address || "Not set",
          ],
          [
            "Updated",
            s.updated_at
              ? new Date(s.updated_at).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                })
              : "Never",
          ],
        ]}
        actions={
          <Link href="/app/system/integrations" className={heroSecondary}>
            Integrations
          </Link>
        }
      />
      {notice && (
        <FormMessage state={{ ok: true, message: "Mail settings saved." }} />
      )}
      {s.source === "none" && (
        <p
          role="status"
          className="rounded-xl bg-warning-light px-4 py-3 text-sm text-warning ring-1 ring-inset ring-warning/25"
        >
          Nothing is saved yet, so no email is sent in production. Save SMTP or
          Amazon SES settings below to turn email on.
        </p>
      )}
      <div className="grid items-start gap-6 [&>*]:min-w-0 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <MailSettingsPanel
          key={s.updated_at ?? "new"}
          startEditing={!saved}
          initial={{
            mailer: s.mailer,
            host: s.host ?? "",
            port: s.port == null ? "" : String(s.port),
            encryption: s.encryption ?? "none",
            username: s.username ?? "",
            region: s.region ?? "",
            access_key_id: s.access_key_id ?? "",
            config_set: s.config_set ?? "",
            from_address: s.from_address,
            from_name: s.from_name ?? "",
          }}
          passwordSet={s.password_set}
          secretSet={s.secret_set}
          onSaved={() => {
            setNotice(true);
            void reload();
          }}
        />
        <Panel
          title="Send a test email"
          subtitle="Uses the saved settings (save your changes first)."
        >
          <TestMailForm />
        </Panel>
      </div>
    </div>
  );
}
