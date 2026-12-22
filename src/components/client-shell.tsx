"use client";

import {
  createContext,
  Suspense,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { browserApi, resetSession, sessionInfo } from "@/lib/browser-api";
import { returnToAccount } from "@/lib/impersonation-actions";
import { rememberBranding, useBranding, useRememberedBranding } from "@/lib/branding";
import { inkOn, type Branding } from "@/lib/brand-theme";
import { homeFor, type Role } from "@/lib/roles";
import type { User } from "@/lib/dal";
import { PreferencesSync } from "@/components/account/preferences-sync";
import { adminNav } from "@/app/(app)/admin/nav";
import { PARENT_ACCOUNT, PARENT_NAV, parentNav } from "@/app/(app)/parent/nav";
import { isIndividual, studentNavItems } from "@/app/(app)/student/nav";
import { TEACHER_NAV } from "@/app/(app)/teacher/nav";
import { navFor, titleFor } from "@/app/(app)/super/nav";
import { SEO_NAV } from "@/app/(app)/cms/(studio)/nav";
import { Breadcrumbs, NavLinks, NavList, type NavItem } from "./nav-links";
import { NavDrawer, NavProvider, NavToggle } from "./shell-nav";
import { PaymentGate } from "./payment-lock";
import { CommandMenu, ProfileMenu, SidebarCollapse } from "./app-shell";

/**
 * not in legacy (2026-11-29): each area's frame, built in the browser so the layouts do no work
 * on the server. `title` and `nav` see the signed-in user; `nav` may call the API. proxy.ts already
 * sends other roles home, and the API checks every request, so the role check here only covers a
 * session that changed while the page was open.
 */
type Shell = {
  roles: Role[];
  /** Shown before the user has loaded. */
  title?: string;
  nav?: NavItem[];
  titleOf?: (u: User) => string;
  navOf: (u: User) => NavItem[] | Promise<NavItem[]>;
  /** Extra check before the page shows; returns where to send the visitor instead, if anywhere. */
  gate?: (u: User) => Promise<string | null>;
};

const data = async <T,>(path: string) => (await browserApi<T>(path)).data;

const staff = (area: "super" | "cms"): Pick<Shell, "titleOf" | "navOf"> => ({
  titleOf: (u) => titleFor(u.role, area),
  navOf: (u) => navFor(u.role, area),
});

const SHELLS = {
  super: {
    roles: ["super_admin", "sales", "accounts", "content_manager"],
    ...staff("super"),
  },
  library: { roles: ["super_admin", "content_manager"], ...staff("super") },
  account: {
    roles: ["cms_manager", "seo", "content_manager"],
    ...staff("cms"),
  },
  cms: {
    roles: ["super_admin", "cms_manager", "seo", "sales", "accounts"],
    ...staff("cms"),
  },
  seo: {
    roles: ["super_admin", "cms_manager", "seo"],
    titleOf: (u) => titleFor(u.role, "cms"),
    navOf: (u) => (u.role === "cms_manager" ? navFor(u.role, "cms") : SEO_NAV),
  },
  admin: {
    roles: ["admin", "branch_manager"],
    titleOf: (u) =>
      u.role === "branch_manager" ? "Branch Manager" : "Institution Admin",
    // Branches show once the institution may have several (or already has one).
    navOf: async (u) =>
      adminNav(
        u,
        u.role === "admin" &&
          ((u.school?.max_branches ?? 1) > 1 ||
            (await data<{ branches: unknown[] }>("/admin/branches").then(
              (r) => r.branches.length > 0,
              () => false,
            ))),
      ),
  },
  parent: {
    roles: ["parent"],
    title: "Parent",
    nav: [...PARENT_NAV, ...PARENT_ACCOUNT],
    navOf: async () =>
      parentNav(
        await data<{ id: number; public_id?: string | null; name: string }[]>(
          "/parent/children",
        ).catch(() => []),
      ),
  },
  student: {
    roles: ["student"],
    title: "Student",
    navOf: async (u) =>
      studentNavItems(
        u,
        isIndividual(u)
          ? await data<{ ai_tutor?: boolean }>("/student/features").catch(
              () => null,
            )
          : null,
      ),
    // Legacy `subscribed` gate: unpaid students go to the paywall.
    // not in legacy (2026-12-05): a student who hasn't finished onboarding goes there first.
    gate: async (u) =>
      u.onboarding_required
        ? "/app/onboarding"
        : (await data<{ has_access: boolean }>("/student/access")).has_access
          ? null
          : "/app/paywall",
  },
  // The thank-you page sits in the student frame without the paywall.
  checkout: {
    roles: ["student"],
    title: "Student",
    navOf: (u) => studentNavItems(u, null),
  },
  teacher: {
    roles: ["teacher"],
    title: "Teacher",
    nav: TEACHER_NAV,
    navOf: () => TEACHER_NAV,
  },
} satisfies Record<string, Shell>;

export type ShellName = keyof typeof SHELLS;

/** Roles with an inbox at /app/notifications. */
const INBOX_ROLES = new Set(["student", "teacher", "parent"]);

/** Legacy lang/*.json (as lib/i18n.ts), loaded only for a non-English session. */
async function dictionary(
  locale: string | null,
): Promise<Record<string, string>> {
  if (locale === "hi") return (await import("@/lib/lang/hi.json")).default;
  if (locale === "te") return (await import("@/lib/lang/te.json")).default;
  return {};
}

/** The signed-in user and `__()` for pages loaded in the browser; `user` is null until the shell has loaded. */
const ShellContext = createContext<{
  user: User | null;
  t: (key: string) => string;
  /** Load the user (and the frame) again, e.g. after a profile change. */
  reloadUser: () => void;
}>({ user: null, t: (k) => k, reloadUser: () => {} });
export const useShell = () => useContext(ShellContext);

type Loaded = {
  user: User;
  title: string;
  nav: NavItem[];
  t: (k: string) => string;
  viewingAs: boolean;
  prefs: { theme?: string; cards?: string } | null;
};

export function ClientShell({
  shell: name,
  flash,
  children,
}: {
  shell: ShellName;
  flash?: ReactNode;
  children: ReactNode;
}) {
  const shell: Shell = SHELLS[name];
  const router = useRouter();
  const [s, setS] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [allowed, setAllowed] = useState(!shell.gate);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    resetSession();
    (async () => {
      const [user, info] = await Promise.all([
        data<User>("/auth/me"),
        sessionInfo(),
      ]);
      // not in legacy (2026-12-05): a temporary password set by staff must be changed first.
      if (user.must_change_password) return router.replace("/app/change-password");
      // not in legacy (2026-12-06): an unfinished stepped sign-up resumes at its step.
      if (user.signup_step) return router.replace("/register/student");
      if (!shell.roles.includes(user.role))
        return router.replace(homeFor(user.role));
      const [nav, dict, prefs, goTo] = await Promise.all([
        shell.navOf(user),
        dictionary(info.locale ?? user.locale),
        data<{ theme?: string; cards?: string }>("/me/preferences").catch(
          () => null,
        ),
        // An unpaid institution gets the payment popup (PaymentGate) instead; the API refuses these checks.
        user.school?.payment_due ? null : (shell.gate?.(user) ?? null),
      ]);
      if (!live) return;
      if (goTo) return router.replace(goTo);
      setAllowed(true);
      setS({
        user,
        title: shell.titleOf?.(user) ?? shell.title ?? "",
        nav,
        t: (k) => dict[k] ?? k,
        viewingAs: !!info.viewing_as,
        prefs,
      });
    })().catch(
      (e: unknown) =>
        live &&
        setError(e instanceof Error ? e.message : "Something went wrong."),
    );
    return () => {
      live = false;
    };
  }, [shell, router, attempt]);

  // not in legacy (2026-12-05): the school's white-label look, for everyone in the institute.
  // 2026-12-22: until /auth/me answers, the look remembered from the last visit (no Bodhira flash).
  const remembered = useRememberedBranding();
  const branding = s ? (s.user.school?.branding ?? null) : remembered;
  useEffect(() => {
    if (s) rememberBranding(s.user.school?.branding ?? null);
  }, [s]);
  useBranding(branding ?? undefined);
  // not in legacy (2026-12-19): an institution that hasn't paid sees Billing only.
  const due = !!s?.user.school?.payment_due;
  const nav = (s?.nav ?? shell.nav ?? []).filter((i) => !due || i.href === "/app/billing").map((i) => ({
    ...i,
    label: s ? s.t(i.label) : i.label,
  }));
  return (
    <ShellContext.Provider
      value={{
        user: s?.user ?? null,
        t: s?.t ?? ((k) => k),
        reloadUser: () => setAttempt((n) => n + 1),
      }}
    >
      <NavProvider>
        <div className="flex flex-1 flex-col md:flex-row">
          <NavDrawer>
            <Brand title={s?.title ?? shell.title ?? ""} branding={branding} />
            {s ? <NavLinks items={nav} /> : <NavList items={nav} />}
            <SidebarCollapse />
          </NavDrawer>

          <div className="flex min-w-0 flex-1 flex-col bg-page">
            {s && <PreferencesSync saved={s.prefs} viewing={s.viewingAs} />}
            {s?.viewingAs && (
              // shown on every page while a super admin is signed in as someone else.
              <div
                role="status"
                className="sticky top-0 z-30 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-amber-700 px-4 py-2 text-center text-sm text-white"
              >
                <span aria-hidden>👁</span>
                <span>
                  You are signed in as{" "}
                  <b className="font-semibold">{s.user.name}</b> (
                  {s.user.role_label ?? s.user.role}). Everything you do is done
                  as them.
                </span>
                <form action={returnToAccount}>
                  <button className="rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ring-white/40 transition hover:bg-white/25">
                    Return to my account
                  </button>
                </form>
              </div>
            )}
            <header
              className={`sticky ${s?.viewingAs ? "top-9" : "top-0"} z-20 flex h-14 items-center justify-between gap-3 border-b border-line bg-card/90 px-4 backdrop-blur supports-[backdrop-filter]:bg-card/75 sm:px-6`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <NavToggle />
                {s && <Breadcrumbs section={s.title} items={nav} />}
              </div>
              {s && (
                <div className="flex shrink-0 items-center gap-2">
                  <CommandMenu items={nav} />
                  {INBOX_ROLES.has(s.user.role) && <Bell />}
                  <span
                    aria-hidden
                    className="mx-1 hidden h-6 w-px bg-line sm:block"
                  />
                  <ProfileMenu
                    name={s.user.name}
                    role={s.user.role_label ?? s.user.role}
                    detail={
                      [s.user.school?.name, s.user.branch?.name]
                        .filter(Boolean)
                        .join(" · ") || undefined
                    }
                    impersonating={s.viewingAs}
                    logoutLabel={s.t("Logout")}
                    signInUrl={s.user.school?.branding?.login_url}
                  />
                </div>
              )}
            </header>
            <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
              <div className="mx-auto w-full max-w-7xl">
                {error ? (
                  <div
                    role="alert"
                    className="max-w-xl rounded-xl bg-card p-5 text-sm shadow-sm ring-1 ring-line"
                  >
                    <p className="text-ink-2">{error}</p>
                    <button
                      type="button"
                      onClick={() => (setError(null), setAttempt((n) => n + 1))}
                      className="mt-3 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-on-brand"
                    >
                      Try again
                    </button>
                  </div>
                ) : (
                  <>
                    {flash}
                    {/* Rendered (so it streams) but hidden until the gate passes. */}
                    {!allowed && <p className="text-ink-3">Loading…</p>}
                    <div hidden={!allowed}>
                      <Suspense
                        fallback={<p className="text-ink-3">Loading…</p>}
                      >
                        {due && s ? (
                          <PaymentGate user={s.user} onCheck={() => setAttempt((n) => n + 1)}>
                            {children}
                          </PaymentGate>
                        ) : (
                          children
                        )}
                      </Suspense>
                    </div>
                  </>
                )}
              </div>
            </main>
          </div>
        </div>
      </NavProvider>
    </ShellContext.Provider>
  );
}

function Brand({ title, branding }: { title: string; branding?: Branding | null }) {
  const [broken, setBroken] = useState<string | null>(null); // the link that failed (a new link gets a new try)
  // not in legacy (2026-12-22): not known yet (first visit in this browser): a placeholder, not "Bodhira".
  if (branding === undefined)
    return (
      <div className="brand flex items-center gap-3 px-5 pb-4 pt-5" aria-hidden>
        <span className="size-9 shrink-0 animate-pulse rounded-lg bg-line/70" />
        <span className="brand-text block h-4 w-28 animate-pulse rounded bg-line/70" />
      </div>
    );
  const logo = branding?.logo && broken !== branding.logo ? branding.logo : null;
  return (
    <div className="brand flex items-center gap-3 px-5 pb-4 pt-5">
      {logo ? (
        // eslint-disable-next-line @next/next/no-img-element -- signed, short-lived link: not for the image optimiser
        <img
          src={logo}
          alt=""
          onError={() => setBroken(logo)}
          className="size-9 shrink-0 rounded-lg bg-white object-contain p-0.5 shadow-xs"
        />
      ) : !branding ? (
        // Bodhira's own icon, as set in Web Studio (app/brand/[name]/route.ts).
        // eslint-disable-next-line @next/next/no-img-element -- a redirect to a CMS-replaceable file
        <img src="/brand/icon" alt="" width={36} height={36} className="size-9 shrink-0 rounded-lg bg-white object-contain p-0.5 shadow-xs" />
      ) : (
        <span
          aria-hidden
          style={{ color: inkOn(branding.theme.primary) }}
          className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-base font-bold text-[#2a0e13] shadow-xs"
        >
          {branding.name.charAt(0).toUpperCase()}
        </span>
      )}
      <span className="brand-text min-w-0 leading-tight">
        <span className="block truncate text-[15px] font-semibold tracking-tight text-sidebar-strong">
          {branding?.name ?? "Bodhira"}
        </span>
        {/* The role badge (not in legacy, 2026-11-29). */}
        {title && (
          <span className="mt-1 inline-block max-w-full truncate rounded-full bg-primary/15 px-2 py-px text-[10.5px] font-semibold uppercase tracking-wide text-primary-dark">
            {title}
          </span>
        )}
      </span>
    </div>
  );
}

/** The unread count, read again on each page change (pages mark notifications read in the browser now). */
function Bell() {
  const path = usePathname();
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    const ctl = new AbortController();
    browserApi<unknown[]>("/me/notifications", {
      query: { page: 1 },
      signal: ctl.signal,
    })
      .then((r) => setUnread(Number(r.meta?.unread_count ?? 0)))
      .catch(() => {});
    return () => ctl.abort();
  }, [path]);
  return (
    <Link
      href="/app/notifications"
      aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
      className="relative grid size-9 place-items-center rounded-lg text-sm transition hover:bg-primary-light"
    >
      <span aria-hidden>🔔</span>
      {unread > 0 && (
        <span className="absolute -right-1.5 -top-1.5 min-w-5 rounded-full bg-brand px-1 text-center text-[11px] font-semibold text-on-brand">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}
