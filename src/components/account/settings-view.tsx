"use client";

import { useEffect, useState, type ReactNode } from "react";
import { forgetBranding } from "@/lib/branding";
import { PageHero } from "@/components/kit";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { useShell } from "@/components/client-shell";
import { sessionInfo } from "@/lib/browser-api";
import { useBrowserData } from "@/lib/use-browser-data";
import { mediaUrlBrowser } from "@/lib/media-browser";
import { ROLE_LABELS } from "@/lib/roles";
import { logout } from "@/lib/auth-actions";
import type { User } from "@/lib/dal";
import type { Session } from "@/lib/account-actions";
import type { adminApi } from "@/lib/admin-api";
import { AppearancePicker } from "./appearance-picker";
import { CopyLink } from "@/app/(app)/admin/people/invite";
import { appLinkFor } from "@/lib/get-app";
import { VerificationPanel } from "./verify-contact";
import { BrandingPanel } from "./branding-panel";
import { AvatarBadge, PasswordPanel, ProfilePanel } from "./settings-forms";
import { InstitutionContact, SessionsPanel } from "./settings-extra";
import Link from "next/link";

/** A titled settings section with an anchor for the side menu. */
function Section({
  id,
  icon,
  title,
  hint,
  children,
}: {
  id: string;
  icon: string;
  title: ReactNode;
  hint: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-6 rounded-2xl bg-card shadow-card ring-1 ring-line"
    >
      <header className="flex items-start gap-3 border-b border-line px-6 py-4">
        <span
          aria-hidden
          className="grid size-9 shrink-0 place-items-center rounded-lg bg-page text-base ring-1 ring-inset ring-line"
        >
          {icon}
        </span>
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="text-base font-semibold text-ink">
            {title}
          </h2>
          <p className="text-xs text-ink-3">{hint}</p>
        </div>
      </header>
      <div className="px-6 py-5">{children}</div>
    </section>
  );
}

const ucfirst = (v: string) => v.charAt(0).toUpperCase() + v.slice(1);

/**
 * Shared /<role>/settings page body (legacy AccountController / student settings).
 * not in legacy (2026-11-29): grouped side menu, signed-in sessions, and for institution
 * admins the institution's profile, contact details, plan limits and access policy.
 * 2026-11-30: loaded in the browser (not in legacy): the profile, sessions and institution come straight from the API.
 */
export function SettingsView() {
  const { t, reloadUser } = useShell();
  const me = usePageData<User>("/auth/me", {}, "your settings");
  const user = me.data;
  const isAdmin = user?.role === "admin";
  const sess = useBrowserData<Session[]>(user ? "/auth/sessions" : null);
  const sch = useBrowserData<Awaited<ReturnType<typeof adminApi.school>>>(
    isAdmin ? "/admin/school" : null,
  );
  // Viewing as someone else (login as): the look is not saved on their account.
  const [viewing, setViewing] = useState(false);
  useEffect(() => {
    void sessionInfo().then(
      (i) => setViewing(!!i.viewing_as),
      () => {},
    );
  }, []);
  if (me.gate || !user || (isAdmin && !sch.data && !sch.error))
    return me.gate ?? <PageSkeleton />;
  const sessions = sess.data;
  const school = sch.data;
  const avatar = mediaUrlBrowser(user.avatar);
  const role = user.role_label ?? ROLE_LABELS[user.role];
  const groups: [string, [string, string, string][]][] = [
    [
      "Your account",
      [
        ["profile", "👤", "Profile"],
        ["security", "🔐", "Password & sessions"],
        ["appearance", "🎨", t("Appearance")],
      ],
    ],
    ...(school
      ? [
          [
            "Institution",
            [
              ["institution", "🏫", "Institution profile"],
              ["branding", "🖌️", "Branding"],
              ["limits", "📊", "Plan & limits"],
              ["access", "🛡️", "Access & security"],
            ],
          ] as [string, [string, string, string][]],
        ]
      : []),
  ];
  const details: [string, ReactNode][] = [];
  if (user.email) details.push(["Email", user.email]);
  if (user.phone) details.push(["Phone", user.phone]);
  if (user.school) details.push(["Institution", user.school.name]);
  if (user.branch) details.push(["Branch", user.branch.name]);

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow={t("Settings")}
        title={user.name}
        subtitle={
          school
            ? "Your account, and how your institution is set up."
            : "Your profile, sign-in and how the app looks."
        }
        icon={
          <AvatarBadge
            name={user.name}
            src={avatar}
            className="size-full rounded-2xl text-3xl"
          />
        }
        chips={[
          { label: role, tone: "brand" },
          {
            label: user.status === "active" ? "Active account" : user.status,
            tone: user.status === "active" ? "success" : "warning",
          },
          ...(sessions
            ? [
                {
                  label: `${sessions.length} signed-in ${sessions.length === 1 ? "session" : "sessions"}`,
                  tone: "outline" as const,
                },
              ]
            : []),
        ]}
        details={details.length ? details : undefined}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[15rem_minmax(0,1fr)] [&>*]:min-w-0">
        <nav
          aria-label="Settings sections"
          className="rounded-2xl bg-card p-2 shadow-card ring-1 ring-line lg:sticky lg:top-20"
        >
          {groups.map(([group, items]) => (
            <div key={group} className="py-1">
              <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-3">
                {group}
              </p>
              <ul className="flex gap-1 overflow-x-auto lg:flex-col">
                {items.map(([id, icon, label]) => (
                  <li key={id} className="shrink-0">
                    <a
                      href={`#${id}`}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-2 transition hover:bg-primary-light hover:text-ink"
                    >
                      <span aria-hidden>{icon}</span>
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="space-y-6">
          <div id="profile" className="scroll-mt-20">
            <ProfilePanel
              onChanged={() => (void me.reload(), reloadUser())}
              user={{
                name: user.name,
                phone: user.phone,
                dob: user.dob,
                gender: user.gender,
                email: user.email,
                avatar,
              }}
            />
          </div>

          <VerificationPanel
            user={user}
            onChanged={() => (void me.reload(), reloadUser())}
          />

          <Section
            id="security"
            icon="🔐"
            title="Password & sessions"
            hint="Your password, and every place you're signed in."
          >
            <div className="divide-y divide-line">
              <div className="pb-5">
                <PasswordPanel />
              </div>
              <div className="pt-5">
                <p className="mb-3 text-sm font-medium text-ink">
                  Where you&apos;re signed in
                </p>
                {!sess.data && !sess.error ? (
                  <div
                    className="h-16 animate-pulse rounded-xl bg-page"
                    aria-busy="true"
                  />
                ) : sessions ? (
                  <SessionsPanel
                    sessions={sessions}
                    onChanged={() => void sess.reload()}
                  />
                ) : (
                  <div className="flex flex-wrap items-center gap-4">
                    <p className="min-w-0 flex-1 text-xs text-ink-3">
                      Signed in as{" "}
                      <b className="font-medium text-ink-2">
                        {user.email ?? user.phone ?? user.name}
                      </b>
                      .
                    </p>
                    <form action={logout} onSubmit={forgetBranding}>
                      <button className="rounded-lg px-3 py-1.5 text-sm font-medium text-danger ring-1 ring-inset ring-danger/30 transition hover:bg-danger-light">
                        Sign out
                      </button>
                    </form>
                  </div>
                )}
                <form
                  action={logout}
                  className="mt-4 border-t border-line pt-4 text-right"
                >
                  <button className="text-sm font-medium text-ink-2 hover:text-danger">
                    Sign out of this device
                  </button>
                </form>
              </div>
            </div>
          </Section>

          <Section
            id="appearance"
            icon="🎨"
            title={t("Appearance")}
            hint={t("Switches instantly and remembers your choice.")}
          >
            <AppearancePicker viewing={viewing} />
          </Section>

          {!isAdmin && user.school?.branding?.login_url && (
            <Section
              id="signin"
              icon="🔗"
              title="Your institution's sign-in page"
              hint="Where you sign in. Keep the link handy."
            >
              <CopyLink url={user.school.branding.login_url} label="Sign-in link" button="Copy link" />
            </Section>
          )}

          {/* not in legacy (2026-12-06): the install link, the institute's own when it has one. */}
          {!isAdmin && (
            <Section id="app" icon="📱" title="Get the mobile app" hint="Android and iPhone open the store; other devices see the download page.">
              <CopyLink url={new URL(appLinkFor(user.school?.branding?.login_url), window.location.origin).href} label="App link" button="Copy link" />
            </Section>
          )}

          {school && (
            <>
              <Section
                id="institution"
                icon="🏫"
                title="Institution profile"
                hint="How your institution appears on receipts, emails and to parents."
              >
                <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
                  <div className="rounded-xl bg-page p-4 ring-1 ring-line">
                    <div className="flex items-center gap-3">
                      {school.logo ? (
                        // eslint-disable-next-line @next/next/no-img-element -- signed, short-lived link: not for the image optimiser
                        <img
                          src={school.logo}
                          alt=""
                          className="size-12 rounded-xl bg-card object-contain ring-1 ring-line"
                        />
                      ) : (
                        <span
                          aria-hidden
                          className="grid size-12 place-items-center rounded-xl bg-brand text-lg font-semibold text-on-brand"
                        >
                          {school.name.charAt(0)}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold leading-snug text-ink">
                          {school.name}
                        </p>
                        <p className="font-mono text-xs text-ink-3">
                          {school.code ?? "No code"}
                        </p>
                      </div>
                    </div>
                    <dl className="mt-4 space-y-1.5 text-xs">
                      <div className="flex justify-between gap-2">
                        <dt className="text-ink-3">Status</dt>
                        <dd className="font-medium text-ink">
                          {ucfirst(school.status)}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-ink-3">Plan</dt>
                        <dd className="font-medium text-ink">
                          {ucfirst(school.plan)}
                        </dd>
                      </div>
                      {school.created_at && (
                        <div className="flex justify-between gap-2">
                          <dt className="text-ink-3">On Bodhira since</dt>
                          <dd className="text-ink">
                            {new Date(school.created_at).toLocaleDateString(
                              "en-IN",
                              {
                                month: "short",
                                year: "numeric",
                                timeZone: "Asia/Kolkata",
                              },
                            )}
                          </dd>
                        </div>
                      )}
                    </dl>
                    <p className="mt-4 text-[11px] leading-relaxed text-ink-3">
                      Name and code are managed by the Bodhira team. Ask them
                      to change these. Your logo is in Branding.
                    </p>
                  </div>
                  <div>
                    <p className="mb-3 text-sm font-medium text-ink">
                      Contact details
                    </p>
                    <InstitutionContact
                      school={school}
                      onSaved={() => void sch.reload()}
                    />
                  </div>
                </div>
              </Section>

              {/* not in legacy (2026-12-05): white-label name, logo and colours for the institution's students. */}
              <Section
                id="branding"
                icon="🖌️"
                title="Branding"
                hint="Your name, logo and colours for everyone in your institution, and your own sign-in page."
              >
                <BrandingPanel slug={user.school?.slug} schoolName={school.name} />
              </Section>

              <Section
                id="limits"
                icon="📊"
                title="Plan & limits"
                hint="Set by your plan. Upgrade or ask the Bodhira team to raise them."
              >
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {(
                    [
                      [
                        "Student seats",
                        school.max_students.toLocaleString("en-IN"),
                      ],
                      [
                        "Teacher seats",
                        school.max_teachers.toLocaleString("en-IN"),
                      ],
                      ["Branches", String(school.max_branches)],
                      [
                        "AI tutor / day",
                        school.ai_daily_token_limit
                          ? `${school.ai_daily_token_limit.toLocaleString("en-IN")} tokens`
                          : "Not limited",
                      ],
                    ] as const
                  ).map(([k, v]) => (
                    <div
                      key={k}
                      className="rounded-xl bg-page px-4 py-3 ring-1 ring-line"
                    >
                      <p className="text-xs text-ink-3">{k}</p>
                      <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
                        {v}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
                  <p className="text-ink-2">
                    {school.plan_expires_at ? (
                      <>
                        Plan renews{" "}
                        {new Date(school.plan_expires_at).toLocaleDateString(
                          "en-IN",
                          {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            timeZone: "Asia/Kolkata",
                          },
                        )}
                        .
                      </>
                    ) : (
                      "Your plan has no expiry date."
                    )}
                  </p>
                  <Link
                    href="/app/billing"
                    className="font-medium text-primary-dark hover:underline"
                  >
                    Plan & billing →
                  </Link>
                </div>
              </Section>

              <Section
                id="access"
                icon="🛡️"
                title="Access & security"
                hint="Who can do what in your institution."
              >
                <ul className="divide-y divide-line text-sm">
                  <li className="flex flex-wrap items-start justify-between gap-3 pb-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-ink">
                        Login as branch managers
                      </p>
                      <p className="mt-0.5 text-xs text-ink-3">
                        Lets institution admins open a branch manager&apos;s
                        account for up to an hour, to see and fix what they see.
                        Every use is recorded. Turned on or off by the Bodhira
                        team.
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${school.admin_login_as ? "bg-success/10 text-success ring-success/25" : "bg-page text-ink-3 ring-line"}`}
                    >
                      {school.admin_login_as ? "On" : "Off"}
                    </span>
                  </li>
                  <li className="flex flex-wrap items-start justify-between gap-3 py-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-ink">Password rules</p>
                      <p className="mt-0.5 text-xs text-ink-3">
                        Every account needs at least 6 characters with upper and
                        lower case letters, a digit and a symbol. Web sign-ins
                        last 30 days; mobile sign-ins end after 90 days unused.
                      </p>
                    </div>
                    <span className="rounded-full bg-success/10 px-2.5 py-0.5 text-xs font-medium text-success ring-1 ring-inset ring-success/25">
                      Enforced
                    </span>
                  </li>
                  <li className="flex flex-wrap items-start justify-between gap-3 pt-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-ink">Admins & managers</p>
                      <p className="mt-0.5 text-xs text-ink-3">
                        Review who can manage your institution and its branches.
                      </p>
                    </div>
                    <Link
                      href="/app/admins"
                      className="text-sm font-medium text-primary-dark hover:underline"
                    >
                      Review →
                    </Link>
                  </li>
                </ul>
              </Section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
