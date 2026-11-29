"use client";

import { useState, type ReactNode } from "react";
import { DetailList, Panel } from "@/components/kit";
import { secondaryButtonClass } from "@/components/ui";
import type { Branch } from "@/lib/super-api";
import { UserForm, type UserValues } from "../user-form";

/** not in legacy: the user's details read-only first; Edit opens the form (Cancel closes it unsaved). */
export function ProfilePanel({ userId, initial, branches, rows }: { userId: number; initial: UserValues; branches: Branch[]; rows: [string, ReactNode][] }) {
  const [editing, setEditing] = useState(false);
  return (
    <Panel
      id="profile"
      title="Profile"
      subtitle={editing ? "Change the fields, then save." : "Account, contact and sign-in details."}
      action={!editing && <button type="button" onClick={() => setEditing(true)} aria-expanded={editing} className={`${secondaryButtonClass} px-3 py-1.5`}>Edit</button>}
    >
      {editing ? <UserForm userId={userId} initial={initial} branches={branches} onCancel={() => setEditing(false)} /> : <DetailList items={rows} />}
    </Panel>
  );
}
