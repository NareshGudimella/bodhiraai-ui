"use client";

import { useSearchParams } from "next/navigation";
import { useShell } from "@/components/client-shell";
import { PageSkeleton, usePaywallOn402 } from "@/components/browser-page";
import { Panel, Trail } from "@/components/kit";
import type { adminApi } from "@/lib/admin-api";
import { SECTIONS, type Section } from "@/lib/people";
import { useBrowserData } from "@/lib/use-browser-data";
import { SeatPanel, UserForm } from "./user-form";

type Seats = Awaited<ReturnType<typeof adminApi.seats>>;
type Branches = Awaited<ReturnType<typeof adminApi.branches>>;

/** Add form inside a section; the role starts as the section's (`?role=` picks one of its roles). 2026-11-30: seats and branches load in the browser (not in legacy); `role` still works as a prop. */
export function NewPerson({
  section,
  role: roleProp,
}: {
  section: Section;
  role?: string;
}) {
  const sec = SECTIONS[section];
  const sp = useSearchParams();
  const wanted = roleProp ?? sp.get("role") ?? undefined;
  const role = wanted && sec.roles.includes(wanted) ? wanted : sec.roles[0];
  const label =
    role === "branch_manager"
      ? "branch manager"
      : role === "admin"
        ? "institution admin"
        : sec.one;
  const { user: me } = useShell();
  // Branch choices: the admin's own; a branch manager is pinned to its branch by the API.
  const seatsRes = useBrowserData<Seats>("/admin/users/seats");
  const branchesRes = useBrowserData<Branches>(
    me?.role === "admin" ? "/admin/branches" : null,
  );
  usePaywallOn402(seatsRes.error);
  if (
    !me ||
    seatsRes.loading ||
    (me.role === "admin" && !branchesRes.data && !branchesRes.error)
  )
    return <PageSkeleton label="Loading form" />;
  const seats = seatsRes.data;
  const branches = branchesRes.data?.branches ?? [];
  return (
    <div className="space-y-6">
      <Trail
        items={[
          { href: sec.path, label: sec.title },
          { label: `Add ${label}` },
        ]}
      />
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-3">
          People
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">
          Add {label}
        </h1>
        <p className="mt-1 text-sm text-ink-2">
          {section === "admins"
            ? "A branch manager runs one branch: its teachers, students and classes. Institution admins are added by the Bodhira team."
            : `Create a ${label} account. They can sign in with the email, phone or username and the password you set.`}
        </p>
      </header>
      <div className="grid gap-6 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <Panel
          title="Account details"
          subtitle="Role, contact details, profile and sign-in."
        >
          <UserForm
            userId={null}
            initial={{ role }}
            branches={branches}
            allowed={sec.roles}
          />
        </Panel>
        {seats && (
          <Panel
            title="Seat usage"
            subtitle="Your plan's teacher and student seats"
            className="h-fit xl:sticky xl:top-20"
          >
            <SeatPanel seats={seats} />
          </Panel>
        )}
      </div>
    </div>
  );
}
