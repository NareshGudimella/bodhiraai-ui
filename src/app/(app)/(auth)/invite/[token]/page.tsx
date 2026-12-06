import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { AuthAlert } from "@/components/auth/auth-fields";
import { authLink } from "@/components/auth/auth-styles";
import { api, ApiError } from "@/lib/api";
import type { Branding } from "@/lib/brand-theme";
import { appLinkFor } from "@/lib/get-app";
import { InviteForm } from "./invite-form";

// A one-time link: kept out of search results.
export const metadata: Metadata = { title: "Set up your account", robots: { index: false, follow: false } };

type Peek = {
  name: string;
  school: string | null;
  email_masked: string | null;
  phone_masked: string | null;
  /** not in legacy (2026-12-05): the school's white-label look, when it turned that on. */
  branding: Branding | null;
};

const intro = {
  eyebrow: "Welcome",
  title: "Set up your account",
  lead: "Choose a password to finish joining your school on Bodhira.",
};

/**
 * not in legacy (2026-12-05): the link a school sends a student it added. Public (proxy.ts leaves it open,
 * also while someone else is signed in); accepting replaces that session.
 */
export default function InvitePage({ params }: PageProps<"/invite/[token]">) {
  return (
    <Suspense fallback={<AuthShell placeholder {...intro}>{null}</AuthShell>}>
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: Pick<PageProps<"/invite/[token]">, "params">) {
  const { token } = await params;
  let peek: Peek | null = null;
  let invalid = false;
  try {
    peek = await api<Peek>("/auth/invite/peek", { body: { token }, token: null });
  } catch (e) {
    invalid = e instanceof ApiError && e.code === "invite_invalid";
  }
  const contact = peek && (peek.email_masked ?? peek.phone_masked);
  return (
    <AuthShell
      {...intro}
      branding={peek?.branding ?? undefined}
      intro={peek?.branding ? `You're invited to join ${peek.branding.name}.` : undefined}
      lead={peek?.branding ? "Choose a password to finish joining your school." : intro.lead}
      after={
        <Link href="/login" className={authLink}>
          Already set up? Sign in →
        </Link>
      }
    >
      {peek ? (
        <>
          <p className="mt-5 text-sm text-ink-2">
            Welcome, <b className="font-semibold text-ink">{peek.name}</b>
            {peek.school && <> · {peek.school}</>}
            {contact && <span className="block text-xs text-ink-3">Invite sent to {contact}</span>}
          </p>
          <InviteForm token={token} />
          {peek.branding?.login_url && (
            <p className="mt-5 break-all text-center text-xs text-ink-3">
              Next time, sign in at <span className="font-medium text-ink-2">{peek.branding.login_url}</span>
            </p>
          )}
          {/* not in legacy (2026-12-06): the app, for this institute when it has its own page. */}
          <p className="mt-3 text-center text-xs">
            <a href={appLinkFor(peek.branding?.login_url)} className="font-medium text-primary hover:underline">Get the Bodhira app</a>
          </p>
        </>
      ) : (
        <div className="mt-7">
          <AuthAlert tone="error">
            {invalid
              ? "This invite link isn't valid any more. It may have expired or already been used. Ask your school to send a new invite."
              : "Could not check this invite. Try again in a moment."}
          </AuthAlert>
        </div>
      )}
    </AuthShell>
  );
}
