import type { Metadata } from "next";
import { publicPageMetadata } from "@/lib/page-meta";
import Link from "next/link";
import { Suspense } from "react";
import { ResetAppearance } from "@/components/account/reset-appearance";
import { AuthShell } from "@/components/auth/auth-shell";
import { authLink } from "@/components/auth/auth-styles";
import { Flash } from "@/components/flash";
import { Icon } from "@/components/site/icons";
import { LoginForm } from "./login-form";

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata("/login", "Log in", "Log in to Bodhira.ai: lessons, tests and progress for students, teachers, parents and schools.");
}

/** Legacy auth/login.blade.php. Layout: AuthShell (2026 redesign, not in legacy). */
export default function LoginPage() {
  return (
    <AuthShell
      eyebrow="Sign in"
      title="Welcome back"
      lead="Log in with your email, phone or username."
      after={
        // Legacy login: "New to Bodhira.ai?" links to student sign-up.
        <p className="inline-flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1">
          <Icon name="sprout" size={16} className="text-(--auth-gold)" /> New to Bodhira.ai?{" "}
          <Link href="/register/student" className={authLink}>
            See how AI reveals every learner&apos;s potential →
          </Link>
          {/* not in legacy (2026-12-06): the install link. A full load, so a phone's request reaches the store redirect in proxy.ts. */}
          <span className="block w-full">
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/get-app" className={authLink}>Get the Bodhira app</a>
          </span>
        </p>
      }
    >
      <div className="mt-5 empty:hidden">
        <Suspense>
          <Flash />
        </Suspense>
      </div>
      {/* The form reads ?next=, which is request-time data. */}
      <ResetAppearance />
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
