"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { DetailList, Panel } from "@/components/kit";
import { secondaryButtonClass } from "@/components/ui";

const CloseEdit = createContext<(() => void) | null>(null);

/** Inside a ReadOnlyPanel's form: back to the read-only view (null elsewhere, e.g. on a create page). */
export function useEditClose() {
  return useContext(CloseEdit);
}

/**
 * not in legacy layout: an entity's own settings shown read-only first; Edit swaps in the form (`children`),
 * whose Cancel calls useEditClose().
 */
export function ReadOnlyPanel({ title, subtitle, rows, children, className = "" }: {
  title: string; subtitle: string; rows: [string, ReactNode][]; children: ReactNode; className?: string;
}) {
  const [editing, setEditing] = useState(false);
  return (
    <Panel
      className={className}
      title={title}
      subtitle={editing ? "Change the fields, then save." : subtitle}
      action={!editing && <button type="button" onClick={() => setEditing(true)} className={`${secondaryButtonClass} px-3 py-1.5`}>Edit</button>}
    >
      {editing ? <CloseEdit.Provider value={() => setEditing(false)}>{children}</CloseEdit.Provider> : <DetailList items={rows} />}
    </Panel>
  );
}

const OpenEdit = createContext<(() => void) | null>(null);

/**
 * not in legacy layout: ReadOnlyPanel for a page-wide editor. Shows `view` (server-rendered, holding an
 * <EditButton/>) until Edit, then the form (`children`), whose Cancel calls useEditClose().
 */
export function EditSwitch({ view, children }: { view: ReactNode; children: ReactNode }) {
  const [editing, setEditing] = useState(false);
  return editing
    ? <CloseEdit.Provider value={() => setEditing(false)}>{children}</CloseEdit.Provider>
    : <OpenEdit.Provider value={() => setEditing(true)}>{view}</OpenEdit.Provider>;
}

/** The Edit button inside an EditSwitch's `view`. */
export function EditButton({ children = "Edit" }: { children?: ReactNode }) {
  const open = useContext(OpenEdit);
  return <button type="button" onClick={open ?? undefined} className={`${secondaryButtonClass} px-3 py-1.5`}>{children}</button>;
}
