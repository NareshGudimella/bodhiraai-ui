"use client";

import { Select } from "@/components/select";
import { useActionState } from "react";
import { Field, FormMessage, inputClass } from "@/components/form";
import { useCloseOnSuccess, useModalClose } from "@/components/kit-dialog";
import { buttonClass, secondaryButtonClass } from "@/components/ui";
import { grantPlan } from "@/lib/billing-actions";
import { L, N, numberProps } from "@/lib/input-limits";
import { useOnOk } from "../../browser-kit";

/** Legacy "Manual Plan Grant" on the school page (BillingController::manualGrant). */
export function GrantForm({
  schoolId,
  plans,
  current,
  maxBranches,
  onChanged,
}: {
  schoolId: number;
  plans: readonly string[];
  current: string;
  maxBranches: number;
  onChanged: () => void;
}) {
  const [state, action, pending] = useActionState(
    grantPlan.bind(null, schoolId),
    undefined,
  );
  const v = state?.ok ? undefined : state?.values;
  const e = state?.errors;
  const close = useModalClose();
  useCloseOnSuccess(state);
  useOnOk(state, onChanged);
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-3 [&>*]:min-w-0 sm:grid-cols-2">
        <Field label="Plan" error={e?.plan}>
          <Select
            key={`p${v?.plan ?? current}`}
            name="plan"
            defaultValue={v?.plan ?? current}
            required
            className={`${inputClass} capitalize`}
          >
            {plans.map((p) => (
              <option key={p} value={p}>
                {p.charAt(0).toUpperCase() + p.slice(1)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Days" error={e?.days} hint="Renewing the same plan adds them after its end date">
          <input
            key={`d${v?.days}`}
            name="days"
            {...numberProps(N.daysGrant)}
            defaultValue={v?.days ?? 30}
            required
            className={inputClass}
          />
        </Field>
        {/* not in legacy (2026-12-06): the amount includes GST at the school rate; the invoice splits it out (the page has no rate to show). */}
        <Field
          label="Amount (incl. GST)"
          error={e?.amount_paise}
          hint="paise; ₹1 = 100; GST included"
        >
          <input
            key={`a${v?.amount_paise}`}
            name="amount_paise"
            {...numberProps(N.amountPaise)}
            defaultValue={v?.amount_paise ?? 0}
            required
            className={inputClass}
          />
        </Field>
        <Field
          label="Max branches"
          error={e?.max_branches}
          hint="Leave as it is to use the new plan's limit"
        >
          <input
            key={`b${v?.max_branches}`}
            name="max_branches"
            {...numberProps([1, 1000])}
            defaultValue={v?.max_branches ?? maxBranches}
            required
            className={inputClass}
          />
        </Field>
        <Field label="Note" error={e?.note}>
          <input
            key={`n${v?.note}`}
            name="note"
            defaultValue={v?.note}
            maxLength={L.note}
            placeholder="Reason / reference"
            className={inputClass}
          />
        </Field>
      </div>
      <FormMessage state={state} />
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        {close && (
          <button
            type="button"
            onClick={close}
            className={secondaryButtonClass}
          >
            Cancel
          </button>
        )}
        <button type="submit" disabled={pending} className={buttonClass}>
          {pending ? "Granting…" : "Grant"}
        </button>
      </div>
    </form>
  );
}
