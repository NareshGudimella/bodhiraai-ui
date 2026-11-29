import { ConfirmButton } from "@/components/confirm-button";
import { loginAs } from "@/lib/impersonation-actions";

/**
 * not in legacy (2026-11-29): super admin "Login as" for one account. Callers show it only
 * for active accounts that aren't super admins (the API refuses those anyway).
 */
export function LoginAsButton({ id, name, back, className = "", label = "Login as" }: { id: number; name: string; back: string; className?: string; label?: string }) {
  return (
    <span className="relative z-10 inline-flex">
      <ConfirmButton
        action={loginAs.bind(null, id, back)}
        message={`Sign in as ${name}?\n\nYou will see Bodhira exactly as they do for up to 1 hour. Everything you do is done as them, and this is recorded in the audit log. Use "Return to my account" in the banner when you're done.`}
        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-1 text-xs font-medium text-ink-2 ring-1 ring-inset ring-line transition hover:bg-primary-light hover:text-ink ${className}`}
      >
        <span aria-hidden>↪</span> {label}
      </ConfirmButton>
    </span>
  );
}
