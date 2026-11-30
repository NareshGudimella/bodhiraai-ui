"use client";

import { PageHero, Trail } from "@/components/kit";
import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";
import { usePageData } from "@/components/browser-page";
import { mjY } from "@/lib/money";
import type { StaffMember } from "@/lib/super-api";
import { cap } from "../../institutions/list-parts";
import { ReadOnlyPanel } from "../../institutions/read-only-panel";
import { StaffForm } from "../staff-form";

/** 2026-11-30: loaded in the browser (not in legacy). */
export function StaffMemberClient() {
  const router = useRouter();
  const { id = "" } = useParams<{ id: string }>();
  const { data: u, gate } = usePageData<StaffMember>(
    `/super/staff/${encodeURIComponent(id)}`,
    {},
    "the staff account",
  );
  const ref = u?.public_id;
  // Old numeric links go to the public_id URL (the server version answered 308).
  useEffect(() => {
    if (ref && /^\d+$/.test(id))
      router.replace(`/app/staff/${encodeURIComponent(ref)}`);
  }, [ref, id, router]);
  if (gate || !u) return gate;
  const muted = (s: string) => <span className="text-ink-3">{s}</span>;
  return (
    <div className="space-y-6">
      <Trail
        items={[{ href: "/app/staff", label: "Staff" }, { label: u.name }]}
      />
      <PageHero
        eyebrow="Staff account"
        title={u.name}
        icon={u.name.slice(0, 1).toUpperCase()}
        chips={[
          { label: u.role_label, tone: "brand" },
          {
            label: cap(u.status),
            tone: u.status === "active" ? "success" : "warning",
          },
        ]}
        details={[
          ["Email", u.email],
          ["Phone", u.phone ?? "—"],
          ["Last sign-in", u.last_login_at ? mjY(u.last_login_at) : "Never"],
          ["Added", u.created_at ? mjY(u.created_at) : "—"],
        ]}
      />
      <ReadOnlyPanel
        className="max-w-3xl"
        title="Account"
        subtitle="Name, role, sign-in email, phone and password."
        rows={[
          ["Full name", u.name],
          ["Role", u.role_label],
          ["Email", u.email],
          ["Phone", u.phone ?? muted("Not set")],
          ["Password", muted("Hidden · set a new one with Edit")],
          ["Status", cap(u.status)],
        ]}
      >
        <StaffForm staff={u} />
      </ReadOnlyPanel>
    </div>
  );
}
