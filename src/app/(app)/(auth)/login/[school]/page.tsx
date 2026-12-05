import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ResetAppearance } from "@/components/account/reset-appearance";
import { AuthShell } from "@/components/auth/auth-shell";
import { Flash } from "@/components/flash";
import { authLink } from "@/components/auth/auth-styles";
import { api } from "@/lib/api";
import type { BrandTheme } from "@/lib/brand-theme";
import { appLoginUrl } from "@/lib/get-app";
import { LoginForm } from "../login-form";

export const metadata: Metadata = { title: "Sign in" };

type LoginBranding = { slug: string; name: string; logo: string | null; theme: BrandTheme };

/**
 * not in legacy (2026-12-05): a school's own sign-in page (/login/<slug>): its name, logo and colours around the
 * normal form. An unknown slug, a Bodhira Direct school or branding turned off all land on /login.
 */
export default function SchoolLoginPage({ params }: PageProps<"/login/[school]">) {
  return (
    <Suspense fallback={<AuthShell placeholder title="Welcome back">{null}</AuthShell>}>
      <Body params={params} />
    </Suspense>
  );
}

async function Body({ params }: Pick<PageProps<"/login/[school]">, "params">) {
  const { school } = await params;
  const branding = await api<LoginBranding>(`/schools/${encodeURIComponent(school)}/login-branding`, { token: null }).catch(() => null);
  if (!branding) redirect("/login");
  const phone = /Android|iPhone|iPad|iPod/i.test((await headers()).get("user-agent") ?? "");
  return (
    <AuthShell
      branding={branding}
      eyebrow="Sign in"
      title="Welcome back"
      lead="Log in with your email, phone or username."
      intro="Sign in to continue."
    >
      <div className="mt-5 empty:hidden">
        <Suspense>
          <Flash />
        </Suspense>
      </div>
      <ResetAppearance />
      <Suspense>
        <LoginForm school={branding.slug} />
      </Suspense>
      {/* not in legacy (2026-12-05): on a phone, open the app on this school's sign-in, or get it. */}
      {phone && (
        <p className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <a href={appLoginUrl(branding.slug)} className={authLink}>Open in the Bodhira app</a>
          <Link href={`/get-app/${branding.slug}`} className={authLink}>Get the app</Link>
        </p>
      )}
    </AuthShell>
  );
}
