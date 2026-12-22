"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Avatar } from "@/components/avatar";
import { ModalButton } from "@/components/kit-dialog";
import {
  EmptyState,
  PageHero,
  Panel,
  Trail,
  heroPrimary,
  type Chip,
} from "@/components/kit";
import { useShell } from "@/components/client-shell";
import {
  LoadFailed,
  PageSkeleton,
  usePageData,
} from "@/components/browser-page";
import type { adminApi, AdminUser, UserInsights } from "@/lib/admin-api";
import { BrowserApiError, browserApi } from "@/lib/browser-api";
import { useBrowserData } from "@/lib/use-browser-data";
import { ROLE_LABELS, type Role } from "@/lib/roles";
import type { Branch } from "@/lib/super-api";
import { SECTIONS, personHref, sectionOf, type Section } from "@/lib/people";
import { plural } from "../admin-kit";
import { DeleteButton } from "@/components/delete-button";
import { deleteUser } from "@/lib/admin-actions";
import { deleteText } from "./people-list";
import { InviteActions, inviteSentText } from "./invite";
import { ResetPasswordButton } from "@/components/reset-password";
import { LinkForm } from "./link-form";
import { ProfilePanel } from "./profile-panel";
import {
  parentView,
  since,
  studentView,
  teacherView,
  type RoleView,
} from "./insights";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const muted = (s: string) => <span className="text-ink-3">{s}</span>;

type Links = Awaited<ReturnType<typeof adminApi.links>>;

/**
 * A person's profile, inside its section (`/app/teachers/<id>`). Opened from the wrong
 * section, or by numeric id, it redirects to the right URL.
 * 2026-11-30: loaded in the browser (not in legacy); linking and unlinking save from the browser. `id` defaults to the URL's.
 */
export function PersonPage({
  id: idProp,
  section,
}: {
  id?: string;
  section: Section;
}) {
  const router = useRouter();
  const routeId = useParams<{ id: string }>().id;
  const id = idProp ?? routeId ?? "";
  const { user: me } = useShell();
  const path = `/admin/users/${encodeURIComponent(id)}`;
  const { data: u, gate, reload: reloadUser } = usePageData<AdminUser>(path, {}, "this person");
  const linksRes = useBrowserData<Links>(`${path}/links`);
  // Branch choices: the admin's own; a branch manager is pinned to its branch by the API.
  const branchRes = useBrowserData<{ branches: Branch[] }>(
    me?.role === "admin" ? "/admin/branches" : null,
  );
  const insightsRes = useBrowserData<UserInsights>(`${path}/insights`); // not in legacy (2026-11-29); the page works without it
  const [writeError, setWriteError] = useState<string | null>(null);
  const wrongPlace =
    !!u &&
    (sectionOf(u.role) !== section || (!!u.public_id && /^\d+$/.test(id)));
  useEffect(() => {
    if (u && wrongPlace)
      router.replace(personHref(u.role, u.public_id ?? u.id));
  }, [u, wrongPlace, router]);
  if (gate) return gate;
  if (
    !u ||
    !me ||
    wrongPlace ||
    linksRes.loading ||
    insightsRes.loading ||
    (me.role === "admin" && !branchRes.data && !branchRes.error)
  )
    return <PageSkeleton label="Loading profile" />;
  if (!linksRes.data)
    return (
      <LoadFailed
        error={linksRes.error}
        what="this person"
        reload={() => void linksRes.reload()}
      />
    );
  const { links, linkable } = linksRes.data;
  const branches = branchRes.data?.branches ?? [];
  const insights = insightsRes.data;
  const reloadLinks = linksRes.reload;
  const unlink = async (otherId: number) => {
    setWriteError(null);
    try {
      await browserApi(`${path}/links/${otherId}`, { method: "DELETE" });
      reloadLinks();
    } catch (e) {
      setWriteError(
        e instanceof BrowserApiError
          ? e.message
          : "Something went wrong. Try again.",
      );
    }
  };
  const view: RoleView | null = insights?.student
    ? studentView(insights.student)
    : insights?.teacher
      ? teacherView(insights.teacher)
      : insights?.parent
        ? parentView(insights.parent)
        : null;
  const seen = insights
    ? (since(insights.last_login_at) ?? "Never signed in")
    : null;
  const joined = insights?.created_at
    ? new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      }).format(new Date(insights.created_at))
    : null;
  const sec = SECTIONS[sectionOf(u.role)];
  const linksTo =
    u.role === "parent" ? "Children" : u.role === "student" ? "Parents" : null;
  const other =
    u.role === "parent" ? ["child", "children"] : ["parent", "parents"];
  const roleLabel = ROLE_LABELS[u.role as Role] ?? u.role;
  const active = u.status === "active";
  const branchName =
    u.branch?.name ?? branches.find((b) => b.id === u.branch_id)?.name;

  const chips: Chip[] = [
    { label: roleLabel, tone: "brand" },
    { label: cap(u.status), tone: active ? "success" : "warning" },
    ...(u.grade && u.role === "student"
      ? [{ label: `Grade ${u.grade}`, tone: "neutral" as const }]
      : []),
    ...(branches.length
      ? [{ label: branchName ?? "Whole institution", tone: "outline" as const }]
      : []),
  ];
  const rows: [string, ReactNode][] = [
    ["Full name", u.name],
    ["Role", roleLabel],
    ["Email", u.email ?? muted("Not set")],
    ["Phone", u.phone ?? muted("Not set")],
    ["Username", u.username ?? muted("Not set")],
    ...(u.role === "student"
      ? [["Grade", u.grade ?? muted("Not set")] as [string, ReactNode]]
      : []),
    ["Gender", u.gender ? cap(u.gender) : muted("Not set")],
    ["Date of birth", u.dob ?? muted("Not set")],
    ...(branches.length
      ? [["Branch", branchName ?? "Whole institution"] as [string, ReactNode]]
      : []),
    ["Password", muted("Hidden. Edit to set a new one.")],
  ];
  // Students can always add a new parent; otherwise someone must be left to link.
  const addLink = linksTo && (linkable.length > 0 || u.role === "student") && (
    <ModalButton
      label={`+ Link ${other[0]}`}
      title={`Link a ${other[0]}`}
      description={
        u.role === "student"
          ? `Pick an existing parent account, or add a new one for ${u.name}.`
          : `Connect ${u.name} with a student account.`
      }
      className={heroPrimary}
    >
      <LinkForm
        userId={u.id}
        otherKey={u.role === "parent" ? "student_id" : "parent_id"}
        options={linkable}
        allowNew={u.role === "student"}
        onSaved={reloadLinks}
      />
    </ModalButton>
  );

  // not in legacy (2026-12-05): the parent contact a student added in onboarding.
  const setContact = async (id: number, status: "linked" | "dismissed") => {
    setWriteError(null);
    try {
      await browserApi(`/admin/parent-contacts/${id}/status`, { body: { status } });
      void reloadUser();
    } catch (e) {
      setWriteError(e instanceof BrowserApiError ? e.message : "Something went wrong. Try again.");
    }
  };
  const contactPanel = u.role === "student" && !!u.parent_contact_requests?.length && (
    <Panel title="Parent contact added by the student" subtitle="Check it, then add them as a parent or dismiss it." flush>
      <ul className="divide-y divide-line">
        {u.parent_contact_requests.map((c) => (
          <li key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-ink">{c.name}</span>
              <span className="block text-xs text-ink-3">
                {[c.relation && cap(c.relation), c.phone, c.email].filter(Boolean).join(" · ")}
              </span>
              {c.handled_by && <span className="block text-xs text-ink-3">Handled by {c.handled_by.name}</span>}
            </span>
            <ModalButton
              label="Add as parent"
              title="Add as parent"
              description={`Create the parent account for ${u.name}. Check the details first.`}
              className={heroPrimary}
            >
              <LinkForm
                userId={u.id}
                otherKey="parent_id"
                options={linkable}
                allowNew
                prefill={c}
                onSaved={() => (void setContact(c.id, "linked"), reloadLinks())}
              />
            </ModalButton>
            <button
              type="button"
              onClick={() => void setContact(c.id, "dismissed")}
              className="rounded-lg px-2.5 py-1 text-xs font-medium text-ink-2 ring-1 ring-line transition hover:bg-page hover:text-ink"
            >
              Dismiss
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );

  const linksPanel = linksTo && (
    <Panel
      title={linksTo}
      subtitle={
        links.length
          ? plural(links.length, other[0], other[1]) + " linked"
          : undefined
      }
      flush
    >
      {links.length ? (
        <ul className="divide-y divide-line">
          {links.map((l) => (
            <li key={l.id} className="flex items-center gap-4 px-5 py-3">
              <Avatar name={l.name} size={36} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-ink">
                  {l.name}
                </span>
                <span className="block text-xs capitalize text-ink-3">
                  {l.pivot.relation ? `${l.pivot.relation} · ` : ""}
                  {l.role}
                </span>
              </span>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void unlink(l.id);
                }}
                className="relative z-10"
              >
                <button className="rounded-lg px-2.5 py-1 text-xs font-medium text-ink-2 ring-1 ring-line transition hover:bg-danger-light hover:text-danger">
                  Unlink
                </button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon="🔗"
          title={`No ${other[1]} linked yet`}
          hint={
            linkable.length
              ? undefined
              : "Everyone who could be linked already is."
          }
        />
      )}
      {links.length > 0 && !linkable.length && (
        <p className="border-t border-line px-5 py-3 text-xs text-ink-3">
          Everyone who could be linked already is.
        </p>
      )}
    </Panel>
  );

  return (
    <div className="space-y-6">
      <Trail
        items={[{ href: sec.path, label: sec.title }, { label: u.name }]}
      />
      {writeError && (
        <p
          role="alert"
          className="rounded-lg bg-danger-light px-3 py-2 text-sm font-medium text-danger ring-1 ring-inset ring-danger/25"
        >
          {writeError}
        </p>
      )}
      <PageHero
        eyebrow={roleLabel}
        title={u.name}
        subtitle={
          [
            u.email ?? u.phone,
            seen &&
              (seen === "Never signed in"
                ? seen
                : `Last signed in ${seen.toLowerCase()}`),
            joined && `Joined ${joined}`,
          ]
            .filter(Boolean)
            .join(" · ") || undefined
        }
        icon={<Avatar name={u.name} src={u.avatar} size={56} />}
        chips={chips}
        actions={
          addLink || u.status === "invited" || ["student", "parent", "teacher"].includes(u.role) ? (
            <>
              {u.status === "invited" && u.invite && <span className="self-center text-xs text-ink-3">{inviteSentText(u.invite)}</span>}
              {u.status === "invited" && ["student", "teacher", "parent"].includes(u.role) && <InviteActions userId={u.id} />}
              {["student", "parent"].includes(u.role) && u.status !== "invited" && <ResetPasswordButton user={u} />}
              {addLink}
              {/* not in legacy (2026-12-22) */}
              {["student", "teacher"].includes(u.role) && (
                <DeleteButton
                  action={() => deleteUser(u.id)}
                  confirmText={deleteText(u)}
                  onDone={() => router.push(sec.path)}
                  className="rounded-lg bg-card px-3 py-2 text-sm font-medium text-danger ring-1 ring-danger/30 transition hover:bg-danger/10 disabled:opacity-50"
                >
                  Delete {u.role}
                </DeleteButton>
              )}
            </>
          ) : undefined
        }
        stats={
          view?.stats ??
          (linksTo
            ? [
                {
                  label: linksTo,
                  value: links.length,
                  hint: links.length
                    ? "linked accounts"
                    : `no ${other[1]} linked yet`,
                },
                {
                  label: "Can be linked",
                  value: linkable.length,
                  hint: linkable.length
                    ? `${other[1]} not linked yet`
                    : "everyone is linked",
                },
              ]
            : undefined)
        }
      />

      <div
        className={`grid gap-6 [&>*]:min-w-0 ${view ? "xl:grid-cols-[minmax(0,1fr)_380px]" : linksTo ? "xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]" : "max-w-3xl"}`}
      >
        {view ? (
          <>
            <div className="space-y-6">{view.main}</div>
            <div className="space-y-6">
              <ProfilePanel
                userId={u.id}
                initial={u}
                branches={branches}
                rows={rows}
              />
              {contactPanel}
              {linksPanel}
              {view.side}
            </div>
          </>
        ) : (
          <>
            <ProfilePanel
              userId={u.id}
              initial={u}
              branches={branches}
              rows={rows}
            />
            <div className="space-y-6">
              {contactPanel}
              {linksPanel}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
