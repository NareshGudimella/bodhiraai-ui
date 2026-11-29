"use client";

import { Select } from "@/components/select";
import { useActionState } from "react";
import { setEnquiryStatus } from "@/lib/super-actions";

const STATUSES = ["new", "contacted", "enrolled", "closed"];

/** Status select that saves on change. */
export function EnquiryStatus({ id, status }: { id: number; status: string }) {
  const [state, action, pending] = useActionState(setEnquiryStatus.bind(null, id), undefined);
  return (
    <form action={action} className="flex items-center gap-2">
      <label className="sr-only" htmlFor={`enq-${id}`}>Status</label>
      <Select
        id={`enq-${id}`}
        name="status"
        defaultValue={status}
        disabled={pending}
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="rounded-lg border border-line bg-card px-2.5 py-1.5 text-sm font-medium capitalize text-ink shadow-xs"
      >
        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
      </Select>
      {state?.ok === false && <span className="text-xs text-danger">{state.message}</span>}
    </form>
  );
}
