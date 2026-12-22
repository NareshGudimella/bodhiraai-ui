"use client";

import { useEffect } from "react";
import { forgetBranding } from "@/lib/branding";
import { PageSkeleton } from "@/components/browser-page";
import { PasswordForm } from "@/components/account/settings-forms";
import { Panel } from "@/components/kit";
import type { User } from "@/lib/dal";
import { homeFor } from "@/lib/roles";
import { useBrowserData } from "@/lib/use-browser-data";
import { logout } from "@/lib/auth-actions";

/** The user's temporary password, then a password of their own; a full load afterwards so the shell reads the cleared flag. */
export function ChangePassword() {
  const me = useBrowserData<User>("/auth/me");
  const user = me.data;
  const away = !!user && !user.must_change_password;
  useEffect(() => {
    if (user && away) window.location.replace(homeFor(user.role));
  }, [user, away]);
  if (!user || away) {
    if (me.error) return <p role="alert" className="text-sm text-danger">{me.error.message}</p>;
    return <PageSkeleton label="Loading" />;
  }
  return (
    <>
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-3">Welcome back</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">Choose your own password, {user.name.split(" ")[0]}</h1>
        <p className="mt-1 text-sm text-ink-3">Your school gave you a temporary password. Enter it as the current password, then pick a new one.</p>
      </header>
      <Panel>
        <PasswordForm onSaved={() => window.location.replace(homeFor(user.role))} />
      </Panel>
      <form action={logout} onSubmit={forgetBranding}>
        <button className="text-sm font-medium text-ink-3 hover:text-ink hover:underline">Sign out</button>
      </form>
    </>
  );
}
