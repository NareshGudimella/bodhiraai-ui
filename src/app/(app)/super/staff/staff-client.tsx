"use client";

import Link from "next/link";
import { useState } from "react";
import {
  EmptyState,
  PageHero,
  Panel,
  Segmented,
  StatusPill,
  heroPrimary,
  rowClass,
  rowLinkClass,
} from "@/components/kit";
import { useSearchParams } from "next/navigation";
import { PageSkeleton, usePageData } from "@/components/browser-page";
import { Pagination, toParams } from "@/components/list-tools";
import type { PageMeta } from "@/lib/admin-api";
import { BrowserApiError, browserApi } from "@/lib/browser-api";
import { STAFF_ROLES } from "@/lib/roles";
import type { StaffMember } from "@/lib/super-api";
import { mjY } from "@/lib/money";
import { LoginAsButton } from "@/components/login-as-button";
import { tone } from "../format";
import { useCounts } from "../browser-kit";
import {
  ARROW,
  Initials,
  SearchForm,
  Toolbar,
  hrefWith,
} from "../institutions/list-parts";

const BASE = "/app/staff";

/** not in legacy: platform staff accounts (content managers, sales, accounts, SEO), created by the super admin only. Loaded in the browser (2026-11-30). */
export function StaffClient() {
  const params = toParams(Object.fromEntries(useSearchParams()), [
    "role",
    "q",
    "page",
  ]);
  const role = params.get("role") ?? "";
  const q = params.get("q") ?? "";
  const tabs: [string, string][] = [["", "All"], ...STAFF_ROLES];
  // Role counts keep the search (per_page=1 calls; only `meta.total` is read).
  const {
    data: staff,
    meta: rawMeta,
    gate,
    reload,
  } = usePageData<StaffMember[]>(
    "/super/staff",
    Object.fromEntries(params),
    "the staff",
  );
  const byRole = useCounts(
    "/super/staff",
    params,
    tabs.map(([r]) => ({ role: r })),
  );
  const [toggleError, setToggleError] = useState<string | null>(null);
  if (gate || !staff || !rawMeta) return gate;
  if (!byRole) return <PageSkeleton />;
  const meta = rawMeta as unknown as PageMeta;
  const active = staff.filter((u) => u.status === "active").length;
  const filtered = !!(q || role);

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow="Platform team"
        title="Staff"
        subtitle="Bodhira's own team accounts: content, sales, accounts and SEO. Only a super admin adds them."
        actions={
          <Link href="/app/staff/new" className={heroPrimary}>
            + Add staff
          </Link>
        }
        stats={tabs.map(([r, label], i) => ({
          label: r ? label : "Staff",
          value: byRole[i],
          hint: r
            ? byRole[i]
              ? undefined
              : "nobody yet"
            : q
              ? "matching the search"
              : "team accounts",
        }))}
      />

      <Toolbar
        summary={
          <>
            <span>
              <b className="font-semibold tabular-nums text-ink">
                {meta.total}
              </b>{" "}
              {meta.total === 1 ? "account" : "accounts"}
              {staff.length ? ` · ${active} active on this page` : ""}
            </span>
            {filtered && (
              <Link
                href={BASE}
                className="font-medium text-brand hover:underline"
              >
                Clear filters
              </Link>
            )}
          </>
        }
      >
        <SearchForm
          action={BASE}
          value={q}
          label="Search staff"
          placeholder="Search name, email or phone…"
          keep={{ role }}
        />
        <Segmented
          label="Role"
          items={tabs.map(([r, label], i) => ({
            key: r || "all",
            href: hrefWith(BASE, params, { role: r }),
            on: role === r,
            label,
            count: byRole[i],
          }))}
        />
      </Toolbar>

      {toggleError && (
        <p
          role="alert"
          className="rounded-lg bg-danger-light px-3 py-2 text-sm font-medium text-danger"
        >
          {toggleError}
        </p>
      )}

      <Panel
        flush
        title={
          role ? (tabs.find(([r]) => r === role)?.[1] ?? "Staff") : "All staff"
        }
        subtitle="Open an account to change its role, contact or password."
      >
        {staff.length ? (
          <ul className="divide-y divide-line">
            {staff.map((u) => (
              <li key={u.id} className={rowClass}>
                <Initials name={u.name} />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/app/staff/${u.public_id}`}
                    className={rowLinkClass}
                  >
                    {u.name}
                  </Link>
                  <p className="truncate text-xs text-ink-2">
                    {u.email}
                    {u.phone ? ` · ${u.phone}` : ""}
                  </p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-3">
                    <span className="rounded-md bg-page px-1.5 py-0.5 font-medium text-ink-2 ring-1 ring-inset ring-line">
                      {u.role_label}
                    </span>
                    <span
                      className={
                        u.last_login_at ? "" : "font-medium text-warning"
                      }
                    >
                      {u.last_login_at
                        ? `Last sign-in ${mjY(u.last_login_at)}`
                        : "Never signed in"}
                    </span>
                  </p>
                </div>
                <StatusPill tone={tone(u.status)}>
                  <span className="capitalize">{u.status}</span>
                </StatusPill>
                {u.status === "active" && (
                  <LoginAsButton id={u.id} name={u.name} back="/app/staff" />
                )}
                <button
                  type="button"
                  onClick={() => {
                    setToggleError(null);
                    browserApi(`/super/staff/${u.id}/toggle`, {
                      method: "POST",
                    }).then(
                      () => reload(),
                      (e) =>
                        setToggleError(
                          e instanceof BrowserApiError
                            ? e.message
                            : "Could not change the status.",
                        ),
                    );
                  }}
                  className="relative z-10 rounded-md px-2 py-1 text-xs font-semibold text-brand ring-1 ring-inset ring-line transition hover:bg-primary-light"
                >
                  {u.status === "active" ? "Deactivate" : "Activate"}
                </button>
                {ARROW}
              </li>
            ))}
          </ul>
        ) : filtered ? (
          <EmptyState
            icon="🔍"
            title="No staff accounts match"
            hint="Try another role or search."
            action={
              <Link
                href={BASE}
                className="text-sm font-medium text-brand hover:underline"
              >
                Show all staff
              </Link>
            }
          />
        ) : (
          <EmptyState
            icon="🧑‍💼"
            title="No staff accounts yet"
            hint="Add content managers, sales, accounts or SEO people to share the work."
            action={
              <Link href="/app/staff/new" className={heroPrimary}>
                + Add staff
              </Link>
            }
          />
        )}
      </Panel>
      {meta.last_page > 1 && (
        <Pagination
          base={BASE}
          params={params}
          page={meta.current_page}
          lastPage={meta.last_page}
          perPage={meta.per_page}
          total={meta.total}
        />
      )}
    </div>
  );
}
