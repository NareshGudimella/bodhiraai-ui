"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";

/**
 * Modal form pattern (not in legacy, 2026-11-29). A button that opens a native modal <dialog>;
 * the content mounts fresh on every open (clean form state) and unmounts on close.
 *
 *   <ModalButton label="+ New chapter" title="New chapter" description="…" className={heroPrimary}>
 *     <ChapterForm … />   // a client form; call useCloseOnSuccess(state) inside it
 *   </ModalButton>
 *
 * Esc, the backdrop and a Cancel button (useModalClose()) close it without saving.
 * Searchable <Select>s render their list inside the dialog (components/select.tsx).
 */
const CloseContext = createContext<(() => void) | null>(null);

/** Close the surrounding modal (null outside one). */
export function useModalClose() {
  return useContext(CloseContext);
}

/** Close the surrounding modal once a form action succeeds (`state.ok`). */
export function useCloseOnSuccess(state: { ok?: boolean } | undefined) {
  const close = useContext(CloseContext);
  useEffect(() => {
    if (state?.ok) close?.();
  }, [state, close]);
}

export function ModalButton({ label, title, description, className, children, size = "md" }: {
  label: ReactNode; title: ReactNode; description?: ReactNode; className: string; children: ReactNode; size?: "md" | "lg";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const close = () => setOpen(false);
  return (
    <>
      <button type="button" onClick={() => { setRound((r) => r + 1); setOpen(true); }} className={className}>{label}</button>
      <dialog
        ref={ref}
        onClose={close}
        onClick={(ev) => { if (ev.target === ref.current) close(); }}
        aria-labelledby={titleId}
        className={`m-auto max-h-[calc(100vh-2rem)] rounded-2xl bg-card p-0 text-ink shadow-2xl ring-1 ring-line backdrop:bg-ink/40 backdrop:backdrop-blur-sm ${size === "lg" ? "w-[min(44rem,calc(100vw-2rem))]" : "w-[min(32rem,calc(100vw-2rem))]"}`}
      >
        {open && (
          <CloseContext.Provider value={close}>
            <div key={round} className="p-6">
              <div className="mb-5 flex items-start justify-between gap-4">
                <div>
                  <h2 id={titleId} className="text-lg font-semibold tracking-tight">{title}</h2>
                  {description && <p className="mt-0.5 text-sm text-ink-3">{description}</p>}
                </div>
                <button type="button" onClick={close} aria-label="Close" className="-mr-2 -mt-1 rounded-lg p-1.5 text-ink-3 hover:bg-primary-light hover:text-ink">
                  <svg aria-hidden viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M5 5l10 10M15 5 5 15" /></svg>
                </button>
              </div>
              {children}
            </div>
          </CloseContext.Provider>
        )}
      </dialog>
    </>
  );
}
