"use client";

import { useActionState } from "react";
import { AuthAlert, AuthField, PasswordInput, Spinner } from "@/components/auth/auth-fields";
import { authButton } from "@/components/auth/auth-styles";
import { NewPasswordInput } from "@/components/new-password-input";
import { acceptInvite } from "@/lib/auth-actions";
import { L } from "@/lib/input-limits";

export function InviteForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(acceptInvite, undefined);
  return (
    <form action={action} className="mt-5 space-y-5">
      {state?.message && (
        <AuthAlert tone="error">{Object.values(state.errors ?? {})[0]?.[0] ?? state.message}</AuthAlert>
      )}
      <input type="hidden" name="token" value={token} />
      <AuthField label="New password">{(c) => <NewPasswordInput auth {...c} name="password" required />}</AuthField>
      <AuthField label="Confirm password">
        {(c) => <PasswordInput {...c} name="password_confirmation" required maxLength={L.passwordMax} autoComplete="new-password" />}
      </AuthField>
      <button type="submit" disabled={pending} className={authButton}>
        {pending && <Spinner />}
        {pending ? "Saving…" : "Set password and continue →"}
      </button>
    </form>
  );
}
