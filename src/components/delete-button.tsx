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
}: {
  action: () => Promise<FormState>;
  confirmText: string;
  onDone?: () => void;
  className?: string;
  children?: ReactNode;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={pending}
        className={className}
        onClick={() => {
          if (!confirm(confirmText)) return;
          setError(null);
          start(async () => {
            const r = await action();
            if (r?.ok) onDone?.();
            else setError(r?.message ?? "Could not delete.");
          });
        }}
      >
        {pending ? "Deleting…" : children}
      </button>
      {error && (
        <span role="alert" className="max-w-72 text-right text-xs text-danger">
          {error}
        </span>
      )}
    </span>
  );
}
