"use client";

import { useState, useTransition, type ReactNode } from "react";
import type { FormState } from "@/lib/action-result";

/**
 * not in legacy (2026-12-22): a delete that asks first, then shows why it was refused
 * (for example "This class has attendance records"). `onDone` runs after a success.
 */
export function DeleteButton({
  action,
  confirmText,
  onDone,
  className = "rounded-lg px-2.5 py-1 text-sm font-medium text-danger ring-1 ring-inset ring-danger/30 transition hover:bg-danger/10 disabled:opacity-50",
  children = "Delete",
  force,
}: {
  /**
   * After a refusal: "Delete anyway", which removes the records too. Asks to type DELETE first.
   * not in legacy (2026-12-22).
   */
  force?: { action: () => Promise<FormState>; warning: string };
  action: () => Promise<FormState>;
  confirmText: string;
  onDone?: () => void;
  className?: string;
  children?: ReactNode;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (act: () => Promise<FormState>) =>
    start(async () => {
      const r = await act();
      if (r?.ok) {
        setError(null);
        onDone?.();
      } else setError(r?.message ?? "Could not delete.");
    });
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        className={className}
        onClick={() => {
          if (!confirm(confirmText)) return;
          setError(null);
          run(action);
        }}
      >
        {pending ? "Deleting…" : children}
      </button>
      {error && (
        <span role="alert" className="max-w-72 text-right text-xs text-danger">
          {error}
        </span>
      )}
      {error && force && (
        <button
          type="button"
          disabled={pending}
          className="rounded-lg bg-danger px-2.5 py-1 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
          onClick={() => {
            const typed = prompt(
              `${force.warning}\n\nThis can't be undone. Type DELETE to confirm.`,
            );
            if (typed?.trim().toUpperCase() !== "DELETE") return;
            run(force.action);
          }}
        >
          Delete anyway, with its records
        </button>
      )}
    </span>
  );
}
