import type { ReactNode } from "react";
import { PageHero } from "@/components/kit";
import { getCurrentUser } from "@/lib/dal";
import { getT } from "@/lib/i18n";
import { mediaUrl } from "@/lib/media";
import { ROLE_LABELS } from "@/lib/roles";
import { logout } from "@/lib/auth-actions";
import { AppearancePicker } from "./appearance-picker";
import { AvatarBadge, PasswordPanel, ProfilePanel } from "./settings-forms";

/** A titled settings section with an anchor for the side menu. */
function Section({ id, icon, title, hint, children }: { id: string; icon: string; title: ReactNode; hint: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-6 rounded-2xl bg-card shadow-card ring-1 ring-line">
      <header className="flex items-start gap-3 border-b border-line px-6 py-4">
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-page text-base ring-1 ring-inset ring-line">{icon}</span>
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="text-base font-semibold text-ink">{title}</h2>
          <p className="text-xs text-ink-3">{hint}</p>
        </div>
      </header>
      <div className="px-6 py-5">{children}</div>
    </section>
  );
}

/** Shared /<role>/settings page body (legacy AccountController / student settings). */
export async function SettingsView() {
  const [user, t] = await Promise.all([getCurrentUser(), getT()]);
  const avatar = mediaUrl(user.avatar);
  const role = user.role_label ?? ROLE_LABELS[user.role];
  const nav: [string, string, string][] = [
    ["profile", "👤", "Profile"],
    ["security", "🔐", "Sign-in & security"],
    ["appearance", "🎨", t("Appearance")],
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
        subtitle="Your profile, sign-in and how the app looks."
        icon={<AvatarBadge name={user.name} src={avatar} className="size-full rounded-2xl text-3xl" />}
        chips={[
          { label: role, tone: "brand" },
          { label: user.status === "active" ? "Active account" : user.status, tone: user.status === "active" ? "success" : "warning" },
        ]}
        details={details.length ? details : undefined}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[14rem_minmax(0,1fr)] [&>*]:min-w-0">
        <nav aria-label="Settings sections" className="rounded-2xl bg-card p-2 shadow-card ring-1 ring-line lg:sticky lg:top-6">
          <ul className="flex gap-1 overflow-x-auto lg:flex-col">
            {nav.map(([id, icon, label]) => (
              <li key={id} className="shrink-0">
                <a href={`#${id}`} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink-2 transition hover:bg-primary-light hover:text-ink">
                  <span aria-hidden>{icon}</span>{label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-6">
          <div id="profile" className="scroll-mt-6">
            <ProfilePanel user={{ name: user.name, phone: user.phone, dob: user.dob, gender: user.gender, email: user.email, avatar }} />
          </div>

          <Section id="security" icon="🔐" title="Sign-in & security" hint="Your password and this device's session.">
            <div className="divide-y divide-line">
              <div className="pb-5"><PasswordPanel /></div>
              <div className="flex flex-wrap items-center gap-4 pt-5">
                <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-page text-lg ring-1 ring-inset ring-line">💻</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink">This device</p>
                  <p className="text-xs text-ink-3">Signed in as <b className="font-medium text-ink-2">{user.email ?? user.phone ?? user.name}</b>. Sign out when you are on a shared computer.</p>
                </div>
                <form action={logout}>
                  <button className="rounded-lg px-3 py-1.5 text-sm font-medium text-danger ring-1 ring-inset ring-danger/30 transition hover:bg-danger-light">Sign out</button>
                </form>
              </div>
            </div>
          </Section>

          <Section id="appearance" icon="🎨" title={t("Appearance")} hint={t("Switches instantly and remembers your choice.")}>
            <AppearancePicker />
          </Section>
        </div>
      </div>
    </div>
  );
}
